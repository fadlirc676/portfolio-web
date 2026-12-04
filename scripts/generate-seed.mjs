import { readFile, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
async function exportsOf(file) {
  const source = await readFile(file, 'utf8');
  const code = stripTypeScriptTypes(source);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}
const { initialProfile, initialProjects } = await exportsOf('src/content.ts');
const { initialExperience } = await exportsOf('src/experience.ts');
await writeFile('backend/seed.json', JSON.stringify({ profile: initialProfile, projects: initialProjects, experiences: initialExperience }, null, 2) + '\n');
console.log('Seed Go diperbarui dari konten portfolio.');
