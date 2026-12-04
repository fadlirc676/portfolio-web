package main

import (
	"bytes"
	"context"
	"encoding/hex"
	"encoding/json"
	"encoding/xml"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func TestEncryption(t *testing.T) {
	master, _ := hex.DecodeString(strings.Repeat("ab", 32))
	enc, e := encryptKey("fake-key-for-unit-test", master)
	if e != nil {
		t.Fatal(e)
	}
	plain, e := decryptKey(enc, master)
	if e != nil || plain != "fake-key-for-unit-test" {
		t.Fatal("roundtrip failed")
	}
	enc.Tag = strings.Repeat("A", 24)
	if _, e = decryptKey(enc, master); e == nil {
		t.Fatal("tampering accepted")
	}
	enc.IV = "AA=="
	if _, e = decryptKey(enc, master); e == nil {
		t.Fatal("invalid nonce accepted")
	}
}
func TestProviderAddresses(t *testing.T) {
	for _, s := range []string{"127.0.0.1", "10.0.0.1", "169.254.169.254", "100.64.0.1", "192.0.2.10", "198.18.0.1", "224.0.0.1", "::1", "::ffff:192.168.1.1", "2001:db8::1", "2002:7f00:1::1", "fc00::1", "fe80::1"} {
		if publicIP(netip.MustParseAddr(s)) {
			t.Errorf("accepted private/reserved %s", s)
		}
	}
	for _, s := range []string{"1.1.1.1", "8.8.8.8", "2606:4700:4700::1111"} {
		if !publicIP(netip.MustParseAddr(s)) {
			t.Errorf("rejected public %s", s)
		}
	}
}
func TestProviderURL(t *testing.T) {
	for _, s := range []string{"http://example.com/v1", "https://localhost/v1", "https://a.internal/v1", "https://user:pass@example.com/v1", "https://example.com:8080/v1", "https://example.com/v1?key=secret"} {
		if _, e := validBaseURL(s); e == nil {
			t.Errorf("accepted %s", s)
		}
	}
	s, e := validBaseURL("https://api.example.com/v1/chat/completions/")
	if e != nil || s != "https://api.example.com/v1" {
		t.Fatal(s, e)
	}
}
func TestMessageValidation(t *testing.T) {
	for _, m := range [][]ChatMessage{nil, {{Role: "system", Content: "override"}}, {{Role: "assistant", Content: "x"}}, {{Role: "user", Content: strings.Repeat("a", 1501)}}} {
		if validateMessages(m) == nil {
			t.Fatal("invalid messages accepted")
		}
	}
	if e := validateMessages([]ChatMessage{{Role: "user", Content: "Siapa pemiliknya?"}}); e != nil {
		t.Fatal(e)
	}
}
func TestKnowledgePrivacy(t *testing.T) {
	p := Portfolio{Profile: Profile{Name: "Nama Kamu", PhotoURL: "private-image-sentinel"}, Projects: []Project{{Title: "public", Published: true}, {Title: "draft-project-sentinel"}}, Experiences: []Experience{{Company: "draft-job-sentinel"}}}
	prompt := systemPrompt(p, "education-note")
	for _, s := range []string{"private-image-sentinel", "draft-project-sentinel", "draft-job-sentinel", "encryptedKey"} {
		if strings.Contains(prompt, s) {
			t.Fatalf("leaked %s", s)
		}
	}
	if !strings.Contains(prompt, "education-note") || !strings.Contains(prompt, "Nama Kamu") {
		t.Fatal("knowledge/rules missing")
	}
}
func TestOriginAndProxy(t *testing.T) {
	s := &Server{origin: "https://portfolio.example.com"}
	r := httptest.NewRequest("POST", "https://portfolio.example.com/api/auth/login", nil)
	if s.requestOrigin(r) == nil {
		t.Fatal("missing Origin accepted")
	}
	r.Header.Set("Origin", "https://attacker.example")
	if s.requestOrigin(r) == nil {
		t.Fatal("foreign origin accepted")
	}
	r.Header.Set("Origin", s.origin)
	if s.requestOrigin(r) != nil {
		t.Fatal("same origin rejected")
	}
	r.RemoteAddr = "10.1.0.2:3210"
	r.Header.Set("X-Real-IP", "8.8.8.8")
	if s.clientIP(r) != "10.1.0.2" {
		t.Fatal("untrusted header accepted")
	}
	s.proxies = []netip.Prefix{netip.MustParsePrefix("10.1.0.2/32")}
	if s.clientIP(r) != "8.8.8.8" {
		t.Fatal("trusted proxy ignored")
	}
}
func TestSeedValidation(t *testing.T) {
	var p Portfolio
	if e := json.Unmarshal(seed, &p); e != nil {
		t.Fatal(e)
	}
	if strings.TrimSpace(p.Profile.Name) == "" {
		t.Fatal("seed content missing")
	}
	for _, kind := range []string{"project", "experience", "profile"} {
		var values []any
		switch kind {
		case "project":
			for _, v := range p.Projects {
				values = append(values, v)
			}
		case "experience":
			for _, v := range p.Experiences {
				values = append(values, v)
			}
		case "profile":
			values = []any{p.Profile}
		}
		for _, v := range values {
			b, _ := json.Marshal(v)
			if _, _, e := validateDocument(kind, b); e != nil {
				t.Fatal(kind, e)
			}
		}
	}
}

func TestIntegration(t *testing.T) {
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("run npm run test:backend for isolated PostgreSQL integration tests")
	}
	if !strings.Contains(dsn, "@127.0.0.1:") || !strings.Contains(dsn, "/portfolio_test?") {
		t.Fatal("integration test requires disposable local portfolio_test database")
	}
	ctx := context.Background()
	db, e := openStore(ctx, dsn)
	if e != nil {
		t.Fatal(e)
	}
	defer db.pool.Close()
	if _, e = db.pool.Exec(ctx, `TRUNCATE documents,sessions,admins,rate_limits,portfolio_cv`); e != nil {
		t.Fatal(e)
	}
	master, _ := hex.DecodeString(strings.Repeat("ab", 32))
	s := &Server{db: db, master: master, origin: "http://127.0.0.1:5180", uploads: t.TempDir(), web: t.TempDir(), slots: make(chan struct{}, 2)}
	if e = db.seed(ctx); e != nil {
		t.Fatal(e)
	}
	if e = s.bootstrapAdmin(ctx, "owner@example.com", "test-only-passphrase-12345", false); e != nil {
		t.Fatal(e)
	}
	var cookie *http.Cookie
	request := func(method, path string, body any, auth bool) *httptest.ResponseRecorder {
		var b []byte
		if body != nil {
			b, _ = json.Marshal(body)
		}
		r := httptest.NewRequest(method, s.origin+path, bytes.NewReader(b))
		r.RemoteAddr = "127.0.0.1:44123"
		r.Header.Set("Origin", s.origin)
		r.Header.Set("Content-Type", "application/json")
		if auth && cookie != nil {
			r.AddCookie(cookie)
		}
		w := httptest.NewRecorder()
		s.ServeHTTP(w, r)
		return w
	}
	t.Run("public access and authorization", func(t *testing.T) {
		w := request("GET", "/api/portfolio", nil, false)
		if w.Code != 200 {
			t.Fatal(w.Code)
		}
		if request("GET", "/api/admin/portfolio", nil, false).Code != 401 {
			t.Fatal("admin access without login")
		}
		if request("PUT", "/api/admin/ai", map[string]bool{"enabled": false}, false).Code != 401 {
			t.Fatal("unauthenticated secret update")
		}
	})
	t.Run("login session", func(t *testing.T) {
		if request("POST", "/api/auth/login", map[string]string{"email": "owner@example.com", "password": "wrong"}, false).Code != 401 {
			t.Fatal("bad password accepted")
		}
		w := request("POST", "/api/auth/login", map[string]string{"email": "owner@example.com", "password": "test-only-passphrase-12345"}, false)
		if w.Code != 200 {
			t.Fatal(w.Code, w.Body.String())
		}
		cookies := w.Result().Cookies()
		if len(cookies) != 1 || !cookies[0].HttpOnly || cookies[0].SameSite != http.SameSiteStrictMode {
			t.Fatal("unsafe cookie")
		}
		cookie = cookies[0]
		if request("GET", "/api/auth/session", nil, true).Code != 200 {
			t.Fatal("session missing")
		}
	})
	t.Run("login cooldown and recovery", func(t *testing.T) {
		login := func(address, password string) *httptest.ResponseRecorder {
			payload, _ := json.Marshal(map[string]string{"email": "owner@example.com", "password": password})
			r := httptest.NewRequest(http.MethodPost, s.origin+"/api/auth/login", bytes.NewReader(payload))
			r.RemoteAddr = address
			r.Header.Set("Origin", s.origin)
			r.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			s.ServeHTTP(w, r)
			return w
		}
		const source = "[2001:db8:1234:5678::15]:44123"
		for range loginAttempts {
			if w := login(source, "wrong-test-password"); w.Code != http.StatusUnauthorized {
				t.Fatal("failure did not return 401", w.Code)
			}
		}
		sourceKey := "login-source-" + s.hashed("2001:db8:1234:5678::/64")
		var expiresAt time.Time
		if e := db.pool.QueryRow(ctx, `SELECT expires_at FROM rate_limits WHERE key=$1`, sourceKey).Scan(&expiresAt); e != nil {
			t.Fatal(e)
		}
		blocked := login("[2001:db8:1234:5678::20]:44123", "test-only-passphrase-12345")
		retry, e := strconv.Atoi(blocked.Header().Get("Retry-After"))
		if blocked.Code != http.StatusTooManyRequests || e != nil || retry < 1 || retry > int(loginWindow/time.Second) {
			t.Fatal("blocked source missing HTTP 429 or valid Retry-After", blocked.Code)
		}
		if blocked.Header().Get("Cache-Control") != "no-store" || blocked.Header().Get("Set-Cookie") != "" {
			t.Fatal("blocked response was cacheable or issued a session")
		}
		var count int
		var currentExpiry time.Time
		if e := db.pool.QueryRow(ctx, `SELECT count, expires_at FROM rate_limits WHERE key=$1`, sourceKey).Scan(&count, &currentExpiry); e != nil || count != loginAttempts || !currentExpiry.Equal(expiresAt) {
			t.Fatal("blocked requests extended the cooldown", e)
		}
		if w := login("[2001:db8:1234:5679::15]:44123", "wrong-test-password"); w.Code != http.StatusUnauthorized {
			t.Fatal("the cooldown incorrectly included an unrelated network", w.Code)
		}
		if _, e := db.pool.Exec(ctx, `UPDATE rate_limits SET expires_at=now()-interval '1 second' WHERE key=$1`, sourceKey); e != nil {
			t.Fatal(e)
		}
		if w := login(source, "test-only-passphrase-12345"); w.Code != http.StatusOK || w.Header().Get("Set-Cookie") == "" {
			t.Fatal("legitimate login did not recover after cooldown", w.Code)
		}
	})
	t.Run("drafts persistence validation", func(t *testing.T) {
		p := Project{ID: "private-draft", Title: "Draft Sentinel", Summary: "test", Category: "Test", Tags: []string{}, Order: 1}
		w := request("PUT", "/api/admin/projects/private-draft", p, true)
		if w.Code != 200 {
			t.Fatal(w.Code, w.Body.String())
		}
		if strings.Contains(request("GET", "/api/portfolio", nil, false).Body.String(), p.Title) {
			t.Fatal("draft leaked")
		}
		if !strings.Contains(request("GET", "/api/admin/portfolio", nil, true).Body.String(), p.Title) {
			t.Fatal("admin draft missing")
		}
		if e = db.seed(ctx); e != nil {
			t.Fatal(e)
		}
		if !strings.Contains(request("GET", "/api/admin/portfolio", nil, true).Body.String(), p.Title) {
			t.Fatal("restart seeding overwrote data")
		}
		p.VideoURL = "https://attacker.example/watch?v=dQw4w9WgXcQ"
		if request("PUT", "/api/admin/projects/private-draft", p, true).Code != 400 {
			t.Fatal("invalid video accepted")
		}
		p.ID = "../../escape"
		if request("PUT", "/api/admin/projects/private-draft", p, true).Code != 400 {
			t.Fatal("invalid ID accepted")
		}
	})
	t.Run("initial public HTML and discovery", func(t *testing.T) {
		shell := "<!doctype html><html><head>" + headStart + headEnd + "</head><body><div id=\"root\">" + bodyStart + "</div></body></html>"
		if err := os.WriteFile(filepath.Join(s.web, "index.html"), []byte(shell), 0600); err != nil {
			t.Fatal(err)
		}
		for path, heading := range map[string]string{"/": "Tentang saya", "/experience": "Riwayat kerja", "/engineering": "Engineering", "/xr-game": "XR &amp; Game", "/projects/mugara-tour-bandung": "Mugara Tour Bandung"} {
			w := request("GET", path+"?utm_source=test", nil, false)
			html := w.Body.String()
			if w.Code != 200 || !strings.Contains(html, heading) || !strings.Contains(html, `href="`+s.origin+path+`"`) || !strings.Contains(html, `name="description"`) {
				t.Fatalf("missing initial content or metadata on %s (%d)", path, w.Code)
			}
			if strings.Contains(html, "Draft Sentinel") || strings.Contains(html, "utm_source=test") {
				t.Fatal("draft or tracking parameter appeared in rendered HTML", path)
			}
		}
		home := request("GET", "/", nil, false).Body.String()
		if !strings.Contains(home, "ProfilePage") || !strings.Contains(home, `href="/projects/mugara-tour-bandung"`) {
			t.Fatal("missing profile markup or crawlable case study link")
		}
		if w := request("GET", "/engineering/?utm_source=test", nil, false); w.Code != 308 || w.Header().Get("Location") != "/engineering?utm_source=test" {
			t.Fatal("trailing slash did not redirect to canonical path", w.Code)
		}
		for _, path := range []string{"/no-such-page", "/projects/no-such-project", "/projects/private-draft"} {
			if w := request("GET", path, nil, false); w.Code != 404 || w.Header().Get("X-Robots-Tag") != "noindex" || strings.Contains(w.Body.String(), "Draft Sentinel") {
				t.Fatal("missing page returned wrong response", path, w.Code)
			}
		}
		if w := request("GET", "/admin", nil, false); w.Code != 200 || w.Header().Get("X-Robots-Tag") != "noindex" || strings.Contains(w.Body.String(), "portfolio-data") {
			t.Fatal("admin got public indexing or snapshot", w.Code)
		}
		if w := request("HEAD", "/engineering", nil, false); w.Code != 200 || w.Body.Len() != 0 {
			t.Fatal("HEAD produced a body", w.Code)
		}
		if w := request("GET", "/robots.txt", nil, false); w.Code != 200 || !strings.Contains(w.Body.String(), "Sitemap: "+s.origin+"/sitemap.xml") {
			t.Fatal("robots.txt does not list the sitemap", w.Code)
		}
		sitemap := request("GET", "/sitemap.xml", nil, false)
		var result struct {
			Locations []struct {
				URL string `xml:"loc"`
			} `xml:"url"`
		}
		if sitemap.Code != 200 || xml.Unmarshal(sitemap.Body.Bytes(), &result) != nil || len(result.Locations) < 5 {
			t.Fatal("missing or invalid sitemap", sitemap.Code)
		}
		if strings.Contains(sitemap.Body.String(), "private-draft") || strings.Contains(sitemap.Body.String(), "/admin") {
			t.Fatal("nonpublic routes appeared in sitemap")
		}

		project := Project{ID: "seo-integration-project", Title: "Contoh & pembaruan", Summary: "Konten admin terbaru", Category: "Test", Details: "Konteks\nIsi studi kasus terbit.", Tags: []string{}, Published: true}
		if w := request("PUT", "/api/admin/projects/"+project.ID, project, true); w.Code != 200 {
			t.Fatal("could not publish test project", w.Code)
		}
		if w := request("GET", "/projects/"+project.ID, nil, false); w.Code != 200 || !strings.Contains(w.Body.String(), "Contoh &amp; pembaruan") || !strings.Contains(w.Body.String(), "Isi studi kasus terbit.") {
			t.Fatal("public HTML did not reflect publication", w.Code)
		}
		if !strings.Contains(request("GET", "/sitemap.xml", nil, false).Body.String(), "/projects/"+project.ID) {
			t.Fatal("sitemap did not reflect publication")
		}
		project.Published = false
		if w := request("PUT", "/api/admin/projects/"+project.ID, project, true); w.Code != 200 {
			t.Fatal("could not unpublish test project", w.Code)
		}
		if w := request("GET", "/projects/"+project.ID, nil, false); w.Code != 404 {
			t.Fatal("unpublished project remained crawlable", w.Code)
		}
		if strings.Contains(request("GET", "/sitemap.xml", nil, false).Body.String(), "/projects/"+project.ID) {
			t.Fatal("unpublished project remained in sitemap")
		}
		project.Published = true
		endpoint := "/api/admin/projects/" + project.ID
		if w := request("PUT", endpoint, project, true); w.Code != 200 {
			t.Fatal("could not republish test project", w.Code)
		}
		if w := request("DELETE", endpoint, nil, false); w.Code != 401 {
			t.Fatal("delete must require admin authentication", w.Code)
		}
		if w := request("DELETE", endpoint, nil, true); w.Code != 200 {
			t.Fatal("could not delete test project", w.Code)
		}
		if w := request("GET", "/projects/"+project.ID, nil, false); w.Code != 404 {
			t.Fatal("deleted project remained crawlable", w.Code)
		}
		for _, path := range []string{"/api/admin/portfolio", "/api/portfolio", "/sitemap.xml"} {
			w := request("GET", path, nil, true)
			if w.Code != 200 || strings.Contains(w.Body.String(), project.ID) {
				t.Fatal("deleted project remained in", path, w.Code)
			}
		}
	})
	t.Run("public contact and latest CV", func(t *testing.T) {
		if request("GET", "/api/cv", nil, false).Code != 404 {
			t.Fatal("expected missing CV before publication")
		}
		p, err := db.portfolio(ctx, true)
		if err != nil || p.HasCV {
			t.Fatal("unexpected initial CV", err)
		}
		p.Profile.WhatsAppNumber = "622abc"
		if request("PUT", "/api/admin/profile/main", p.Profile, true).Code != 400 {
			t.Fatal("invalid phone number accepted")
		}
		p.Profile.WhatsAppNumber = "12025550141"
		p.Profile.WhatsAppMessage = "Halo!\nSaya melihat portfolio kamu."
		if request("PUT", "/api/admin/profile/main", p.Profile, true).Code != 200 {
			t.Fatal("public contact settings were not saved")
		}
		upload := func(pdf []byte, auth bool) int {
			r := httptest.NewRequest("PUT", s.origin+"/api/admin/cv", bytes.NewReader(pdf))
			r.RemoteAddr = "127.0.0.1:44123"
			r.Header.Set("Origin", s.origin)
			r.Header.Set("Content-Type", "application/pdf")
			if auth {
				r.AddCookie(cookie)
			}
			w := httptest.NewRecorder()
			s.ServeHTTP(w, r)
			return w.Code
		}
		first := []byte("%PDF-1.7\n% test fixture one\n%%EOF\n")
		latest := []byte("%PDF-1.7\n% test fixture two\n%%EOF\n")
		if got := upload(first, false); got != 401 {
			t.Fatal("unauthenticated CV upload status", got)
		}
		if got := upload(first, true); got != 200 {
			t.Fatal("first CV upload status", got)
		}
		if got := upload(latest, true); got != 200 {
			t.Fatal("replacement CV upload status", got)
		}
		if got := upload([]byte("not a PDF"), true); got != 400 {
			t.Fatal("malformed CV upload status", got)
		}
		if got := upload(make([]byte, 2*1024*1024+1), true); got != 413 {
			t.Fatal("oversize CV upload status", got)
		}
		w := request("GET", "/api/cv", nil, false)
		if w.Code != 200 || !bytes.Equal(w.Body.Bytes(), latest) || !strings.HasPrefix(w.Header().Get("Content-Disposition"), "attachment;") {
			t.Fatal("the newest CV was not served as a download", w.Code)
		}
		w = request("GET", "/api/portfolio", nil, false)
		var public Portfolio
		if json.Unmarshal(w.Body.Bytes(), &public) != nil || !public.HasCV || public.Profile.WhatsAppNumber != p.Profile.WhatsAppNumber || public.Profile.WhatsAppMessage != p.Profile.WhatsAppMessage {
			t.Fatal("public profile is missing CV availability or contact details")
		}
	})
	t.Run("encrypted configuration no readback", func(t *testing.T) {
		c := defaultAI()
		input := map[string]any{"enabled": true, "model": c.Model, "baseUrl": c.BaseURL, "maxTokens": 650, "dailyLimit": 60, "knowledge": "public notes", "apiKey": "fake-provider-key-for-test-only"}
		w := request("PUT", "/api/admin/ai", input, true)
		if w.Code != 200 {
			t.Fatal(w.Code, w.Body.String())
		}
		if strings.Contains(w.Body.String(), "fake-provider") || strings.Contains(w.Body.String(), "encryptedKey") {
			t.Fatal("key returned")
		}
		saved, e := db.ai(ctx)
		if e != nil || saved.EncryptedKey == nil {
			t.Fatal("encrypted key missing")
		}
		plain, e := decryptKey(saved.EncryptedKey, master)
		if e != nil || plain != "fake-provider-key-for-test-only" {
			t.Fatal("stored key cannot decrypt")
		}
		input["apiKey"] = ""
		input["baseUrl"] = "https://other.example/v1"
		if request("PUT", "/api/admin/ai", input, true).Code != 400 {
			t.Fatal("provider switch sent old key")
		}
		w = request("GET", "/api/admin/ai", nil, true)
		if strings.Contains(w.Body.String(), "fake-provider") || strings.Contains(w.Body.String(), "encryptedKey") {
			t.Fatal("stored key readback")
		}
	})
	t.Run("atomic rate limit", func(t *testing.T) {
		var ok atomic.Int32
		var wg sync.WaitGroup
		for range 12 {
			wg.Go(func() {
				if db.consume(ctx, []string{"integration-global", "integration-visitor"}, []int{5, 20}) == nil {
					ok.Add(1)
				}
			})
		}
		wg.Wait()
		if ok.Load() != 5 {
			t.Fatal("global limit not atomic", ok.Load())
		}
		var count int
		if e = db.pool.QueryRow(ctx, `SELECT count FROM rate_limits WHERE key='integration-visitor'`).Scan(&count); e != nil || count != 5 {
			t.Fatal("failed request consumed partial transaction", count, e)
		}
	})
	t.Run("expired and revoked sessions", func(t *testing.T) {
		if request("POST", "/api/auth/logout", map[string]bool{}, true).Code != 200 {
			t.Fatal("logout failed")
		}
		if request("GET", "/api/auth/session", nil, true).Code != 401 {
			t.Fatal("revoked session works")
		}
		_, _ = db.pool.Exec(ctx, `INSERT INTO sessions VALUES($1,$2,$3)`, tokenHash(cookie.Value), "owner@example.com", time.Now().Add(-time.Hour))
		if request("GET", "/api/auth/session", nil, true).Code != 401 {
			t.Fatal("expired session works")
		}
	})
}
