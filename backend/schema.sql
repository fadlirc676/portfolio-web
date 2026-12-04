CREATE TABLE IF NOT EXISTS documents (
  kind text NOT NULL CHECK (kind IN ('profile','project','experience','ai')),
  id text NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind,id)
);
CREATE TABLE IF NOT EXISTS portfolio_cv (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  pdf bytea NOT NULL CHECK (octet_length(pdf) BETWEEN 8 AND 2097152)
);
CREATE TABLE IF NOT EXISTS admins (
  email text PRIMARY KEY,
  password_hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  email text NOT NULL REFERENCES admins(email) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL,
  expires_at timestamptz NOT NULL
);
