import type { Disc } from '../../games/skulls/view.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const petals = [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="50" cy="27" rx="13" ry="17" transform="rotate(${a} 50 50)"/>`).join('');
const ART: Record<Disc | 'down', string> = {
  flower: `<circle cx="50" cy="50" r="48" fill="#fff6e0"/><circle cx="50" cy="50" r="44" fill="#bfe8d8"/><g fill="#ff5f8f">${petals}</g><circle cx="50" cy="50" r="13" fill="#ffc63a"/>`,
  skull: `<circle cx="50" cy="50" r="48" fill="#e0402c"/><circle cx="50" cy="50" r="44" fill="${INK}"/><path d="M50 18c21 0 32 14 32 31 0 11-5 17-12 20v12H30V69c-7-3-12-9-12-20 0-17 11-31 32-31z" fill="#fff6e0"/><circle cx="37" cy="49" r="9" fill="${INK}"/><circle cx="63" cy="49" r="9" fill="${INK}"/><path d="M50 57l5 9H45zM43 72v9M50 72v9M57 72v9" fill="${INK}" stroke="${INK}" stroke-width="2.5"/>`,
  down: `<circle cx="50" cy="50" r="48" fill="#fff6e0"/><circle cx="50" cy="50" r="42" fill="#7a3b8f"/><circle cx="50" cy="50" r="30" fill="none" stroke="#fff6e0" stroke-width="5" stroke-dasharray="9 7"/><circle cx="50" cy="50" r="10" fill="#ffc63a"/>`,
};

export const disc = (kind: Disc | 'down', cls = '') => h('i.disc', { class: `disc ${cls}`, html: `<svg viewBox="0 0 100 100" aria-hidden="true">${ART[kind]}</svg>` });
