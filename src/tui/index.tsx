import React, { useEffect, useRef, useState } from 'react';
import { render, Box, Text, useApp, useInput, useStdout } from 'ink';
import type { Catalog, ProviderStatus } from '../providers/catalog.js';
import { Health, profileTask, rank } from '../routing/rank.js';

const mint = '#a7e8bf';
const muted = '#8c9691';
const line = '#39423d';
const clean = (text: string) => text.replace(/[\x00-\x1f\x7f-\x9f]/g, ' ');
const context = (n?: number) => n ? `${Math.round(n / 1024)}k` : 'unknown';
const capability = (value: boolean | null) => value === null ? 'unknown' : value ? 'yes' : 'no';

interface Props {
  catalog: Catalog;
  health: Health;
  initialStatuses: ProviderStatus[];
  demo?: boolean;
}

export function Dashboard({ catalog, health, initialStatuses, demo = false }: Props) {
  const { exit } = useApp();
  const { stdout } = useStdout();
  const [size, setSize] = useState({ columns: stdout.columns || 100, rows: stdout.rows || 32 });
  const [mode, setMode] = useState<'chat' | 'code'>('chat');
  const [statuses, setStatuses] = useState(initialStatuses);
  const [selection, setSelection] = useState(0);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [provider, setProvider] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [help, setHelp] = useState(false);
  const [updated, setUpdated] = useState(new Date());
  const busy = useRef(false);
  const alive = useRef(true);

  useEffect(() => {
    const resize = () => setSize({ columns: stdout.columns || 100, rows: stdout.rows || 32 });
    stdout.on('resize', resize);
    return () => { stdout.off('resize', resize); };
  }, [stdout]);

  async function refresh() {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    try {
      const next = await catalog.refresh();
      if (alive.current) { setStatuses(next); setUpdated(new Date()); setError(''); }
    } catch {
      if (alive.current) setError('Refresh failed. Press r to try again.');
    } finally {
      busy.current = false;
      if (alive.current) setRefreshing(false);
    }
  }

  useEffect(() => {
    alive.current = true;
    const timer = setInterval(() => { void refresh(); }, 60_000);
    return () => { alive.current = false; clearInterval(timer); };
  }, [catalog]);

  const task = profileTask([{ role: 'user', content: mode === 'chat' ? 'Hello' : 'Fix this code' }], mode === 'code');
  const ranking = rank(catalog.models(), task, health);
  const models = ranking.ranked.filter(({ model }) =>
    (provider === 'all' || model.provider.id === provider) && model.ref.toLowerCase().includes(query.toLowerCase()));
  const index = Math.min(selection, Math.max(0, models.length - 1));
  const selected = models[index];
  const compact = size.columns < 90;
  const short = size.rows < 27;
  const pageSize = Math.max(1, size.rows - (short ? 16 : 23));
  const start = Math.floor(index / pageSize) * pageSize;
  const visible = models.slice(start, start + pageSize);
  const ready = statuses.filter(s => s.ok).length;
  const excluded = Object.values(ranking.excluded).reduce((sum, count) => sum + count, 0);

  useEffect(() => { setSelection(0); }, [mode, query, provider]);

  useInput((input, key) => {
    if (key.ctrl && input === 'c') { exit(); return; }
    if (searching) {
      if (key.escape) { setSearching(false); setQuery(''); }
      else if (key.return) setSearching(false);
      else if (key.backspace || key.delete) setQuery(q => q.slice(0, -1));
      else if (input && !key.ctrl && !key.meta && !key.upArrow && !key.downArrow) setQuery(q => (q + input).slice(0, 100));
      return;
    }
    if (input === 'q') exit();
    else if (key.escape) { setQuery(''); setHelp(false); }
    else if (input === '/') setSearching(true);
    else if (input === 'c') setMode('chat');
    else if (input === 'a') setMode('code');
    else if (input === 'r') void refresh();
    else if (input === '?') setHelp(v => !v);
    else if (input === 'p') {
      const ids = ['all', ...statuses.map(s => s.id)];
      setProvider(ids[(ids.indexOf(provider) + 1) % ids.length]);
    }
    else if (key.upArrow || input === 'k') setSelection(Math.max(0, index - 1));
    else if (key.downArrow || input === 'j') setSelection(Math.min(Math.max(0, models.length - 1), index + 1));
    else if (key.pageDown) setSelection(Math.min(Math.max(0, models.length - 1), index + pageSize));
    else if (key.pageUp) setSelection(Math.max(0, index - pageSize));
  });

  if (size.columns < 48 || size.rows < 19) return <Box flexDirection="column">
    <Text bold color={mint}>ONE ROUTER</Text>
    <Text>Resize to at least 48 columns × 19 rows.</Text>
    <Text color={muted}>q quit · r refresh · {ready}/{statuses.length} providers reachable</Text>
  </Box>;

  return <Box flexDirection="column" width={size.columns} paddingX={1}>
    <Box justifyContent="space-between" marginBottom={short ? 0 : 1}>
      <Text bold color={mint}>◈ ONE ROUTER {size.columns >= 70 && <Text color={muted}>/ model explorer</Text>}</Text>
      <Text color={muted}>{demo ? 'DEMO' : 'LOCAL'} · {refreshing ? 'refreshing…' : updated.toLocaleTimeString([], { hour12: false })}</Text>
    </Box>
    <Box borderStyle="round" borderColor={line} paddingX={1} justifyContent="space-between">
      <Text><Text color={mint} bold>{ready}/{statuses.length}</Text><Text color={muted}> providers</Text></Text>
      <Text><Text color="white" bold>{catalog.models().length}</Text><Text color={muted}> free models</Text></Text>
      <Text><Text color="white" bold>{ranking.ranked.length}</Text><Text color={muted}> eligible</Text></Text>
      {!compact && <Text><Text color={excluded ? 'yellow' : muted}>{excluded}</Text><Text color={muted}> excluded</Text></Text>}
    </Box>
    <Box marginY={short ? 0 : 1} gap={2}>
      <Text color={mode === 'chat' ? mint : muted} bold={mode === 'chat'}>[c] Chat</Text>
      <Text color={mode === 'code' ? mint : muted} bold={mode === 'code'}>[a] Agent + tools</Text>
      <Text color={muted}>[p] {clean(provider)}</Text>
    </Box>
    <Box flexDirection="row">
      {!compact && <Box width={25} flexDirection="column" borderStyle="round" borderColor={line} paddingX={1} marginRight={1}>
        <Text bold color={muted}>PROVIDERS</Text>
        {statuses.slice(0, pageSize).map(s => <Box key={s.id} justifyContent="space-between">
          <Text color={s.ok ? 'white' : 'yellow'} wrap="truncate-end">{s.ok ? '●' : '○'} {clean(s.id)}</Text>
          <Text color={muted}>{s.free}</Text>
        </Box>)}
        {statuses.length > pageSize && <Text color={muted}>+{statuses.length - pageSize} more · p filter</Text>}
      </Box>}
      <Box flexGrow={1} flexDirection="column" borderStyle="round" borderColor={line} paddingX={1}>
        <Box justifyContent="space-between">
          <Text color={muted} bold>RANKED MODELS</Text>
          <Text color={muted}>{models.length ? `${start + 1}–${Math.min(start + pageSize, models.length)} / ${models.length}` : '0 results'}</Text>
        </Box>
        {visible.map((entry, offset) => <Box key={entry.model.ref} backgroundColor={start + offset === index ? '#263c30' : undefined}>
          <Box width={7}><Text color={start + offset === index ? mint : muted}>{start + offset === index ? '›' : ' '} {start + offset + 1}</Text></Box>
          <Box flexGrow={1} flexShrink={1}><Text color={start + offset === index ? mint : 'white'} bold={start + offset === index} wrap="truncate-end">{clean(entry.model.ref)}</Text></Box>
          {!compact && <Box width={9} justifyContent="flex-end"><Text color={muted}>{context(entry.model.contextLength)}</Text></Box>}
        </Box>)}
        {!models.length && <Text color="yellow">{catalog.models().length ? 'No matching routes. Clear search or change mode/provider.' : 'No free models. Configure a provider, then press r.'}</Text>}
      </Box>
    </Box>
    <Box marginTop={short ? 0 : 1}><Text color={searching ? mint : muted} wrap="truncate-end">/ {query || (searching ? 'type to filter…' : 'Search models')} {searching ? '▏  Enter apply · Esc clear' : ''}</Text></Box>
    {!short && <Box flexDirection="column" borderStyle="round" borderColor={line} paddingX={1}>
      <Text color={mint} bold wrap="truncate-end">{selected ? clean(selected.model.ref) : 'ROUTE DETAILS'}</Text>
      <Text color={muted} wrap="truncate-end">{selected ? `Context ${context(selected.model.contextLength)} · Tools ${capability(selected.model.capabilities.tools)} · Vision ${capability(selected.model.capabilities.vision)} · ${selected.model.price}` : 'Select a model to inspect its capabilities.'}</Text>
      <Text wrap="truncate-end">{selected ? clean(selected.why.join(' · ') || 'Balanced default ranking') : 'onerouter init · configure providers · onerouter models'}</Text>
      <Text color={muted} wrap="truncate-end">{Object.entries(ranking.excluded).map(([reason, count]) => `${count} ${reason}`).join(' · ') || 'Ranking is an estimate for this workload, not a benchmark.'}</Text>
    </Box>}
    <Text color={statuses.some(s => !s.ok) ? 'yellow' : muted} wrap="truncate-end">{error || statuses.filter(s => !s.ok).map(s => `${clean(s.id)}: ${clean(s.error ?? 'unavailable')}`).join(' · ') || (demo ? 'Sample catalog · no provider credentials or network required.' : 'Catalog checks every 60s · request telemetry belongs to the separate server process.')}</Text>
    <Box marginTop={short ? 0 : 1}><Text color={muted} wrap="truncate-end">↑↓ select · / search · p provider · r refresh · ? help · q quit</Text></Box>
    {help && <Text color={mint} wrap="truncate-end">c chat · a agent · j/k navigate · PgUp/PgDn page · Enter finish search · Esc clear</Text>}
  </Box>;
}

export function startTui(catalog: Catalog, health: Health, statuses: ProviderStatus[], demo = false) {
  return render(<Dashboard catalog={catalog} health={health} initialStatuses={statuses} demo={demo} />, { alternateScreen: true, incrementalRendering: true });
}
