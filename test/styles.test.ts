import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const SHARED = ['shared', 'tv', 'phone', 'cards', 'hand', 'plan', 'tumble', 'ballot', 'rules', 'carousel', 'accuse', 'map', 'cash', 'secret', 'stick'];
/** Drawings that other games may show as well. */
const ART = ['gift', 'friend', 'disc', 'die', 'figure', 'portrait', 'pax', 'snail'];

test('the styles of a game do not change other games', () => {
  const leaks: string[] = [];
  for (const folder of ['tv', 'phone', 'lib']) {
    for (const file of readdirSync(`src/client/${folder}`).filter((f) => f.endsWith('.css') && !SHARED.includes(f.replace('.css', '')))) {
      const css = readFileSync(`src/client/${folder}/${file}`, 'utf8').replace(/\/\*[^]*?\*\//g, '');
      for (const [, selectors] of css.matchAll(/([^{}]+)\{/g)) {
        if (/^\s*(@|from|to|[\d.]+%)/.test(selectors)) continue;
        for (const selector of selectors.split(',').map((s) => s.trim())) {
          const names = [...selector.matchAll(/\.([a-z][\w-]*)/gi)].map((m) => m[1]);
          const own = /\[data-(game|scene)/.test(selector) || names.some((n) => n.includes('-') || ART.includes(n));
          if (names.length && !own) leaks.push(`${folder}/${file}: ${selector}`);
        }
      }
    }
  }
  assert.deepEqual(leaks, [], 'start these with a class such as .<id>-name, or with [data-game=<id>]');
});
