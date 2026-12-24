import type { Effect, Ingredient } from '../../games/potions/brew.ts';
import type { Look } from '../../games/desk/guests.ts';
import { guestArt } from './desk.ts';
import { h } from './dom.ts';
import { thingArt } from './vending.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const svg = (inside: string, box = '-3 -3 106 106') =>
  `<svg viewBox="${box}" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none">${inside}</g></svg>`;

const OWN: Partial<Record<Ingredient, string>> = {
  mushroom: `<path d="M36 52h28l6 44H30z" fill="${PAPER}"/><path d="M4 56Q8 6 50 6t46 50q-46 14-92 0z" fill="#e2452f"/><g stroke="none" fill="${PAPER}"><circle cx="34" cy="32" r="8"/><circle cx="62" cy="24" r="7"/><circle cx="74" cy="44" r="7"/><circle cx="48" cy="48" r="5"/></g>`,
  eyeball: `<circle cx="50" cy="50" r="44" fill="#fff"/><path d="M12 30l16 8M8 56l18-2M88 66l-16-6M70 90l-8-14" stroke="#e2553d" stroke-width="4"/><circle cx="54" cy="50" r="22" fill="#2fae86"/><circle cx="56" cy="50" r="10" fill="${INK}"/><circle cx="62" cy="42" r="5" fill="#fff" stroke="none"/>`,
  feather: `<path d="M10 94Q30 40 88 6q12 50-54 74l-10-2z" fill="#4f9be8"/><path d="M10 94Q40 56 74 26M38 74l-6-24M54 66V34"/>`,
  flower: `<path d="M50 60v36M50 84q-22 2-26-14 20 0 26 14z" fill="#5fb053"/><path d="M50 40Q30-4 14 22q-14 22 36 18-40 14-20 32 18 8 20-32 2 40 20 32 20-18-20-32 50 4 36-18Q70-4 50 40z" fill="#b79cf2"/><circle cx="50" cy="40" r="9" fill="#ffc63a"/>`,
  slime: `<path d="M6 92q-6-30 16-34 2-46 30-44t28 44q22 6 14 34z" fill="#8fdc4f"/><circle cx="40" cy="48" r="7" fill="${INK}" stroke="none"/><circle cx="62" cy="48" r="7" fill="${INK}" stroke="none"/><path d="M42 68q10 8 20 0M18 80v0M78 78v0"/>`,
  bone: `<path d="M24 62L62 24q-4-18 10-18 10 0 10 12 14 0 12 12-2 12-18 8L38 76q4 18-10 18-10 0-10-12-14 0-12-12 2-12 18-8z" fill="${PAPER}"/>`,
  leaf: `<path d="M12 92Q0 20 90 8q6 82-68 74z" fill="#5fb053"/><path d="M12 92Q36 54 70 28M34 64l-4-22M36 62l26 2M52 46l-2-18M54 46l22 0"/>`,
};
export const ingredientArt = (id: Ingredient) => (OWN[id] ? svg(OWN[id]) : thingArt(id));

const stick = (x: number, y: number) => `<circle cx="${x}" cy="${y - 16}" r="13" fill="${PAPER}"/><path d="M${x - 12} ${y + 26}q0-26 12-26t12 26z" fill="${PAPER}"/>`;
const ICONS: Record<Effect, string> = {
  float: `${stick(50, 38)}<path d="M20 84l12-12 12 12M56 84l12-12 12 12M38 98l12-12 12 12" stroke="#4f9be8" stroke-width="7"/>`,
  giant: `<circle cx="56" cy="24" r="21" fill="${PAPER}"/><path d="M22 96q0-50 34-50t34 50z" fill="${PAPER}"/><path d="M10 88V52M2 62l8-10 8 10" stroke="#e2553d" stroke-width="7"/>`,
  tiny: `${stick(50, 68)}<path d="M50 4v24M40 20l10 10 10-10M8 60h16M16 52l10 8-10 8M92 60H76M84 52l-10 8 10 8" stroke="#e2553d" stroke-width="7"/>`,
  upside: `<path d="M4 6h92" stroke-width="9"/><g transform="rotate(180 50 50)">${stick(50, 50)}</g><path d="M42 22V8M58 22V8"/><path d="M20 92l10-12 10 12M60 92l10-12 10 12" stroke="#4f9be8"/>`,
  clear: `<g stroke-dasharray="9 10"><circle cx="50" cy="28" r="20" fill="rgba(255,255,255,.35)"/><path d="M18 94q0-42 32-42t32 42z" fill="rgba(255,255,255,.35)"/></g>`,
  spin: `<path d="M84 50a34 34 0 1 1-12-26" stroke="#8a5ad0" stroke-width="11"/><path d="M58 26l30 6V4z" fill="#8a5ad0"/><path d="M66 50a16 16 0 1 1-8-13" stroke="#8a5ad0" stroke-width="7"/>`,
  glow: `<path d="M50 4v14M50 82v14M4 50h14M82 50h14M18 18l10 10M72 72l10 10M82 18L72 28M28 72L18 82" stroke="#f0a020" stroke-width="8"/><circle cx="50" cy="50" r="22" fill="#ffc63a"/>`,
  rainbow: `<path d="M8 82a42 42 0 0 1 84 0" stroke="#e2553d" stroke-width="13"/><path d="M21 82a29 29 0 0 1 58 0" stroke="#ffc63a" stroke-width="13"/><path d="M34 82a16 16 0 0 1 32 0" stroke="#4f9be8" stroke-width="13"/>`,
  shiver: `<path d="M50 4v92M10 27l80 46M90 27L10 73M50 22L38 12M50 22l12-10M50 78l-12 10M50 78l12 10M27 37l-15 4M27 37l-3-15M73 63l15-4M73 63l3 15M73 37l15 4M73 37l3-15M27 63l-15-4M27 63l-3 15" stroke="#4f9be8" stroke-width="6"/>`,
  long: `<circle cx="50" cy="18" r="14" fill="${PAPER}"/><path d="M41 32h18v36H41z" fill="${PAPER}"/><path d="M26 96q0-28 24-28t24 28z" fill="${PAPER}"/><path d="M84 12v50M76 20l8-10 8 10M76 54l8 10 8-10" stroke="#e2553d"/>`,
  hair: `<circle cx="50" cy="56" r="28" fill="${PAPER}"/><path d="M50 12C6 4-4 60 10 96q14 0 14-16 -6-30 26-38 32 8 26 38 0 16 14 16C104 60 94 4 50 12z" fill="#c9662a"/><path d="M42 62v0M58 62v0" stroke-width="8"/>`,
  antlers: `<path d="M40 70Q12 64 12 12M14 38H0M20 54L6 62M26 40V14M60 70Q88 64 88 12M86 38h14M80 54l14 8M74 40V14" stroke="#8a5a34" stroke-width="9"/><path d="M34 66h32v14q-16 20-32 0z" fill="#c98a4b"/>`,
  bubbles: `<circle cx="34" cy="62" r="28" fill="#bfe6ff"/><circle cx="74" cy="34" r="20" fill="#bfe6ff"/><circle cx="76" cy="82" r="13" fill="#bfe6ff"/><path d="M20 54q4-10 14-10M64 28q4-6 10-6" stroke="#fff"/>`,
  flowers: [[28, 34, '#ff9cc4'], [70, 28, '#ffc63a'], [52, 68, '#e2553d']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><circle cx="0" cy="-13" r="10" fill="${c}"/><circle cx="12" cy="-3" r="10" fill="${c}"/><circle cx="7" cy="11" r="10" fill="${c}"/><circle cx="-7" cy="11" r="10" fill="${c}"/><circle cx="-12" cy="-3" r="10" fill="${c}"/><circle r="7" fill="${PAPER}"/></g>`).join(''),
  fire: `<path d="M50 4q34 28 34 58 0 34-34 34T16 62q0-16 12-28 2 12 10 14Q36 22 50 4z" fill="#f2553d"/><path d="M50 50q16 14 16 28 0 16-16 16T34 78q0-14 16-28z" fill="#ffc63a"/>`,
};
export const effectArt = (id: Effect) => svg(ICONS[id]);

/** Drawn over the customer, in the same box. */
const OVER: Partial<Record<Effect, string>> = {
  hair: '<path d="M100 26C40 10 22 60 30 170q-6 30-14 40 24 4 34-14 8 12 6 20 18-18 8-60-14-50-6-78 42 18 84 0 8 28-6 78-10 42 8 60-2-8 6-20 10 18 34 14-8-10-14-40C178 60 160 10 100 26z" fill="#c9662a"/><path d="M60 40Q44 70 44 150M140 40q16 30 16 110M84 34v30M116 34v30"/>',
  antlers: '<path d="M74 46Q34 40 28-8M30 18L8 12M40 36L18 40M126 46Q166 40 172-8M170 18l22-6M160 36l22 4" stroke-width="19"/><path d="M74 46Q34 40 28-8M30 18L8 12M40 36L18 40M126 46Q166 40 172-8M170 18l22-6M160 36l22 4" stroke="#a9713f" stroke-width="10"/>',
  bubbles: [[30, 200, 22], [170, 180, 26], [20, 120, 15], [182, 96, 18], [50, 30, 19], [150, 20, 14], [100, 214, 28], [66, 160, 11], [140, 140, 13]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgba(191,230,255,.72)"/><path d="M${x - r * 0.5} ${y - r * 0.2}q2-${r * 0.4} ${r * 0.5}-${r * 0.4}" stroke="#fff"/>`).join(''),
  flowers: [[48, 40, '#ff9cc4'], [80, 22, '#ffc63a'], [116, 20, '#e2553d'], [150, 38, '#b79cf2']].map(([x, y, c]) => `<g transform="translate(${x} ${y}) scale(1.15)"><circle cx="0" cy="-13" r="10" fill="${c}"/><circle cx="12" cy="-3" r="10" fill="${c}"/><circle cx="7" cy="11" r="10" fill="${c}"/><circle cx="-7" cy="11" r="10" fill="${c}"/><circle cx="-12" cy="-3" r="10" fill="${c}"/><circle r="7" fill="${PAPER}"/></g>`).join(''),
  fire: '<path d="M112 140q40-24 84-14-20 8-14 18 12-2 20 6-20 4-18 14-40 14-72-10z" fill="#f2553d"/><path d="M114 142q30-10 52-2-12 14-50 10z" fill="#ffc63a"/>',
};

/** A customer after some potions. Each effect gets its own layer, so that they work together. */
export function customer(look: Look, effects: Effect[]) {
  const over = effects.map((e) => OVER[e] ?? '').join('');
  let el = h('div.potions-figure', { html: guestArt(look) + (over ? svg(over, '-4 -14 208 278') : '') });
  for (const e of effects) if (!OVER[e]) el = h(`div.potions-fx.potions-${e}`, {}, el);
  return el;
}

export const FLASK = `<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M22 6h16v24q18 10 18 26 0 20-26 20T4 56q0-16 18-26z" fill="#dff2ff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M8 52h44q4 22-22 22T8 52z" fill="#b86bf0"/><path d="M18 6h24" stroke="${INK}" stroke-width="8" stroke-linecap="round"/></svg>`;
