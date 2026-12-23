import { BUNDLED, LINES, NICKNAMES, type LineKey } from '../narration/lines.ts';
import type { Clip } from '../shared/protocol.ts';
import type { Player } from './game.ts';
import { pick } from './random.ts';
import type { VoiceStudio } from './voice/studio.ts';

export type Part = LineKey | { text: string };

const estimate = (text: string) => 500 + text.length * 65;

/** What Norbert reads out loud for a text on the screen. */
export const spoken = (text: string) => text.replace('____', '... blank ...');

export const nickname = (player: Player) => ({ text: `${NICKNAMES[player.nick]}.` });

/** Names in capital letters would be spelled out, letter by letter. */
export const nameOf = ({ name }: Player) => {
  const plain = name.replace(/ \(bot\)$/, '');
  return { text: `${/^[A-Z]{3,}$/.test(plain) ? plain[0] + plain.slice(1).toLowerCase() : plain}.` };
};

export const bundledLines = () => [...BUNDLED.flatMap((key) => LINES[key]), ...NICKNAMES.map((n) => `${n}.`)];

/** Every general line. One of each kind goes first, so Norbert soon has something to say at every moment. */
export const generalLines = () => {
  const kinds = Object.values(LINES);
  return [...new Set([...bundledLines(), ...kinds.map((variants) => variants[0]), ...kinds.flat()])];
};

export class Narrator {
  private lastVariant = new Map<string, number>();

  constructor(readonly studio: VoiceStudio) {}

  clips(parts: Part[]): Clip[] {
    return parts.map((part) => this.clip(typeof part === 'string' ? this.variant(part) : part.text));
  }

  /** Waits until these can be spoken, but never longer than `ms`. */
  whenReady(parts: Part[], ms: number) {
    return this.studio.whenReady(this.texts(parts), ms);
  }

  texts(parts: Part[]) {
    return parts.flatMap((part) => (typeof part === 'string' ? LINES[part] : [spoken(part.text)]));
  }

  private variant(key: LineKey): string {
    const variants: readonly string[] = LINES[key];
    const recorded = variants.map((_, i) => i).filter((i) => this.studio.clip(variants[i]));
    const usable = recorded.length ? recorded : variants.map((_, i) => i);
    const last = this.lastVariant.get(key);
    const index = pick(usable.length > 1 ? usable.filter((i) => i !== last) : usable);
    this.lastVariant.set(key, index);
    return variants[index];
  }

  private clip(text: string): Clip {
    const audio = this.studio.clip(spoken(text));
    return audio ? { text, ms: audio.ms, url: audio.url } : { text, ms: estimate(text) };
  }
}
