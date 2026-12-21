# Connect one-router.dev

The website is published from `main` at the repository root. `CNAME` sets the intended domain to `one-router.dev`; public links and canonical metadata use that address. Porkbun must also point the domain at GitHub Pages.

## Porkbun DNS

In Porkbun, open **Domain Management → one-router.dev → DNS → Quick DNS Config → GitHub**. In the additional DNS requirements, use:

- **Host:** `www`
- **Answer:** `sanketmuchhala.github.io`

Submit the configuration. Porkbun’s GitHub preset sets the root records and the subdomain record. Use the GitHub username hostname without a repository path.

If entering the records manually, use this configuration. For root records, Porkbun’s Host field is blank:

| Type | Host in Porkbun | Answer |
| --- | --- | --- |
| A | blank | 185.199.108.153 |
| A | blank | 185.199.109.153 |
| A | blank | 185.199.110.153 |
| A | blank | 185.199.111.153 |
| CNAME | www | sanketmuchhala.github.io |

Replace existing web parking or conflicting root `A`/`ALIAS` records and the old `www` record. Preserve unrelated email and verification records. Use the default TTL. If an old root `AAAA` record exists, either remove that conflicting web record or use all four GitHub Pages IPv6 addresses from the official guide.

These changes apply in Porkbun when the domain uses Porkbun’s nameservers. The publication check prints the public nameservers so a different DNS host can be identified.

## GitHub Pages and HTTPS

In [repository Pages settings](https://github.com/sanketmuchhala/one-router/settings/pages), keep **main → /(root)** as the publishing source and set **Custom domain** to `one-router.dev` if it is not already shown. After GitHub’s DNS check succeeds and its certificate is available, enable **Enforce HTTPS**.

DNS changes and certificate provisioning are asynchronous. Run the Website workflow’s publication check again after the records are saved. It reports nameservers, IPv4/IPv6 records, the final HTTP status, and whether the response contains the One Router page.

## Official instructions

- [Porkbun: connect a domain to GitHub Pages](https://kb.porkbun.com/article/64-how-to-connect-your-domain-to-github-pages)
- [GitHub Pages: custom-domain DNS records](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
