package main

import (
	"bytes"
	"context"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"image"
	"image/png"
	"io"
	"log"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"golang.org/x/crypto/bcrypt"
	_ "golang.org/x/image/webp"
)

type httpError struct {
	status  int
	message string
}

func (e *httpError) Error() string              { return e.message }
func apiError(status int, message string) error { return &httpError{status, message} }

type Server struct {
	db        *Store
	master    []byte
	origin    string
	uploads   string
	web       string
	dummyHash string
	proxies   []netip.Prefix
	slots     chan struct{}
}

func respond(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
func decode(w http.ResponseWriter, r *http.Request, v any, max int64) error {
	if strings.Split(r.Header.Get("Content-Type"), ";")[0] != "application/json" {
		return apiError(415, "Gunakan JSON untuk permintaan ini.")
	}
	r.Body = http.MaxBytesReader(w, r.Body, max)
	d := json.NewDecoder(r.Body)
	if d.Decode(v) != nil {
		return apiError(400, "Data permintaan tidak valid atau terlalu besar.")
	}
	var extra any
	if d.Decode(&extra) != io.EOF {
		return apiError(400, "Data permintaan tidak valid.")
	}
	return nil
}
func (s *Server) clientIP(r *http.Request) string {
	host, _, e := net.SplitHostPort(r.RemoteAddr)
	if e != nil {
		host = r.RemoteAddr
	}
	ip, e := netip.ParseAddr(host)
	if e != nil {
		return "unknown"
	}
	ip = ip.Unmap()
	for _, p := range s.proxies {
		if p.Contains(ip) {
			if real, e := netip.ParseAddr(r.Header.Get("X-Real-IP")); e == nil {
				return real.Unmap().String()
			}
			break
		}
	}
	return ip.String()
}
func (s *Server) requestOrigin(r *http.Request) error {
	expected, _ := url.Parse(s.origin)
	if r.Host != expected.Host || r.Header.Get("Sec-Fetch-Site") == "cross-site" {
		return apiError(403, "Origin permintaan tidak diizinkan.")
	}
	origin := r.Header.Get("Origin")
	if (r.Method != "GET" && r.Method != "HEAD") || origin != "" {
		if origin != s.origin {
			return apiError(403, "Origin permintaan tidak diizinkan.")
		}
	}
	return nil
}
func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
	w.Header().Set("X-Frame-Options", "DENY")
	w.Header().Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
	w.Header().Set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; connect-src 'self'; font-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'")
	if strings.HasPrefix(s.origin, "https://") {
		w.Header().Set("Strict-Transport-Security", "max-age=31536000")
	}
	if r.URL.Path == "/healthz" && r.Method == "GET" {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		if s.db.pool.Ping(ctx) != nil {
			respond(w, 503, map[string]string{"status": "unavailable"})
		} else {
			respond(w, 200, map[string]string{"status": "ok"})
		}
		return
	}
	if strings.HasPrefix(r.URL.Path, "/api/") {
		w.Header().Set("Cache-Control", "no-store")
		e := s.requestOrigin(r)
		if e == nil {
			e = s.route(w, r)
		}
		if e != nil {
			status, message := 500, "Permintaan belum berhasil. Coba lagi nanti."
			var public *httpError
			if errors.As(e, &public) {
				status, message = public.status, public.message
			} else {
				log.Print("request failed: internal error (details withheld)")
			}
			respond(w, status, map[string]string{"error": message})
		}
		return
	}
	s.static(w, r)
}
func (s *Server) route(w http.ResponseWriter, r *http.Request) error {
	path := r.URL.Path
	if path == "/api/auth/login" && r.Method == "POST" {
		return s.login(w, r)
	}
	if path == "/api/auth/session" && r.Method == "GET" {
		email, e := s.admin(r)
		if e != nil {
			return e
		}
		respond(w, 200, map[string]string{"email": email})
		return nil
	}
	if path == "/api/auth/logout" && r.Method == "POST" {
		if c, e := r.Cookie(sessionCookie); e == nil {
			if _, e = s.db.pool.Exec(r.Context(), `DELETE FROM sessions WHERE token_hash=$1`, tokenHash(c.Value)); e != nil {
				return e
			}
		}
		s.cookie(w, "", -1)
		respond(w, 200, map[string]bool{"ok": true})
		return nil
	}
	if path == "/api/portfolio" && r.Method == "GET" {
		p, e := s.db.portfolio(r.Context(), false)
		if e != nil {
			return e
		}
		respond(w, 200, p)
		return nil
	}
	if path == "/api/cv" && (r.Method == "GET" || r.Method == "HEAD") {
		pdf, e := s.db.cv(r.Context())
		if e != nil {
			return e
		}
		if len(pdf) == 0 {
			return apiError(404, "CV belum tersedia.")
		}
		w.Header().Set("Content-Type", "application/pdf")
		w.Header().Set("Content-Disposition", `attachment; filename="CV-Portfolio.pdf"`)
		http.ServeContent(w, r, "CV-Portfolio.pdf", time.Time{}, bytes.NewReader(pdf))
		return nil
	}
	if path == "/api/twin/chat" && r.Method == "POST" {
		select {
		case s.slots <- struct{}{}:
			defer func() { <-s.slots }()
			return s.chat(w, r, false)
		default:
			return apiError(429, "AI sedang melayani pengunjung lain. Coba sebentar lagi.")
		}
	}
	if strings.HasPrefix(path, "/api/admin/") {
		if _, e := s.admin(r); e != nil {
			return e
		}
		if path == "/api/admin/portfolio" && r.Method == "GET" {
			p, e := s.db.portfolio(r.Context(), true)
			if e != nil {
				return e
			}
			respond(w, 200, p)
			return nil
		}
		if path == "/api/admin/ai" {
			return s.aiHandler(w, r)
		}
		if path == "/api/admin/ai/test" && r.Method == "POST" {
			select {
			case s.slots <- struct{}{}:
				defer func() { <-s.slots }()
				return s.chat(w, r, true)
			default:
				return apiError(429, "AI sedang sibuk.")
			}
		}
		if path == "/api/admin/media" && r.Method == "POST" {
			return s.upload(w, r)
		}
		if path == "/api/admin/cv" && r.Method == "PUT" {
			return s.uploadCV(w, r)
		}
		if path == "/api/admin/import" && r.Method == "POST" {
			return s.importPortfolio(w, r)
		}
		if id, match := strings.CutPrefix(path, "/api/admin/projects/"); match && r.Method == "DELETE" {
			if !idPattern.MatchString(id) {
				return apiError(400, "ID proyek tidak valid.")
			}
			if e := s.db.deleteProject(r.Context(), id); e != nil {
				return e
			}
			respond(w, 200, map[string]bool{"ok": true})
			return nil
		}
		for suffix, kind := range map[string]string{"/projects/": "project", "/experiences/": "experience", "/profile/": "profile"} {
			prefix := "/api/admin" + suffix
			if strings.HasPrefix(path, prefix) && r.Method == "PUT" {
				var raw json.RawMessage
				if e := decode(w, r, &raw, 100000); e != nil {
					return e
				}
				id, data, e := validateDocument(kind, raw)
				if e != nil {
					return apiError(400, e.Error())
				}
				if strings.TrimPrefix(path, prefix) != id {
					return apiError(400, "ID konten tidak sesuai.")
				}
				if e = s.db.save(r.Context(), kind, id, data); e != nil {
					return e
				}
				respond(w, 200, map[string]bool{"ok": true})
				return nil
			}
		}
	}
	return apiError(404, "Endpoint tidak ditemukan.")
}

func (s *Server) uploadCV(w http.ResponseWriter, r *http.Request) error {
	if r.Header.Get("Content-Type") != "application/pdf" {
		return apiError(415, "Pilih file CV berformat PDF.")
	}
	body := http.MaxBytesReader(w, r.Body, 2*1024*1024)
	pdf, e := io.ReadAll(body)
	var tooLarge *http.MaxBytesError
	if errors.As(e, &tooLarge) {
		return apiError(413, "Ukuran CV maksimal 2 MB.")
	}
	if e != nil || !bytes.HasPrefix(pdf, []byte("%PDF-")) || !bytes.HasSuffix(bytes.TrimSpace(pdf), []byte("%%EOF")) {
		return apiError(400, "File PDF tidak dapat dibaca.")
	}
	if e = s.db.saveCV(r.Context(), pdf); e != nil {
		return e
	}
	respond(w, 200, map[string]bool{"ok": true})
	return nil
}

func (s *Server) upload(w http.ResponseWriter, r *http.Request) error {
	r.Body = http.MaxBytesReader(w, r.Body, 2*1024*1024)
	b, e := io.ReadAll(r.Body)
	if e != nil {
		return apiError(413, "Ukuran gambar maksimal 2 MB.")
	}
	cfg, format, e := image.DecodeConfig(bytes.NewReader(b))
	if e != nil || format != "webp" || cfg.Width < 1 || cfg.Height < 1 || cfg.Width > 1600 || cfg.Height > 1600 {
		return apiError(400, "Gambar WebP maksimal 1600 piksel diperlukan.")
	}
	img, _, e := image.Decode(bytes.NewReader(b))
	if e != nil {
		return apiError(400, "Gambar tidak dapat dibaca.")
	}
	// Decode/re-encode on the server too: uploaded metadata and embedded payloads are discarded.
	name := randomToken() + ".png"
	path := filepath.Join(s.uploads, name)
	f, e := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if e != nil {
		return e
	}
	e = png.Encode(f, img)
	closeErr := f.Close()
	if e != nil || closeErr != nil {
		_ = os.Remove(path)
		return errors.New("image storage failed")
	}
	respond(w, 201, map[string]string{"url": "/media/" + name})
	return nil
}
func (s *Server) importPortfolio(w http.ResponseWriter, r *http.Request) error {
	var p Portfolio
	if e := decode(w, r, &p, 6*1024*1024); e != nil {
		return e
	}
	if len(p.Projects) > 200 || len(p.Experiences) > 30 {
		return apiError(400, "Maksimal 200 proyek dan 30 pengalaman.")
	}
	tx, e := s.db.pool.Begin(r.Context())
	if e != nil {
		return e
	}
	defer tx.Rollback(r.Context())
	for _, kind := range []string{"profile", "project", "experience"} {
		var items []any
		switch kind {
		case "profile":
			items = []any{p.Profile}
		case "project":
			for _, v := range p.Projects {
				items = append(items, v)
			}
		case "experience":
			for _, v := range p.Experiences {
				items = append(items, v)
			}
		}
		for _, v := range items {
			raw, _ := json.Marshal(v)
			id, clean, err := validateDocument(kind, raw)
			if err != nil {
				return apiError(400, err.Error())
			}
			b, _ := json.Marshal(clean)
			if _, err = tx.Exec(r.Context(), `INSERT INTO documents(kind,id,data) VALUES($1,$2,$3) ON CONFLICT(kind,id) DO UPDATE SET data=EXCLUDED.data,updated_at=now()`, kind, id, b); err != nil {
				return err
			}
		}
	}
	if e = tx.Commit(r.Context()); e != nil {
		return e
	}
	respond(w, 200, map[string]bool{"ok": true})
	return nil
}
func (s *Server) static(w http.ResponseWriter, r *http.Request) {
	if r.Method != "GET" && r.Method != "HEAD" {
		http.Error(w, "Method not allowed", 405)
		return
	}
	path := r.URL.Path
	switch path {
	case "/robots.txt":
		s.robots(w, r)
		return
	case "/sitemap.xml":
		s.sitemap(w, r)
		return
	case "/index.html":
		http.Redirect(w, r, "/", http.StatusPermanentRedirect)
		return
	}
	if strings.HasPrefix(path, "/media/") {
		if !mediaPattern.MatchString(path) {
			http.NotFound(w, r)
			return
		}
		name := strings.TrimPrefix(path, "/media/")
		for _, root := range []string{s.uploads, filepath.Join(s.web, "media")} {
			p := filepath.Join(root, name)
			if st, e := os.Stat(p); e == nil && st.Mode().IsRegular() {
				w.Header().Set("Cache-Control", "public,max-age=31536000,immutable")
				http.ServeFile(w, r, p)
				return
			}
		}
		http.NotFound(w, r)
		return
	}
	relative := strings.TrimPrefix(path, "/")
	if relative != "" && (!filepath.IsLocal(relative) || strings.Contains(relative, "\\") || strings.HasPrefix(relative, ".") || strings.Contains(relative, "/.")) {
		http.NotFound(w, r)
		return
	}
	p := filepath.Join(s.web, filepath.FromSlash(relative))
	if st, e := os.Stat(p); e == nil && st.Mode().IsRegular() {
		if strings.HasPrefix(relative, "assets/") {
			w.Header().Set("Cache-Control", "public,max-age=31536000,immutable")
		} else {
			w.Header().Set("Cache-Control", "no-cache")
		}
		http.ServeFile(w, r, p)
		return
	}
	if relative != "" && strings.Contains(filepath.Base(relative), ".") {
		http.NotFound(w, r)
		return
	}
	s.servePage(w, r)
}
func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
func secret(key string) (string, error) {
	if path := os.Getenv(key + "_FILE"); path != "" {
		b, e := os.ReadFile(path)
		return strings.TrimSpace(string(b)), e
	}
	return os.Getenv(key), nil
}
func run() error {
	health := flag.Bool("healthcheck", false, "check service health")
	reset := flag.Bool("set-admin", false, "set configured administrator password and invalidate sessions")
	flag.Parse()
	if *health {
		c := http.Client{Timeout: 3 * time.Second}
		r, e := c.Get("http://127.0.0.1:8080/healthz")
		if e != nil {
			return errors.New("unhealthy")
		}
		r.Body.Close()
		if r.StatusCode != 200 {
			return errors.New("unhealthy")
		}
		return nil
	}
	masterText, e := secret("AI_CONFIG_ENCRYPTION_KEY")
	if e != nil {
		return errors.New("encryption key unavailable")
	}
	master, e := hex.DecodeString(masterText)
	if e != nil || len(master) != 32 {
		return errors.New("AI_CONFIG_ENCRYPTION_KEY must be 64 hex characters")
	}
	origin := strings.TrimRight(env("PUBLIC_ORIGIN", "http://127.0.0.1:5173"), "/")
	u, e := url.Parse(origin)
	if e != nil || u.Host == "" || u.Path != "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" || (u.Scheme != "https" && u.Scheme != "http") {
		return errors.New("PUBLIC_ORIGIN invalid")
	}
	if u.Scheme == "http" && u.Hostname() != "127.0.0.1" && u.Hostname() != "localhost" {
		return errors.New("public deployments require HTTPS")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	dsn, e := secret("DATABASE_URL")
	if e != nil {
		return errors.New("database secret unavailable")
	}
	db, e := openStore(ctx, dsn)
	if e != nil {
		return errors.New("database connection failed")
	}
	defer db.pool.Close()
	hash, e := bcrypt.GenerateFromPassword([]byte(randomToken()), 12)
	if e != nil {
		return e
	}
	s := &Server{db: db, master: master, origin: origin, uploads: env("UPLOAD_DIR", "./uploads"), web: env("WEB_DIR", "../dist"), dummyHash: string(hash), slots: make(chan struct{}, 2)}
	for _, v := range strings.Split(os.Getenv("TRUSTED_PROXY_CIDRS"), ",") {
		if strings.TrimSpace(v) == "" {
			continue
		}
		p, err := netip.ParsePrefix(strings.TrimSpace(v))
		if err != nil {
			return errors.New("trusted proxy CIDR invalid")
		}
		s.proxies = append(s.proxies, p)
	}
	password, e := secret("ADMIN_PASSWORD")
	if e != nil {
		return errors.New("admin secret unavailable")
	}
	if e = s.bootstrapAdmin(ctx, env("ADMIN_EMAIL", "owner@example.com"), password, *reset); e != nil {
		return e
	}
	if *reset {
		log.Print("administrator updated; previous sessions invalidated")
		return nil
	}
	if e = db.seed(ctx); e != nil {
		return errors.New("content initialization failed")
	}
	if path := os.Getenv("AI_IMPORT_FILE"); path != "" {
		var exists bool
		if e = db.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM documents WHERE kind='ai')`).Scan(&exists); e != nil {
			return e
		}
		if !exists {
			b, err := os.ReadFile(path)
			if err != nil {
				return errors.New("AI import unavailable")
			}
			c := defaultAI()
			if json.Unmarshal(b, &c) != nil {
				return errors.New("AI import invalid")
			}
			if c.EncryptedKey != nil {
				if _, err = decryptKey(c.EncryptedKey, master); err != nil {
					return errors.New("AI import encryption mismatch")
				}
			}
			if _, err = validBaseURL(c.BaseURL); err != nil {
				return errors.New("AI import provider invalid")
			}
			if e = db.save(ctx, "ai", "main", c); e != nil {
				return e
			}
		}
	}
	if e = os.MkdirAll(s.uploads, 0700); e != nil {
		return errors.New("upload directory unavailable")
	}
	stopCtx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go func() {
		ticker := time.NewTicker(time.Hour)
		defer ticker.Stop()
		for {
			select {
			case <-stopCtx.Done():
				return
			case <-ticker.C:
				cleanCtx, c := context.WithTimeout(stopCtx, 10*time.Second)
				_, _ = db.pool.Exec(cleanCtx, `DELETE FROM sessions WHERE expires_at<now()`)
				_, _ = db.pool.Exec(cleanCtx, `DELETE FROM rate_limits WHERE expires_at<now()`)
				c()
			}
		}
	}()
	server := &http.Server{Addr: env("LISTEN_ADDR", "127.0.0.1:8787"), Handler: s, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 45 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16 * 1024}
	go func() {
		<-stopCtx.Done()
		ctx, c := context.WithTimeout(context.Background(), 40*time.Second)
		defer c()
		_ = server.Shutdown(ctx)
	}()
	log.Printf("portfolio listening on %s", server.Addr)
	e = server.ListenAndServe()
	if e == http.ErrServerClosed {
		return nil
	}
	return errors.New("server failed to start")
}
func main() {
	if e := run(); e != nil {
		fmt.Fprintln(os.Stderr, e)
		os.Exit(1)
	}
}
