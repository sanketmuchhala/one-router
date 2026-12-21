import { Catalog } from '../providers/catalog.js';
import { resolveProvider } from '../providers/index.js';

/** Offline fixture for exploring the interface. Never dispatched to a real provider. */
export async function demoCatalog() {
  const providers = ['cloud', 'fast', 'local', 'offline'].map(id => resolveProvider({
    id, kind: 'openai-compatible', billing: 'none',
    baseURL: id === 'local' ? 'http://127.0.0.1:1/v1' : `https://${id}.example.invalid/v1`,
  }));
  let calls = 0;
  const catalog = new Catalog(providers, (async () => {
    const id = calls++ % providers.length;
    if (id === 3) throw new Error('Sample provider is offline.');
    return Response.json({ data: Array.from({ length: 8 }, (_, i) => ({
      id: `${i % 2 ? 'qwen-coder' : 'llama'}-${[70, 32, 14, 8, 7, 4, 3, 1][i]}b`,
      context_length: 131072,
      capabilities: { function_calling: i < 6, vision: i === 6 },
    })) });
  }) as typeof fetch);
  await catalog.refresh();
  return catalog;
}
