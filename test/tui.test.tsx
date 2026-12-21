import React from 'react';
import { PassThrough, Writable } from 'node:stream';
import { stripVTControlCharacters } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';
import { render, type Instance } from 'ink';
import { Dashboard } from '../src/tui/index.js';
import { demoCatalog } from '../src/tui/demo.js';
import { Catalog } from '../src/providers/catalog.js';
import { Health } from '../src/routing/rank.js';

const mounted: Instance[] = [];
afterEach(async () => {
  for (const app of mounted.splice(0)) { app.unmount(); await app.waitUntilExit(); }
});

async function mount(columns = 100, rows = 32, empty = false) {
  let output = '';
  const stdout = Object.assign(new Writable({ write(chunk, _encoding, done) { if (chunk.length) output = chunk.toString(); done(); } }), {
    columns, rows, isTTY: true,
  });
  const stdin = Object.assign(new PassThrough(), { isTTY: true, setRawMode() { return this; }, ref() {}, unref() {} });
  const catalog = empty ? new Catalog([]) : await demoCatalog();
  const app = render(<Dashboard catalog={catalog} health={new Health()} initialStatuses={catalog.statuses()} demo />, {
    stdout: stdout as unknown as NodeJS.WriteStream,
    stdin: stdin as unknown as NodeJS.ReadStream,
    stderr: stdout as unknown as NodeJS.WriteStream,
    debug: true, interactive: true, patchConsole: false, exitOnCtrlC: false,
  });
  mounted.push(app);
  async function settle() { await new Promise(resolve => setTimeout(resolve, 40)); await app.waitUntilRenderFlush(); }
  await settle();
  return {
    app, catalog, stdout,
    frame: () => stripVTControlCharacters(output),
    async input(text: string) { stdin.write(text); await settle(); },
    async resize(width: number, height: number) { stdout.columns = width; stdout.rows = height; stdout.emit('resize'); await settle(); },
  };
}

describe('terminal model explorer', () => {
  it('browses beyond the first page and safely filters to no results', async () => {
    const ui = await mount();
    expect(ui.frame()).toContain('24 free models');
    for (let i = 0; i < 20; i++) await ui.input('\u001b[B');
    expect(ui.frame()).toContain('19–24 / 24');
    await ui.input('/');
    await ui.input('no-such-model');
    expect(ui.frame()).toContain('No matching routes');
    await ui.input('\r');
    await ui.input('\u001b[B');
    expect(ui.frame()).toContain('0 results');
    await ui.input('\u001b');
    expect(ui.frame()).toContain('/ 24');
  });

  it('changes workloads, cycles providers and refreshes actual catalog status', async () => {
    const ui = await mount();
    await ui.input('a');
    expect(ui.frame()).toContain('18 eligible');
    expect(ui.frame()).toContain('6 cannot use tools');
    for (let i = 0; i < 4; i++) await ui.input('p');
    expect(ui.frame()).toContain('0 results');
    expect(ui.frame()).toContain('[p] offline');
    await ui.input('r');
    expect(ui.frame()).toContain('Sample provider is offline');
    await ui.input('p');
    expect(ui.frame()).toContain('/ 18');
  });

  it('adapts to terminal resize and bounds output to the viewport', async () => {
    const ui = await mount();
    for (const [columns, rows] of [[100, 32], [64, 24], [48, 19]]) {
      await ui.resize(columns, rows);
      const lines = ui.frame().trimEnd().split('\n');
      expect(lines.length).toBeLessThanOrEqual(rows);
      for (const text of lines) expect([...text].length).toBeLessThanOrEqual(columns);
    }
    await ui.resize(40, 15);
    expect(ui.frame()).toContain('Resize to at least');
  });

  it('provides actionable empty state and exits through Ink cleanup', async () => {
    const ui = await mount(100, 32, true);
    expect(ui.frame()).toContain('No free models');
    expect(ui.frame()).toContain('onerouter init');
    await ui.input('q');
    await expect(ui.app.waitUntilExit()).resolves.toBeUndefined();
  });
});
