import { CARDS } from '../../games/cellar/deck.ts';
import { SIDE, type Machine } from '../../games/vending/machine.ts';
import { thing } from '../../games/vending/objects.ts';
import { figureArt, isFigure, itemArt } from './adventure.ts';
import { cellarArt } from './cellar.ts';
import { h, replay } from './dom.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const box = (inside: string) =>
  `<svg viewBox="-3 -3 106 106" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">${inside}</g></svg>`;
const eye = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="5" fill="${INK}" stroke="none"/>`;

const OWN: Record<string, string> = {
  donut: `<circle cx="50" cy="52" r="44" fill="#c98a4b"/><path d="M50 10c30 0 44 20 42 40-6 10-12-2-18 6s-14 2-16 12-14 8-18 0-14 2-18-8-10 0-14-12C8 26 24 10 50 10z" fill="#ff8fb8"/><circle cx="50" cy="48" r="13" fill="#3a2a4a"/>
    <path d="M26 34l8-4M44 20l6 5M70 26l-4 7M78 46l-8 2M24 50l7 4" stroke="#ffc63a" stroke-width="5"/>`,
  candles: `<path d="M10 56h80v38H10z" fill="#ff8fb8"/><path d="M10 56h80v14q-8 12-16 0-8 12-16 0-8 12-16 0-8 12-16 0-8 12-16 0z" fill="${PAPER}"/><path d="M24 56V34h8v22M46 56V30h8v26M68 56V34h8v22" fill="#5cb8ff"/>
    <path d="M28 30q-8-8 0-18 8 10 0 18zM50 26q-8-8 0-18 8 10 0 18zM72 30q-8-8 0-18 8 10 0 18z" fill="#ffc63a"/>`,
  pot: `<path d="M12 44h76q8 46-22 50H34Q4 90 12 44z" fill="#3a3550"/><path d="M26 92l-6 8M74 92l6 8M8 44H2M92 44h6"/><ellipse cx="50" cy="42" rx="42" ry="12" fill="#7ddc6f"/><circle cx="38" cy="26" r="7" fill="#7ddc6f"/><circle cx="60" cy="14" r="9" fill="#7ddc6f"/><circle cx="66" cy="36" r="6" fill="#c6f04a"/>`,
  rabbit: `<path d="M34 46Q20 4 34 4t12 38M66 46Q80 4 66 4T54 42" fill="#fff"/><path d="M16 98q0-34 34-34t34 34z" fill="#fff"/><circle cx="50" cy="54" r="26" fill="#fff"/>${eye(41, 50)}${eye(59, 50)}<path d="M46 60h8l-4 5zM44 72h12v9H44zM50 72v9" fill="#ff8fb8"/><path d="M20 60l14 2M80 60l-14 2"/>`,
};

const cellar = (kind: 'monster' | 'weapon' | 'potion', value: number) => () => cellarArt(CARDS.findIndex((c) => c.kind === kind && c.value === value));
const OTHERS: Record<string, () => string> = {
  sandwich: cellar('potion', 6), soup: cellar('potion', 10), chocolate: cellar('potion', 8), cheese: cellar('monster', 12), dust: cellar('monster', 2), mop: cellar('monster', 7),
  pan: cellar('weapon', 6), newspaper: cellar('weapon', 3), vacuum: cellar('weapon', 10), whistle: () => itemArt('whistle'), spoon: () => itemArt('spoon'),
  sock: cellar('monster', 5), cauldron: () => box(OWN.pot),
};

export const thingArt = (id: string): string => (OTHERS[id] ?? (() => (OWN[id] ? box(OWN[id]) : figureArt(id))))();
/** For the test, since a missing drawing would only be seen in the game. */
export const hasArt = (id: string) => !!(OTHERS[id] || OWN[id] || isFigure(id));

interface Extra {
  coins?: number[];
  gone?: number[];
  /** Not there yet: what a player is thinking about. */
  ghost?: { place: number; id: string };
  picked?: number;
}

/** The places of a machine, which fill their box. With `onTap`, each is a button. */
export function shelves(onTap?: (place: number) => void) {
  const cells = Array.from({ length: SIDE * SIDE }, (_, i) => h(onTap ? 'button.vending-cell' : 'i.vending-cell', {
    style: `left:${(100 / SIDE) * (i % SIDE)}%;top:${(100 / SIDE) * Math.floor(i / SIDE)}%`, onclick: onTap && (() => onTap(i)),
  }));
  const shown: string[] = [];
  return {
    cells,
    set(machine: Machine, { coins, gone, ghost, picked }: Extra = {}) {
      machine.forEach((item, i) => {
        const el = cells[i];
        const id = ghost?.place === i ? ghost.id : item?.id;
        const worth = ghost?.place === i ? thing(ghost.id).worth : item?.worth;
        const key = `${id} ${worth} ${coins?.[i]}`;
        el.classList.toggle('vending-ghost', ghost?.place === i);
        el.classList.toggle('vending-gone', !!gone?.includes(i));
        el.classList.toggle('vending-picked', picked === i);
        if (shown[i] === key) return;
        const before = shown[i]?.split(' ')[0];
        shown[i] = key;
        el.innerHTML = id ? `${thingArt(id)}<b>${worth}</b>${coins && item ? `<em style="animation-delay:${i * 70}ms">+${coins[i]}</em>` : ''}` : '';
        if (onTap) el.setAttribute('aria-label', id ? thing(id).name : `Empty place ${i + 1}`);
        if (before && before !== String(id) && id) replay(el, 'vending-new');
      });
    },
  };
}
