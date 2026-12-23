import { existsSync, readFileSync } from 'node:fs';
import type { Clip } from '../shared/protocol.ts';
import { LINES, NICKNAMES, type LineKey } from '../narration/lines.ts';
import { pick } from './random.ts';

export type Part = LineKey | { nick: number } | { fact: string; text: string };

type Manifest = Record<string, { file: string; ms: number }>;

const estimate = (text: string) => 500 + text.length * 65;

export class Narrator {
  private manifest: Manifest = {};
  private lastVariant = new Map<string, number>();

  constructor(manifestPath: string) {
    if (existsSync(manifestPath)) this.manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  }

  clips(parts: Part[]): Clip[] {
    return parts.map((part) => {
      if (typeof part === 'string') return this.line(part);
      if ('nick' in part) return this.clip(`nick-${part.nick}`, `${NICKNAMES[part.nick]}.`);
      return this.clip(`fact-${part.fact}`, part.text);
    });
  }

  private line(key: LineKey): Clip {
    const variants: readonly string[] = LINES[key];
    const last = this.lastVariant.get(key);
    const choices = variants.map((_, i) => i).filter((i) => variants.length === 1 || i !== last);
    const index = pick(choices);
    this.lastVariant.set(key, index);
    return this.clip(`${key}-${index}`, variants[index]);
  }

  private clip(id: string, text: string): Clip {
    const audio = this.manifest[id];
    return audio ? { text, ms: audio.ms, file: audio.file } : { text, ms: estimate(text) };
  }
}
