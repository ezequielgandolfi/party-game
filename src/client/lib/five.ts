import { avatarSvg } from './avatar.ts';

const svg = (box: string, art: string) => `<svg viewBox="0 0 ${box}" aria-hidden="true">${art}</svg>`;
const INK = '#1d1a2f';
const eye = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y + 1}" r="${r * 0.5}" fill="${INK}"/>`;
const chick = (face: string) => `<path d="M50 14c26 0 36 22 36 42S70 90 50 90 14 76 14 56s10-42 36-42z" fill="#ffc63a"/><path d="M50 14c-2-8 4-12 8-12-2 4 0 8-2 12z" fill="#e39a12"/><path d="M43 54h14l-7 10z" fill="#f2553d"/>${face}`;

export const ART: Record<string, string> = {
  balloon: svg('100 120', '<path d="M50 6c26 0 38 20 38 40S66 90 50 92C34 90 12 66 12 46S24 6 50 6z" fill="#f2553d"/><path d="M43 91h14l5 9H38z" fill="#b83420"/><path d="M50 100q-10 8 0 18" fill="none" stroke="#fff6e0" stroke-width="3"/><path d="M28 40q2-16 16-20" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>'),
  fly: svg('100 100', `<ellipse cx="28" cy="38" rx="25" ry="15" fill="#d5e6f5" transform="rotate(28 28 38)"/><ellipse cx="72" cy="38" rx="25" ry="15" fill="#d5e6f5" transform="rotate(-28 72 38)"/><ellipse cx="50" cy="60" rx="21" ry="28" fill="#4a4660"/><circle cx="38" cy="34" r="13" fill="#d13b2a"/><circle cx="62" cy="34" r="13" fill="#d13b2a"/><path d="M42 74h16" stroke="#8d88a8" stroke-width="5"/>`),
  bee: svg('100 100', `<ellipse cx="26" cy="38" rx="22" ry="16" fill="#e8f3ff" transform="rotate(28 26 38)"/><ellipse cx="74" cy="38" rx="22" ry="16" fill="#e8f3ff" transform="rotate(-28 74 38)"/><ellipse cx="50" cy="58" rx="28" ry="33" fill="#ffc63a"/><path d="M23 56h54M26 72h48" stroke="${INK}" stroke-width="10"/>${eye(40, 38, 8)}${eye(60, 38, 8)}`),
  asleep: svg('100 100', `${chick(`<path d="M28 44q7 7 14 0M58 44q7 7 14 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`)}<text x="78" y="24" font-family="Chango" font-size="24" fill="#5cb8ff">z</text>`),
  awake: svg('100 100', chick(eye(36, 42, 10) + eye(64, 42, 10))),
  sheep: svg('120 90', `<path d="M40 66v20M78 66v20" stroke="${INK}" stroke-width="7"/><path d="M20 46c-12-20 12-34 26-26 10-16 36-14 40 2 20-4 28 22 12 32 2 16-22 20-32 12-12 10-34 4-34-8-10 0-14-6-12-12z" fill="#fff6e0"/><ellipse cx="24" cy="44" rx="14" ry="17" fill="${INK}"/>${eye(18, 40, 5)}${eye(29, 40, 5)}`),
  cake: svg('100 100', '<path d="M12 48h76v38q-38 12-76 0z" fill="#ff8fb8"/><path d="M12 48q0-16 38-16t38 16q-8 16-15 4-8 18-16 2-8 14-16 0-8 16-15 0-8 8-14-6z" fill="#fff6e0"/><circle cx="50" cy="26" r="11" fill="#f2553d"/><path d="M50 16q2-10 12-12" fill="none" stroke="#1d1a2f" stroke-width="3"/>'),
  plate: svg('140 40', '<path d="M4 6h132q-16 30-66 30T4 6z" fill="#fff6e0"/><path d="M4 6h132" stroke="#d8c9a4" stroke-width="7" stroke-linecap="round"/>'),
  rock: svg('100 90', '<path d="M12 84L4 50 28 14l36-8 30 32-4 46z" fill="#7d8799"/><path d="M28 14l10 26-34 10M64 6l-26 34 34 14 22-16" fill="none" stroke="#5c6576" stroke-width="5"/>'),
  car: svg('70 110', `<rect x="4" y="18" width="12" height="24" rx="4" fill="${INK}"/><rect x="54" y="18" width="12" height="24" rx="4" fill="${INK}"/><rect x="4" y="70" width="12" height="24" rx="4" fill="${INK}"/><rect x="54" y="70" width="12" height="24" rx="4" fill="${INK}"/><path d="M12 24q0-20 23-20t23 20v66q0 16-23 16T12 90z" fill="#f2553d"/><path d="M18 40q17-10 34 0l-4 16H22zM22 80h26l4 12q-17 6-34 0z" fill="#bfe3ff"/>`),
  target: svg('100 100', '<circle cx="50" cy="50" r="48" fill="#f2553d"/><circle cx="50" cy="50" r="33" fill="#fff6e0"/><circle cx="50" cy="50" r="18" fill="#f2553d"/>'),
  heart: svg('60 54', '<path d="M30 52C-14 24 6-6 24 4q4 3 6 8 2-5 6-8c18-10 38 20-6 48z" fill="currentColor"/>'),
};

const INKS: Record<string, string> = { red: '#e23b26', blue: '#2f7fe0', green: '#23a067', yellow: '#f5b301', pink: '#f56fa1' };

/** Draws an item of a `pick` challenge. See `Challenge.items`. */
export function drawItem(item: string): { html?: string; text?: string; style?: string; bare: boolean } {
  const [kind, value, label] = item.split(':');
  if (kind === 'face' && value) return { html: `<div class="avatar" data-mood="idle">${avatarSvg(Number(value))}</div>`, bare: false };
  if (kind === 'sad' && value) return { html: `<div class="avatar" data-mood="sad">${avatarSvg(Number(value))}</div>`, bare: false };
  if (kind === 'art') return { html: ART[value], bare: true };
  if (kind === 'ink') return { style: `background:${INKS[value]}`, bare: false };
  if (kind === 'word') return { text: label, style: `color:${INKS[value]}`, bare: false };
  return { text: item, bare: false };
}
