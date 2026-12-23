import type { Bet } from '../../games/percent/view.ts';

export const BET_NAMES: Record<Bet, string> = {
  'much-higher': 'Much higher', higher: 'Higher', exact: 'Exactly right', lower: 'Lower', 'much-lower': 'Much lower',
};

const ARROW = 'M20 4l16 18H26v14H14V22H4z';
const DOUBLE = 'M20 2l15 16H5zM20 18l15 16H5z';

/** An arrow up or down, or a target. */
export function betIcon(bet: Bet) {
  if (bet === 'exact') {
    return '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="6"/><circle cx="20" cy="20" r="6" fill="currentColor"/></svg>';
  }
  const turn = bet.endsWith('lower') ? ' transform="rotate(180 20 20)"' : '';
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${bet.startsWith('much') ? DOUBLE : ARROW}"${turn} fill="currentColor"/></svg>`;
}
