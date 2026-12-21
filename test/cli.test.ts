import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

describe('model catalog CLI', () => {
  it('emits actual JSON without loading local credentials in demo mode', () => {
    const output = execFileSync(process.execPath, ['--import', 'tsx', 'src/cli/index.ts', 'models', '--demo', '--json'], {
      cwd: new URL('..', import.meta.url), encoding: 'utf8',
      env: { ...process.env, FREE_ROUTER_CONFIG: '/does-not-exist/ignored-in-demo.json' },
    });
    const result = JSON.parse(output);
    expect(result.demo).toBe(true);
    expect(result.providers).toHaveLength(4);
    expect(result.rankings.chat.ranked).toHaveLength(24);
    expect(result.rankings.code.ranked).toHaveLength(18);
    for (const entry of result.rankings.chat.ranked) expect(typeof entry.model.provider).toBe('string');
    expect(output).not.toContain('apiKey');
    expect(output).not.toContain('headers');
  });
});
