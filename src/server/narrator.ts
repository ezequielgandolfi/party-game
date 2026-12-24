import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { BUNDLED, LINES, NICKNAMES, type LineKey } from '../narration/lines.ts';
import type { Clip, GameId } from '../shared/protocol.ts';
import type { Player } from './game.ts';
import { pick } from './random.ts';
import { textKey } from './voice/files.ts';
import type { VoiceStudio } from './voice/studio.ts';

export type Part = LineKey | { text: string };

/** Every recording ends with 250 ms of silence. A name that ends the sentence starts during it, without a pause. */
const JOIN_MS = 250;
const isOpen = (text: string) => !/[.!?]["')]*$/.test(text);

const estimate = (text: string) => 500 + text.length * 65;

/** Lines that start with this say the names that follow them first: "Ana. Of course it was." */
const NAME_FIRST = '{name} ';
const shown = (text: string) => text.replace(NAME_FIRST, '');

/** What Norbert reads out loud for a text on the screen. */
export const spoken = (text: string) => shown(text).replace('____', '... blank ...');

export const nickname = (player: Player) => ({ text: `${NICKNAMES[player.nick]}.` });

/** Names in capital letters would be spelled out, letter by letter. */
export const nameOf = ({ name }: Player) => {
  const plain = name.replace(/ \(bot\)$/, '');
  return { text: `${/^[A-Z]{3,}$/.test(plain) ? plain[0] + plain.slice(1).toLowerCase() : plain}.` };
};

/** Enough recorded lines of a kind to use only those. */
const MAIN = 3;

/** The first lines of every kind, then all the second ones, and so on. So no kind ever waits with only one line. */
const inTurns = (kinds: LineKey[], from = 0, to = Infinity) => {
  const longest = Math.max(0, ...kinds.map((key) => LINES[key].length));
  const turns = Array.from({ length: Math.min(to, longest) }, (_, i) => i).slice(from);
  return turns.flatMap((i) => kinds.map((key) => LINES[key][i])).filter((text) => text !== undefined).map(spoken);
};
const KINDS = Object.keys(LINES) as LineKey[];

export const bundledLines = () => [...inTurns(BUNDLED, 0, MAIN), ...NICKNAMES.map((n) => `${n}.`)];

/** A few for every moment, enough to start using a new voice. */
export const mainLines = () => [...new Set([...bundledLines(), ...inTurns(KINDS, 0, MAIN)])];

export const extraLines = () => inTurns(KINDS, MAIN);

/** Everything Norbert may say during a game, besides its content. Its kinds start with the id of the game. */
export const linesOf = (id: GameId) =>
  inTurns(KINDS.filter((key) => key === 'hurry' || key === 'waitingFor' || new RegExp(`^${id}[A-Z]`).test(key)));

export class Narrator {
  /** Text keys of what he already said of each kind, the oldest first. */
  private said: Partial<Record<LineKey, string[]>> = {};
  private saving?: NodeJS.Timeout;

  /** With `memory`, a file, he also remembers after a restart. */
  constructor(readonly studio: VoiceStudio, private memory?: string) {
    try {
      if (memory) this.said = JSON.parse(readFileSync(memory, 'utf8'));
    } catch {
      // First run, or the file was deleted.
    }
  }

  clips(parts: Part[]): Clip[] {
    const texts: string[] = [];
    let names = 0;
    for (const part of [...parts].reverse()) {
      const text = typeof part === 'string' ? this.variant(part) : part.text;
      if (text.startsWith(NAME_FIRST)) texts.splice(names, 0, text);
      else texts.unshift(text);
      names = typeof part === 'string' ? 0 : names + 1;
    }
    return texts.map((text, i) => {
      const clip = this.clip(text);
      return clip.url && isOpen(text) && i < texts.length - 1 ? { ...clip, ms: clip.ms - JOIN_MS } : clip;
    });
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
    return parts.flatMap((part) => (typeof part === 'string' ? (LINES[part] as readonly string[]).map(spoken) : [spoken(part.text)]));
  }

  /**
   * Uses every line of a kind before repeating one, and then keeps the most recent ones away. Recorded lines go first,
   * but with only one or two of them, a subtitle is better than hearing the same again.
   */
  private variant(key: LineKey): string {
    const all: readonly string[] = LINES[key];
    const recorded = all.filter((text) => this.studio.clip(spoken(text)));
    const usable = recorded.length >= MAIN ? recorded : all;
    const said = this.said[key] ?? [];
    const age = (text: string) => said.indexOf(textKey(text));
    const isNew = (text: string) => age(text) < 0;
    const fresh = [recorded.filter(isNew), usable.filter(isNew)].find((texts) => texts.length);
    const oldest = [...usable].sort((a, b) => age(a) - age(b)).slice(0, Math.ceil(usable.length / 2));
    const text = pick(fresh ?? oldest);
    const known = all.map(textKey);
    this.said[key] = [...said.filter((k) => k !== textKey(text) && known.includes(k)), textKey(text)];
    this.remember();
    return text;
  }

  /** Waits a moment, because several lines often come together. */
  private remember() {
    const { memory } = this;
    if (!memory || this.saving) return;
    this.saving = setTimeout(() => {
      this.saving = undefined;
      try {
        mkdirSync(dirname(memory), { recursive: true });
        writeFileSync(memory, JSON.stringify(this.said));
      } catch (err) {
        console.warn('Could not save what Norbert said:', err);
      }
    }, 5000);
    this.saving.unref();
  }

  private clip(text: string): Clip {
    const audio = this.studio.clip(spoken(text));
    return audio ? { text: shown(text), ms: audio.ms, url: audio.url } : { text: shown(text), ms: estimate(shown(text)) };
  }
}
