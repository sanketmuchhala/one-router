# One Router interfaces

## Terminal model explorer

Build the checkout with `pnpm build`, then run `node dist/cli/index.js models`. Add `--demo` for an offline sample catalog. `--config FILE` selects another provider configuration. `--json` emits valid JSON and strips provider credentials; redirected output without that flag is plain text.

The explorer lists every eligible model, pages to keep the selection visible, and shows the selected model’s context, tools, vision, price class, and ranking reasons. `/` filters model references; `p` cycles provider filters. `c` ranks for general chat and `a` ranks for coding agents with tool use. These controls explore rankings; they do not change the gateway configuration or send inference requests.

`r` refreshes catalogs. A timer does the same every 60 seconds, with overlapping refreshes prevented. Catalog failures remain visible, and the provider’s last successful model list is retained, matching gateway behavior. A catalog being reachable does not prove its inference endpoint is healthy.

The UI resizes with the terminal. Below 90 columns, the provider sidebar is omitted; below 27 rows, route details are omitted to preserve the list. The minimum usable size is 48 columns by 19 rows. `q` or `Ctrl+C` exits through Ink cleanup and restores the original terminal screen.

Traffic, latency, and cost savings are not displayed because the explorer runs separately from the gateway. Rankings use this process’s catalog and health state, not the running server’s telemetry.

## Website

The root `index.html` and assets in `website/` provide a responsive project page with a browser-based explorer preview, provider eligibility reference, and setup instructions with cURL, Python, JavaScript, and Anthropic examples. All preview models, availability, and rankings are illustrative. The page makes no inference requests and never asks for credentials.

The preview supports workload changes, provider filters, model search, keyboard selection, route details, and reset. Copy buttons use the browser clipboard when available and otherwise select the text for manual copying. Navigation and FAQ disclosures work without JavaScript; interactive examples require JavaScript.

### Preview and check

```sh
python3 -m http.server 8000
npm ci --prefix website
cd website
npx playwright install chromium
npm test
```

Browser checks cover filtering and empty states, workload exclusions, route inspection, keyboard controls, code examples, clipboard copy, and horizontal overflow at 375, 768, and 1440 pixels. CI also saves screenshots as the `website-previews` artifact.

### Publish to GitHub Pages

The repository’s `Website` workflow runs on pushes to `main` and manual dispatch. It validates the website, saves screenshots, and packages the public files into a `website-static` artifact.

GitHub Pages publishes directly from **Settings → Pages → Source → Deploy from a branch → main → /(root)**. The root `index.html` is the entry page, and `.nojekyll` disables Jekyll processing. GitHub’s native `pages build and deployment` workflow handles publication after each push. The custom domain is `https://one-router.dev/`, declared in the root `CNAME` file. See [domain setup](DOMAIN.md) for the Porkbun DNS records and GitHub HTTPS setting.

Relative asset paths support the `/one-router/` project subpath. `scripts/prepare-site.mjs` creates a standalone `_site/` package containing only the public page and its assets. No provider credentials belong in the public site. The Website workflow also checks the published URL over HTTPS and confirms that it serves the One Router page. This external availability check is advisory because the account’s domain can reject automated requests; source and browser checks still fail the workflow when broken.
