import { mkdir, readFile, writeFile, access, chmod } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
await mkdir('.secrets', { recursive: true, mode: 0o700 });
async function exists(path) { try { await access(path); return true; } catch { return false; } }
async function create(name, content) { const path = `.secrets/${name}`; if (!await exists(path)) await writeFile(path, content, { mode: 0o600, flag: 'wx' }); }
const token = () => randomBytes(32).toString('hex');
await create('db_password', token());
await create('admin_password', token());
await create('ai_master', token());
const dbPassword = (await readFile('.secrets/db_password', 'utf8')).trim();
await create('database_url', `postgres://portfolio:${encodeURIComponent(dbPassword)}@db:5432/portfolio?sslmode=disable`);
await create('ai_config.json', '{}');
// Compose mounts these as individual read-only files. The 0700 parent protects
// the host, while 0444 lets the unprivileged container UID read its own mounts.
if (process.platform !== 'win32') {
  await chmod('.secrets', 0o700);
  for (const name of ['db_password', 'database_url', 'admin_password', 'ai_master', 'ai_config.json']) await chmod(`.secrets/${name}`, 0o444);
}
console.log('Secret server disiapkan di .secrets; nilai credential tidak ditampilkan. File yang sudah ada dipertahankan.');
