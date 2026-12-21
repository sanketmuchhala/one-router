import { readFile } from 'node:fs/promises';
import { resolve4, resolve6, resolveNs, Resolver } from 'node:dns/promises';
import { setTimeout } from 'node:timers/promises';

const [owner, repository] = (process.env.GITHUB_REPOSITORY ?? 'sanketmuchhala/one-router').split('/');
let domain;
try { domain = (await readFile(new URL('../CNAME', import.meta.url), 'utf8')).trim(); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const url = new URL(domain ? `https://${domain}/` : `https://${owner}.github.io/${repository}/`);
console.log(`Checking published website at ${url}`);
if (domain) {
  const [nameservers, ipv6] = await Promise.allSettled([resolveNs(domain), resolve6(domain)]);
  console.log(`Nameservers: ${nameservers.status === 'fulfilled' ? nameservers.value.join(', ') : nameservers.reason.code}`);
  console.log(`IPv6: ${ipv6.status === 'fulfilled' ? ipv6.value.join(', ') : ipv6.reason.code}`);
  if (nameservers.status === 'fulfilled') {
    await Promise.all(nameservers.value.slice(0, 2).map(async nameserver => {
      try {
        const [address] = await resolve4(nameserver);
        const resolver = new Resolver({ timeout: 2000, tries: 1 });
        resolver.setServers([address]);
        const [root, www] = await Promise.allSettled([
          resolver.resolve4(domain, { ttl: true }), resolver.resolveCname(`www.${domain}`),
        ]);
        console.log(`Authoritative IPv4 (${nameserver}): ${root.status === 'fulfilled' ? root.value.map(record => `${record.address} (TTL ${record.ttl}s)`).join(', ') : root.reason.code}`);
        console.log(`Authoritative www (${nameserver}): ${www.status === 'fulfilled' ? www.value.join(', ') : www.reason.code}`);
      } catch (error) {
        console.log(`Authoritative lookup (${nameserver}): ${error.code ?? error.message}`);
      }
    }));
  }
}
for (let attempt = 1; attempt <= 5; attempt++) {
  try {
    const addresses = await resolve4(url.hostname);
    console.log(`DNS: ${addresses.join(', ')}`);
    let response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    // Account-level Pages domains can redirect the project URL to HTTP.
    // Verify the HTTPS version of that destination before checking its content.
    if (new URL(response.url).protocol === 'http:') {
      const secure = new URL(response.url);
      secure.protocol = 'https:';
      console.log(`Checking HTTPS destination: ${secure}`);
      response = await fetch(secure, { signal: AbortSignal.timeout(15_000) });
    }
    console.log(`Final response: ${response.status} ${response.url}`);
    if (!response.ok) throw new Error(`HTTP ${response.status} at ${response.url}`);
    const html = await response.text();
    if (!html.includes('Your models.') || !html.includes('One front door.')) {
      throw new Error('The domain is responding, but the One Router website is not being served.');
    }
    if (new URL(response.url).protocol !== 'https:') throw new Error('The destination did not remain on HTTPS.');
    console.log(`Verified HTTPS ${response.status}: One Router website is published at ${response.url}`);
    process.exit(0);
  } catch (error) {
    console.log(`Attempt ${attempt}/5: ${error.cause?.code ?? error.code ?? error.message}`);
    if (attempt < 5) await setTimeout(10_000);
  }
}
console.error('Public website could not be verified automatically. Open the published URL in a browser; inspect Pages, DNS and HTTPS settings if it also fails there.');
process.exitCode = 1;
