import { cp, mkdir, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const output = new URL('_site/', root);
await mkdir(new URL('website/', output), { recursive: true });
await cp(new URL('index.html', root), new URL('index.html', output));
for (const path of ['app.js', 'styles.css', 'assets']) {
  await cp(new URL(`website/${path}`, root), new URL(`website/${path}`, output), { recursive: true });
}
await writeFile(new URL('.nojekyll', output), '');
try { await cp(new URL('CNAME', root), new URL('CNAME', output)); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
console.log('Prepared _site/ for GitHub Pages.');
