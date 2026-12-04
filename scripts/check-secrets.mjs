import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
let secrets = [];
for (const name of ['db_password', 'database_url', 'ai_master', 'admin_password']) {
  try { const value = (await readFile(`.secrets/${name}`, 'utf8')).trim(); if (value.length > 12) secrets.push(value); } catch { /* Production build receives no secrets. */ }
}
async function scan(path) {
  let entries; try { entries = await readdir(path, { withFileTypes: true }); } catch { return []; }
  const failures = [];
  for (const entry of entries) {
    const full = join(path, entry.name);
    if (entry.isDirectory()) failures.push(...await scan(full));
    else if (entry.isFile()) { const data = await readFile(full); const text = data.toString('utf8'); if (secrets.some(secret => data.includes(Buffer.from(secret))) || /sk-[A-Za-z0-9._-]{24,}/.test(text)) failures.push(full); }
  }
  return failures;
}
const failures = (await Promise.all(['src', 'public', 'dist'].map(scan))).flat();
if (failures.length) { console.error(`Build dihentikan: kemungkinan credential server ditemukan di ${failures.join(', ')}. Nilai credential tidak ditampilkan.`); process.exitCode = 1; }
else console.log('Secret scan lulus: tidak ada credential server pada source frontend atau aset publik.');
