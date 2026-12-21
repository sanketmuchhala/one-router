'use strict';
// Illustrative fixtures, deliberately separate from visitors’ live provider catalogs.
const models = [
  { name: 'llama-3.3-70b', provider: 'openrouter', size: 70, context: '128k', tools: true, vision: false, coder: false, price: 'zero-price' },
  { name: 'qwen-coder-32b', provider: 'groq', size: 32, context: '128k', tools: true, vision: false, coder: true, price: 'no-billing' },
  { name: 'llama-3.3-70b', provider: 'groq', size: 70, context: '128k', tools: true, vision: false, coder: false, price: 'no-billing' },
  { name: 'qwen-coder-14b', provider: 'ollama', size: 14, context: '32k', tools: true, vision: false, coder: true, price: 'local' },
  { name: 'gemma-3-27b', provider: 'openrouter', size: 27, context: '128k', tools: false, vision: true, coder: false, price: 'zero-price' },
  { name: 'llama-3.1-8b', provider: 'groq', size: 8, context: '128k', tools: true, vision: false, coder: false, price: 'no-billing' },
  { name: 'qwen-2.5-7b', provider: 'ollama', size: 7, context: '32k', tools: true, vision: false, coder: false, price: 'local' },
  { name: 'gemma-3-4b', provider: 'ollama', size: 4, context: '32k', tools: false, vision: true, coder: false, price: 'local' },
];
const providers = [{ id: 'all', label: 'All providers' }, { id: 'openrouter', label: 'OpenRouter' }, { id: 'groq', label: 'Groq' }, { id: 'ollama', label: 'Ollama' }, { id: 'cerebras', label: 'Cerebras', offline: true }];
const state = { mode: 'chat', provider: 'all', query: '', selected: '' };
const $ = id => document.getElementById(id);
const ref = model => `${model.provider}/${model.name}`;
function ranking() {
  return models.filter(model => state.mode !== 'code' || model.tools).map(model => ({ ...model,
    score: Math.log10(model.size) / 3 + (model.coder ? state.mode === 'code' ? .25 : -.15 : 0) + (state.mode === 'code' ? .05 : 0) - (model.provider === 'ollama' ? .1 : 0),
  })).sort((a, b) => b.score - a.score || ref(a).localeCompare(ref(b)));
}
function visibleModels() {
  return ranking().filter(model => (state.provider === 'all' || state.provider === model.provider) && ref(model).includes(state.query.toLowerCase()));
}
function button(text, className) {
  const element = document.createElement('button'); element.type = 'button'; element.className = className; element.textContent = text; return element;
}
function renderDemo() {
  const ranked = ranking();
  const visible = visibleModels();
  if (!visible.some(model => ref(model) === state.selected)) state.selected = visible[0] ? ref(visible[0]) : '';
  document.querySelectorAll('[data-mode]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.mode === state.mode)));
  $('eligible-count').textContent = String(ranked.length);
  $('excluded-count').textContent = String(models.length - ranked.length);
  $('provider-filters').replaceChildren(...providers.map(provider => {
    const el = button('', 'provider-filter');
    el.setAttribute('aria-pressed', String(state.provider === provider.id));
    el.setAttribute('aria-label', `${provider.label}${provider.offline ? ', sample provider offline' : ''}`);
    const dot = document.createElement('span'); dot.className = `status${provider.offline ? ' offline' : ''}`; dot.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span'); label.textContent = provider.label;
    const count = document.createElement('span'); count.className = 'count'; count.textContent = String(provider.id === 'all' ? ranked.length : ranked.filter(m => m.provider === provider.id).length);
    el.append(dot, label, count);
    el.addEventListener('click', () => { state.provider = provider.id; renderDemo(); $('provider-filters').querySelector(`[aria-label="${el.getAttribute('aria-label')}"]`)?.focus({ preventScroll: true }); });
    return el;
  }));
  $('model-list').replaceChildren(...visible.map(model => {
    const el = button('', 'model-row'); el.setAttribute('aria-pressed', String(state.selected === ref(model))); el.setAttribute('aria-label', `Inspect ${ref(model)}`);
    const name = document.createElement('span'); name.className = 'model-ref';
    const provider = document.createElement('span'); provider.className = 'model-provider'; provider.textContent = `${model.provider}/`;
    name.append(provider, model.name);
    const context = document.createElement('span'); context.className = 'model-context'; context.textContent = model.context;
    const tools = document.createElement('span'); tools.className = 'model-tools'; tools.textContent = model.tools ? 'yes' : 'no';
    el.append(name, context, tools);
    el.addEventListener('click', () => { state.selected = ref(model); renderDemo(); focusSelected(); });
    return el;
  }));
  $('empty-results').hidden = visible.length > 0;
  $('result-count').textContent = `${visible.length} ${visible.length === 1 ? 'model' : 'models'} shown`;
  const selected = visible.find(model => ref(model) === state.selected);
  $('route-name').textContent = selected ? ref(selected) : 'No route selected';
  $('route-price').textContent = selected ? selected.price : '—';
  $('route-reason').textContent = selected ? `${selected.size}B parameters${selected.coder && state.mode === 'code' ? ' · coding model' : ''}${state.mode === 'code' ? ' · supports tools' : ''}${selected.provider === 'ollama' ? ' · on this machine' : ''}` : state.provider === 'cerebras' ? 'This sample provider is offline. Choose another provider.' : 'Clear your search or choose another provider to explore routes.';
  $('route-capabilities').replaceChildren(...(selected ? [`Context ${selected.context}`, `Tools ${selected.tools ? 'yes' : 'no'}`, `Vision ${selected.vision ? 'yes' : 'no'}`] : []).map(text => { const span = document.createElement('span'); span.textContent = text; return span; }));
}
function focusSelected() { $('model-list').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }
document.querySelectorAll('[data-mode]').forEach(el => el.addEventListener('click', () => { state.mode = el.dataset.mode; state.selected = ''; renderDemo(); }));
$('model-search').addEventListener('input', e => { state.query = e.target.value; renderDemo(); });
$('reset-demo').addEventListener('click', () => { Object.assign(state, { mode: 'chat', provider: 'all', query: '', selected: '' }); $('model-search').value = ''; renderDemo(); });
$('demo').addEventListener('keydown', event => {
  if (event.target instanceof HTMLInputElement) {
    if (event.key === 'Escape') { state.query = ''; event.target.value = ''; renderDemo(); event.target.blur(); $('demo').focus({ preventScroll: true }); }
    return;
  }
  const visible = visibleModels();
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const index = visible.findIndex(model => ref(model) === state.selected);
    const next = Math.max(0, Math.min(visible.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
    if (visible[next]) { state.selected = ref(visible[next]); renderDemo(); focusSelected(); }
  } else if (event.key.toLowerCase() === 'c' || event.key.toLowerCase() === 'a') {
    state.mode = event.key.toLowerCase() === 'c' ? 'chat' : 'code'; renderDemo();
  } else if (event.key === '/') { event.preventDefault(); $('model-search').focus(); }
});
const snippets = {
  curl: { code: `curl http://127.0.0.1:4141/v1/chat/completions \\\n  -H "Authorization: Bearer YOUR_ROUTER_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{
    "model": "onerouter/auto",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`, note: 'Replace YOUR_ROUTER_KEY with the fr_… key you generated. Run this in a second terminal while the gateway is serving.' },
  python: { code: `import os
from openai import OpenAI

client = OpenAI(
    base_url="http://127.0.0.1:4141/v1",
    api_key=os.environ["ONEROUTER_API_KEY"],
)
response = client.chat.completions.create(
    model="onerouter/auto",
    messages=[{"role": "user", "content": "Hello!"}],
)
print(response.choices[0].message.content)`, note: 'Install with pip install openai. Set ONEROUTER_API_KEY to your generated fr_… client key.' },
  javascript: { code: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "http://127.0.0.1:4141/v1",
  apiKey: process.env.ONEROUTER_API_KEY,
});
const response = await client.chat.completions.create({
  model: "onerouter/auto",
  messages: [{ role: "user", content: "Hello!" }],
});
console.log(response.choices[0].message.content);`, note: 'Install with npm install openai. Run as an ES module and set ONEROUTER_API_KEY to your generated fr_… client key.' },
  anthropic: { code: `import os
from anthropic import Anthropic

client = Anthropic(
    base_url="http://127.0.0.1:4141",
    api_key=os.environ["ONEROUTER_API_KEY"],
)
response = client.messages.create(
    model="onerouter/auto",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello!"}],
)
print(response.content)`, note: 'Install with pip install anthropic. The Anthropic base URL omits /v1. Set ONEROUTER_API_KEY to your generated fr_… client key.' },
};
function setClient(client) {
  document.querySelectorAll('[data-client]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.client === client)));
  $('client-code').querySelector('code').textContent = snippets[client].code;
  $('client-note').textContent = snippets[client].note;
}
document.querySelectorAll('[data-client]').forEach(el => el.addEventListener('click', () => setClient(el.dataset.client)));
let toastTimer;
document.querySelectorAll('[data-copy]').forEach(el => el.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($(el.dataset.copy).textContent);
    $('toast').textContent = 'Copied to clipboard';
  } catch {
    const range = document.createRange(); range.selectNodeContents($(el.dataset.copy));
    const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    $('toast').textContent = 'Text selected. Press Ctrl+C or ⌘C to copy.';
  }
  $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3500);
}));
renderDemo();
setClient('curl');
