package main

import (
	"context"
	_ "embed"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed schema.sql
var schema string

//go:embed seed.json
var seed []byte

type Store struct{ pool *pgxpool.Pool }

func openStore(ctx context.Context, dsn string) (*Store, error) {
	cfg, e := pgxpool.ParseConfig(dsn)
	if e != nil {
		return nil, fmt.Errorf("invalid database configuration")
	}
	cfg.MaxConns = 5
	cfg.MinConns = 0
	cfg.MaxConnIdleTime = 5 * time.Minute
	pool, e := pgxpool.NewWithConfig(ctx, cfg)
	if e != nil {
		return nil, e
	}
	s := &Store{pool}
	if e = pool.Ping(ctx); e != nil {
		pool.Close()
		return nil, fmt.Errorf("database unavailable")
	}
	if _, e = pool.Exec(ctx, schema); e != nil {
		pool.Close()
		return nil, e
	}
	return s, nil
}
func (s *Store) seed(ctx context.Context) error {
	var p Portfolio
	if e := json.Unmarshal(seed, &p); e != nil {
		return e
	}
	tx, e := s.pool.Begin(ctx)
	if e != nil {
		return e
	}
	defer tx.Rollback(ctx)
	// Seed only once. Existing edits (including deliberate empty lists) survive restarts.
	if _, e = tx.Exec(ctx, `SELECT pg_advisory_xact_lock(428621)`); e != nil {
		return e
	}
	var exists bool
	if e = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM documents WHERE kind='profile' AND id='main')`).Scan(&exists); e != nil {
		return e
	}
	if exists {
		return tx.Commit(ctx)
	}
	for _, kind := range []string{"profile", "project", "experience"} {
		var list []any
		switch kind {
		case "profile":
			list = []any{p.Profile}
		case "project":
			for _, x := range p.Projects {
				list = append(list, x)
			}
		case "experience":
			for _, x := range p.Experiences {
				list = append(list, x)
			}
		}
		for _, v := range list {
			b, _ := json.Marshal(v)
			id, clean, err := validateDocument(kind, b)
			if err != nil {
				return err
			}
			data, _ := json.Marshal(clean)
			if _, err = tx.Exec(ctx, `INSERT INTO documents(kind,id,data) VALUES($1,$2,$3)`, kind, id, data); err != nil {
				return err
			}
		}
	}
	return tx.Commit(ctx)
}
func (s *Store) portfolio(ctx context.Context, admin bool) (Portfolio, error) {
	p := Portfolio{Projects: []Project{}, Experiences: []Experience{}}
	rows, e := s.pool.Query(ctx, `SELECT kind,data,EXISTS(SELECT 1 FROM portfolio_cv) FROM documents WHERE kind IN ('profile','project','experience') AND ($1 OR kind='profile' OR data->>'published'='true') ORDER BY COALESCE((data->>'order')::int,0), id`, admin)
	if e != nil {
		return p, e
	}
	defer rows.Close()
	for rows.Next() {
		var kind string
		var b []byte
		if e = rows.Scan(&kind, &b, &p.HasCV); e != nil {
			return p, e
		}
		switch kind {
		case "profile":
			e = json.Unmarshal(b, &p.Profile)
		case "project":
			var x Project
			e = json.Unmarshal(b, &x)
			p.Projects = append(p.Projects, x)
		case "experience":
			var x Experience
			e = json.Unmarshal(b, &x)
			p.Experiences = append(p.Experiences, x)
		}
		if e != nil {
			return p, e
		}
	}
	return p, rows.Err()
}

func (s *Store) cv(ctx context.Context) ([]byte, error) {
	var pdf []byte
	e := s.pool.QueryRow(ctx, `SELECT pdf FROM portfolio_cv WHERE singleton`).Scan(&pdf)
	if e == pgx.ErrNoRows {
		return nil, nil
	}
	return pdf, e
}

func (s *Store) deleteProject(ctx context.Context, id string) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM documents WHERE kind='project' AND id=$1`, id)
	return err
}

func (s *Store) saveCV(ctx context.Context, pdf []byte) error {
	_, e := s.pool.Exec(ctx, `INSERT INTO portfolio_cv(singleton,pdf) VALUES(true,$1) ON CONFLICT(singleton) DO UPDATE SET pdf=EXCLUDED.pdf`, pdf)
	return e
}
func (s *Store) save(ctx context.Context, kind, id string, v any) error {
	b, e := json.Marshal(v)
	if e != nil {
		return e
	}
	_, e = s.pool.Exec(ctx, `INSERT INTO documents(kind,id,data) VALUES($1,$2,$3) ON CONFLICT(kind,id) DO UPDATE SET data=EXCLUDED.data,updated_at=now()`, kind, id, b)
	return e
}
func (s *Store) ai(ctx context.Context) (AIConfig, error) {
	c := defaultAI()
	var b []byte
	e := s.pool.QueryRow(ctx, `SELECT data FROM documents WHERE kind='ai' AND id='main'`).Scan(&b)
	if e == pgx.ErrNoRows {
		return c, nil
	}
	if e != nil {
		return c, e
	}
	e = json.Unmarshal(b, &c)
	return c, e
}

type rateBucket struct {
	key    string
	limit  int
	window time.Duration
}

func (s *Store) consumeBuckets(ctx context.Context, buckets ...rateBucket) (int, error) {
	tx, e := s.pool.Begin(ctx)
	if e != nil {
		return 0, e
	}
	defer tx.Rollback(ctx)
	for _, bucket := range buckets {
		var count int
		e = tx.QueryRow(ctx, `
			INSERT INTO rate_limits(key,count,expires_at) VALUES($1,1,now()+$3::integer*interval '1 second')
			ON CONFLICT(key) DO UPDATE SET
				count=CASE WHEN rate_limits.expires_at<=now() THEN 1 ELSE rate_limits.count+1 END,
				expires_at=CASE WHEN rate_limits.expires_at<=now() THEN EXCLUDED.expires_at ELSE rate_limits.expires_at END
			WHERE rate_limits.expires_at<=now() OR rate_limits.count < $2
			RETURNING count
		`, bucket.key, bucket.limit, int(bucket.window/time.Second)).Scan(&count)
		if e == pgx.ErrNoRows {
			var seconds int
			e = tx.QueryRow(ctx, `SELECT GREATEST(1, CEIL(EXTRACT(EPOCH FROM expires_at-now())))::int FROM rate_limits WHERE key=$1`, bucket.key).Scan(&seconds)
			return seconds, e
		}
		if e != nil {
			return 0, e
		}
	}
	return 0, tx.Commit(ctx)
}

func (s *Store) consume(ctx context.Context, keys []string, limits []int) error {
	buckets := make([]rateBucket, len(keys))
	for index, key := range keys {
		buckets[index] = rateBucket{key, limits[index], 48 * time.Hour}
	}
	retry, e := s.consumeBuckets(ctx, buckets...)
	if e == nil && retry > 0 {
		return apiError(http.StatusTooManyRequests, "Batas penggunaan tercapai. Silakan coba lagi nanti.")
	}
	return e
}
