import { cp, mkdir, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const output = new URL('_site/', root);
await mkdir(output, { recursive: true });
for (const path of ['index.html', 'app.js', 'styles.css', 'assets']) {
  await cp(new URL(`website/${path}`, root), new URL(path, output), { recursive: true });
}
await writeFile(new URL('.nojekyll', output), '');
console.log('Prepared _site/ for GitHub Pages.');
