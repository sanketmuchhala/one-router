<div align="center">
  <h1>◈ ONE ROUTER</h1>
  <p>Inference, intelligently routed.</p>
  <p><a href="https://one-router.dev/">Website & interactive preview</a> · <a href="docs/INTERFACES.md">Interface guide</a> · <a href="docs/architecture.md">Architecture</a></p>
</div>

One OpenAI- and Anthropic-compatible endpoint for your free and local AI models. One Router discovers eligible models, ranks them for each request, and falls back when a provider is rate limited or unavailable before an answer starts.

- **Workload-aware routes:** chat, code, reasoning, tool use, vision, and context requirements affect model selection.
- **Provider fallback:** failed models and accounts enter cooldown; automatic requests can try another eligible model.
- **Terminal model explorer:** search, provider filters, full-list navigation, capability inspection, chat/agent modes, and catalog refresh.
- **Cloud and local adapters:** OpenRouter, Groq, Cerebras, Gemini, Mistral, SambaNova, Hugging Face, Ollama, LM Studio, and OpenAI-compatible endpoints.
- **Client access keys:** generate and revoke gateway Bearer tokens independently of provider credentials.

## Get started

Requires **Node.js 22+** (required by Ink, the terminal renderer).

```sh
npm install -g @sanketmuchhala1/onerouter
onerouter init
```

Edit `~/.onerouter/config.json` to enable your providers. Export the environment variables referenced by `apiKey: "env:NAME"`. For local-only use, keep an Ollama entry and run Ollama with a model pulled. See [onerouter.example.json](onerouter.example.json).

```sh
onerouter key create my-app   # Save the generated fr_… key; shown once
onerouter serve
```

In another terminal:

```sh
onerouter models             # Explore your own provider catalogs
onerouter models --demo      # Try the redesigned interface without credentials
onerouter models --json      # Machine-readable catalog and rankings
```

The gateway listens on `http://127.0.0.1:4141`. Point OpenAI-compatible clients at `http://127.0.0.1:4141/v1`; Anthropic clients use the base URL without `/v1`.

```sh
curl http://127.0.0.1:4141/v1/chat/completions \
  -H "Authorization: Bearer YOUR_ROUTER_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "onerouter/auto",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## Terminal controls

| Key | Action |
| --- | --- |
| `↑` / `↓`, `j` / `k` | Select a model, scrolling through the full list |
| `Page Up` / `Page Down` | Move one page |
| `/` | Search by provider or model name |
| `Enter` / `Esc` | Finish search / clear search |
| `c` / `a` | Chat / agent with tools rankings |
| `p` | Cycle provider filters |
| `r` | Refresh provider catalogs |
| `?` | Show additional keyboard help |
| `q`, `Ctrl+C` | Quit and restore the terminal |

The layout adapts to terminal size and uses an alternate screen. Catalog checks run every minute while the explorer is open. Provider status means catalog reachability, not a guarantee that the next inference request will succeed. The explorer and gateway are separate processes; the explorer does not display server traffic metrics.

## Free model eligibility

Local models qualify automatically. Hosted models qualify when their catalog confirms zero pricing or an eligible provider account is explicitly configured with `billing: "none"`. Explicitly paid models are excluded. Groq, Cerebras, Gemini, Mistral, and SambaNova need that no-billing configuration. Without a config file, environment-based discovery uses `FREE_ROUTER_NO_BILLING=groq,cerebras` for this assertion.

Provider quotas still apply, and local inference uses your own hardware. Prompts go to the selected provider; configure only local providers if your prompts must stay on your machine. Explicitly selected models do not fall back to other models.

## Develop

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
node dist/cli/index.js models --demo
```

The redesigned CLI is available from this checkout after building. Updating the npm release is a separate release step.

The website uses `index.html` at the repository root and buildless CSS, JavaScript, and assets in `website/`:

```sh
python3 -m http.server 8000
# Open http://localhost:8000

npm ci --prefix website
cd website && npx playwright install chromium && npm test
```

`node scripts/prepare-site.mjs` copies public website assets into `_site/` for a portable static package. The [Website workflow](.github/workflows/pages.yml) checks browser interactions and mobile/tablet/desktop layouts and saves screenshots. GitHub Pages publishes directly from **main → /(root)**; the root `.nojekyll` file keeps the website static. The custom domain is `one-router.dev`; see [domain setup](docs/DOMAIN.md) for Porkbun DNS and HTTPS. The preview uses sample data and never connects to visitors’ provider accounts.

## Documentation

- [Interface guide](docs/INTERFACES.md)
- [Architecture](docs/architecture.md)
- [Routing](docs/ROUTING.md)
- [Telemetry](docs/TELEMETRY.md)
- [Roadmap](docs/ROADMAP.md)

Advanced policy, hedging, workflow, and telemetry documents include planned work; the current gateway implements automatic ranking, sequential fallback, cooldowns, and conversation affinity.

## License

MIT
