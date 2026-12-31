import { CELLS, SIZE, STAINS, valueOf, WILD, type FridgeView, type Stain, type TrickId } from '../../games/words/view.ts';
import { catArt } from './crumbs.ts';
import { h, replace } from './dom.ts';
import './words.css';

const COLORS = ['#f2553d', '#ffc63a', '#3fc7a0', '#5cb8ff', '#ff8fb8', '#b9a2ff', '#a5d63f'];

const BLOB = 'M50 8C66 4 74 16 84 24 98 34 92 48 94 60 96 78 80 82 70 90 58 98 46 90 34 92 16 94 14 78 8 66 0 52 10 42 14 30 20 12 34 14 50 8Z';
const splash = (color: string, extra = '') => `<path d="${BLOB}" fill="${color}"/>${extra}`;
const STAIN_ART: Record<Stain, string> = {
  jam: splash('#8e3b8a', '<path d="M22 34q8-12 22-13" fill="none" stroke="#c98ac5" stroke-width="7" stroke-linecap="round"/>'),
  honey: `<path d="M50 4L90 27V73L50 96 10 73V27Z" fill="#f0a92b" stroke="#d98a12" stroke-width="6" stroke-linejoin="round"/>`,
  coffee: '<circle cx="50" cy="50" r="39" fill="#e4cdb0" stroke="#7a4a2a" stroke-width="11"/><circle cx="90" cy="84" r="7" fill="#7a4a2a"/>',
  ketchup: splash('#d92b1f', '<circle cx="92" cy="14" r="7" fill="#d92b1f"/><circle cx="6" cy="90" r="6" fill="#d92b1f"/>'),
};
const STAIN_OF = Object.fromEntries((Object.keys(STAINS) as Stain[]).map((id) => [id[0], id]));

const bonus = (id: Stain) => (STAINS[id].plus ? `+${STAINS[id].plus}` : `x${STAINS[id].times}`);
/** Its size depends on the font size around it. */
export const stain = (id: Stain) =>
  h(`i.words-stain.words-${id}`, {}, h('i', { html: `<svg viewBox="0 0 100 100" aria-hidden="true">${STAIN_ART[id]}</svg>` }), h('b', {}, bonus(id)));

/** A magnet, 1em wide and high. */
export function magnet(letter: string, { wild = letter === WILD, trick }: { wild?: boolean; trick?: TrickId } = {}) {
  const color = wild ? '' : `background:${COLORS[(letter.charCodeAt(0) * 5) % COLORS.length]}`;
  return h(`i.words-magnet${wild ? '.words-wild' : ''}`, { style: color }, h('b', {}, letter.toUpperCase()), !wild && h('small', {}, String(valueOf(letter, trick))));
}

interface Laid {
  cell: number;
  letter: string;
  wild: boolean;
}

/** The door with all its places. The font size of its parent is the size of one place. */
export function fridgeDoor() {
  const cells = Array.from({ length: CELLS }, () => h('i.words-cell'));
  const cat = h('i.words-cat', { html: catArt(0) });
  const el = h('div.words-door', { style: `grid-template-columns:repeat(${SIZE},1em)` }, ...cells, cat);
  const shown: string[] = [];
  return {
    el,
    cells,
    set(fridge: FridgeView, { laid = [], fresh = [], trick }: { laid?: Laid[]; fresh?: number[]; trick?: TrickId } = {}) {
      const drafts = new Map(laid.map((p) => [p.cell, p]));
      cells.forEach((cell, i) => {
        const own = drafts.get(i);
        const there = fridge.letters[i];
        const key = `${own ? own.letter + own.wild : ''}${there}${fridge.stains[i]}${trick === 'opposite'}`;
        if (key !== shown[i]) {
          shown[i] = key;
          const spot = STAIN_OF[fridge.stains[i]];
          const letter = there.toLowerCase();
          replace(cell, own ? magnet(own.letter, { wild: own.wild, trick }) : there !== '.' ? magnet(letter, { wild: letter !== there, trick }) : spot && stain(spot));
        }
        cell.classList.toggle('words-draft', !!own);
        cell.classList.toggle('words-fresh', fresh.includes(i));
      });
      const [corner] = fridge.cat;
      cat.classList.toggle('words-sits', corner !== undefined);
      if (corner !== undefined) cat.style.cssText = `left:${corner % SIZE}em;top:${Math.floor(corner / SIZE)}em`;
    },
  };
}
