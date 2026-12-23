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

const MAIN = 3;
export const bundledLines = () => [
  ...BUNDLED.flatMap((key) => LINES[key].slice(0, MAIN)),
  ...NICKNAMES.map((n) => `${n}.`),
];

/** A few for every moment, and one of each kind goes first. Enough to start using a new voice. */
export const mainLines = () => {
  const kinds = Object.values(LINES);
  const main = kinds.flatMap((variants) => variants.slice(0, MAIN));
  return [...new Set([...bundledLines(), ...kinds.map((variants) => variants[0]), ...main])];
};

export const extraLines = () => Object.values(LINES).flatMap((variants) => variants.slice(MAIN));

export class Narrator {
  /** What he already said of each kind, the oldest first. */
  private said = new Map<LineKey, string[]>();

  constructor(readonly studio: VoiceStudio) {}

  clips(parts: Part[]): Clip[] {
    return parts.map((part) => this.clip(typeof part === 'string' ? this.variant(part) : part.text));
  }

  /** Waits until these can be spoken, but never longer than `ms`. One recorded line of a kind is enough. */
  whenReady(parts: Part[], ms: number) {
    const needed = parts.flatMap((part) => {
      const texts = this.texts([part]);
      return texts.some((text) => this.studio.clip(text)) ? [] : texts.slice(0, 1);
    });
    return this.studio.whenReady(needed, ms);
  }

  texts(parts: Part[]) {
    return parts.flatMap((part) => (typeof part === 'string' ? LINES[part] : [spoken(part.text)]));
  }

  /** Uses every line of a kind before repeating one, and then keeps the most recent ones away. */
  private variant(key: LineKey): string {
    const all: readonly string[] = LINES[key];
    const recorded = all.filter((text) => this.studio.clip(text));
    const usable = recorded.length ? recorded : all;
    const said = (this.said.get(key) ?? []).filter((text) => usable.includes(text));
    const fresh = usable.filter((text) => !said.includes(text));
    const text = pick(fresh.length ? fresh : said.slice(0, Math.ceil(said.length / 2)));
    this.said.set(key, [...said.filter((t) => t !== text), text]);
    return text;
  }

  private clip(text: string): Clip {
    const audio = this.studio.clip(spoken(text));
    return audio ? { text, ms: audio.ms, url: audio.url } : { text, ms: estimate(text) };
  }
}
