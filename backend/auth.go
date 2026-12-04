package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"net/http"
	"net/netip"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
)

const sessionCookie = "portfolio_session"

const loginAttempts = 5
const loginWindow = 15 * time.Minute

func loginSource(ip string) string {
	address, e := netip.ParseAddr(ip)
	if e == nil && address.Is6() {
		return netip.PrefixFrom(address, 64).Masked().String()
	}
	return ip
}

func randomToken() string {
	b := make([]byte, 32)
	if _, e := rand.Read(b); e != nil {
		panic("secure random unavailable")
	}
	return hex.EncodeToString(b)
}
func tokenHash(token string) string {
	h := sha256.Sum256([]byte(token))
	return hex.EncodeToString(h[:])
}
func (s *Server) bootstrapAdmin(ctx context.Context, email, password string, reset bool) error {
	if email == "" || password == "" {
		return nil
	}
	email = strings.ToLower(strings.TrimSpace(email))
	if len(password) < 12 || len(password) > 72 || !strings.Contains(email, "@") {
		return errors.New("admin requires valid email and password of 12–72 bytes")
	}
	var exists bool
	if e := s.db.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM admins WHERE email=$1)`, email).Scan(&exists); e != nil {
		return e
	}
	if exists && !reset {
		return nil
	}
	hash, e := bcrypt.GenerateFromPassword([]byte(password), 12)
	if e != nil {
		return e
	}
	tx, e := s.db.pool.Begin(ctx)
	if e != nil {
		return e
	}
	defer tx.Rollback(ctx)
	if _, e = tx.Exec(ctx, `INSERT INTO admins(email,password_hash) VALUES($1,$2) ON CONFLICT(email) DO UPDATE SET password_hash=EXCLUDED.password_hash`, email, string(hash)); e != nil {
		return e
	}
	if _, e = tx.Exec(ctx, `DELETE FROM sessions WHERE email=$1`, email); e != nil {
		return e
	}
	return tx.Commit(ctx)
}
func (s *Server) admin(r *http.Request) (string, error) {
	c, e := r.Cookie(sessionCookie)
	if e != nil || len(c.Value) != 64 {
		return "", apiError(401, "Silakan masuk ke admin.")
	}
	var email string
	e = s.db.pool.QueryRow(r.Context(), `SELECT email FROM sessions WHERE token_hash=$1 AND expires_at>now()`, tokenHash(c.Value)).Scan(&email)
	if e == pgx.ErrNoRows {
		return "", apiError(401, "Sesi berakhir. Silakan masuk kembali.")
	}
	return email, e
}
func (s *Server) cookie(w http.ResponseWriter, token string, maxAge int) {
	http.SetCookie(w, &http.Cookie{Name: sessionCookie, Value: token, Path: "/", HttpOnly: true, Secure: strings.HasPrefix(s.origin, "https://"), SameSite: http.SameSiteStrictMode, MaxAge: maxAge})
}
func (s *Server) login(w http.ResponseWriter, r *http.Request) error {
	source := loginSource(s.clientIP(r))
	retry, e := s.db.consumeBuckets(r.Context(),
		rateBucket{"login-source-" + s.hashed(source), loginAttempts, loginWindow},
		rateBucket{"login-all", 100, time.Hour},
	)
	if e != nil {
		return e
	}
	if retry > 0 {
		w.Header().Set("Retry-After", strconv.Itoa(retry))
		return apiError(http.StatusTooManyRequests, "Terlalu banyak percobaan login. Tunggu sebelum mencoba lagi.")
	}
	var in struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if e := decode(w, r, &in, 4096); e != nil {
		return e
	}
	if len(in.Email) > 254 || len(in.Password) > 72 {
		return apiError(401, "Email atau password tidak sesuai.")
	}
	email := strings.ToLower(strings.TrimSpace(in.Email))
	var hash string
	e = s.db.pool.QueryRow(r.Context(), `SELECT password_hash FROM admins WHERE email=$1`, email).Scan(&hash)
	if e != nil && e != pgx.ErrNoRows {
		return e
	}
	if e == pgx.ErrNoRows {
		hash = s.dummyHash
	}
	match := bcrypt.CompareHashAndPassword([]byte(hash), []byte(in.Password)) == nil
	if !match || e == pgx.ErrNoRows {
		return apiError(401, "Email atau password tidak sesuai.")
	}
	token := randomToken()
	tx, e := s.db.pool.Begin(r.Context())
	if e != nil {
		return e
	}
	defer tx.Rollback(r.Context())
	if c, err := r.Cookie(sessionCookie); err == nil {
		if _, e = tx.Exec(r.Context(), `DELETE FROM sessions WHERE token_hash=$1`, tokenHash(c.Value)); e != nil {
			return e
		}
	}
	// One administrator needs only a bounded number of concurrent sessions.
	if _, e = tx.Exec(r.Context(), `DELETE FROM sessions WHERE email=$1 AND token_hash NOT IN (SELECT token_hash FROM sessions WHERE email=$1 ORDER BY expires_at DESC LIMIT 4)`, email); e != nil {
		return e
	}
	if _, e = tx.Exec(r.Context(), `INSERT INTO sessions(token_hash,email,expires_at) VALUES($1,$2,$3)`, tokenHash(token), email, time.Now().Add(12*time.Hour)); e != nil {
		return e
	}
	if e = tx.Commit(r.Context()); e != nil {
		return e
	}
	s.cookie(w, token, 12*60*60)
	respond(w, 200, map[string]string{"email": email})
	return nil
}
