import { readFile } from 'node:fs/promises';
import { resolve4 } from 'node:dns/promises';
import { setTimeout } from 'node:timers/promises';

const [owner, repository] = (process.env.GITHUB_REPOSITORY ?? 'sanketmuchhala/one-router').split('/');
let domain;
try { domain = (await readFile(new URL('../CNAME', import.meta.url), 'utf8')).trim(); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const url = new URL(domain ? `https://${domain}/` : `https://${owner}.github.io/${repository}/`);
console.log(`Checking published website at ${url}`);
for (let attempt = 1; attempt <= 5; attempt++) {
  try {
    const addresses = await resolve4(url.hostname);
    console.log(`DNS: ${addresses.join(', ')}`);
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = await response.text();
    if (!html.includes('Your models.') || !html.includes('One front door.')) {
      throw new Error('The domain is responding, but the One Router website is not being served.');
    }
    console.log(`Verified HTTPS ${response.status}: One Router website is published.`);
    process.exit(0);
  } catch (error) {
    console.log(`Attempt ${attempt}/5: ${error.cause?.code ?? error.code ?? error.message}`);
    if (attempt < 5) await setTimeout(10_000);
  }
}
console.error('Public website is not ready. Check GitHub Pages settings, DNS and the HTTPS certificate.');
process.exitCode = 1;
