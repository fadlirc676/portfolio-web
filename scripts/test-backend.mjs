import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
function run(cmd, args, options = {}) { const r = spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true, ...options }); if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr || r.stdout || r.error}`); return r.stdout.trim(); }
const name = `portfolio-starter-test-${randomBytes(5).toString('hex')}`;
const password = (await readFile('.secrets/db_password', 'utf8')).trim();
const secretPath = `${process.cwd().replaceAll('\\', '/')}/.secrets/db_password`;
let created = false;
try {
  run('docker', ['run', '-d', '--rm', '--name', name, '--memory=256m', '-p', '127.0.0.1::5432', '--mount', `type=bind,source=${secretPath},target=/run/secrets/password,readonly`, '-e', 'POSTGRES_PASSWORD_FILE=/run/secrets/password', '-e', 'POSTGRES_DB=portfolio_test', 'postgres:18-alpine']); created = true;
  const port = run('docker', ['port', name, '5432/tcp']).split(':').at(-1);
  for (let i = 0; i < 40; i++) { const r = spawnSync('docker', ['exec', name, 'pg_isready', '-U', 'postgres', '-d', 'portfolio_test'], { windowsHide: true, stdio: 'ignore' }); if (r.status === 0) break; await new Promise(resolve => setTimeout(resolve, 500)); }
  const result = spawnSync('go', ['test', '-count=1', '-v', './...'], { cwd: 'backend', stdio: 'inherit', windowsHide: true, env: { ...process.env, TEST_DATABASE_URL: `postgres://postgres:${encodeURIComponent(password)}@127.0.0.1:${port}/portfolio_test?sslmode=disable` } });
  process.exitCode = result.status || (result.error ? 1 : 0);
} finally { if (created) run('docker', ['rm', '-f', name]); }
