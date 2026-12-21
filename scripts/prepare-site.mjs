import { cp, mkdir, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const output = new URL('_site/', root);
await mkdir(new URL('website/', output), { recursive: true });
await cp(new URL('index.html', root), new URL('index.html', output));
for (const path of ['app.js', 'styles.css', 'assets']) {
  await cp(new URL(`website/${path}`, root), new URL(`website/${path}`, output), { recursive: true });
}
await writeFile(new URL('.nojekyll', output), '');
console.log('Prepared _site/ for GitHub Pages.');
