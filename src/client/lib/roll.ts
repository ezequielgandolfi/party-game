import { HEIGHTS } from '../../games/roll/ladders.ts';

const INK = '#1d1a2f';
export const WALL = { width: 1010, height: 830 };
const GAP = 91;
const BASE = 752;
const RUNG = 78;

/** Where the feet of somebody are, `height` steps up a ladder. */
export const rungAt = (ladder: number, height: number) => ({ x: 50 + ladder * GAP, y: BASE - height * RUNG + 12 });

/** Eleven ladders on the wall of the hotel. The closed ones are full of light. */
export function wallArt(closed: boolean[]) {
  const ladders = HEIGHTS.map((height, l) => {
    const { x, y } = rungAt(l, height);
    const top = y - 60;
    const rungs = Array.from({ length: height }, (_, i) => `M${x - 24} ${rungAt(l, i + 1).y}h48`).join('');
    const rails = `M${x - 26} ${BASE + 12}V${top + 26}M${x + 26} ${BASE + 12}V${top + 26}`;
    return `<rect x="${x - 32}" y="${top - 14}" width="64" height="74" rx="8" fill="${closed[l] ? '#ffc63a' : '#23265e'}" stroke="${INK}" stroke-width="5"/><path d="M${x} ${top - 14}v74M${x - 32} ${top + 23}h64" stroke="${INK}" stroke-width="3"/>
      <g opacity="${closed[l] ? 0.35 : 1}"><path d="${rails}${rungs}" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="${rails}${rungs}" stroke="#d9a441" stroke-width="8" stroke-linecap="round"/></g>
      <rect x="${x - 36}" y="${BASE + 18}" width="72" height="52" rx="10" fill="#fff6e0" stroke="${INK}" stroke-width="5"/><text x="${x}" y="${BASE + 57}" text-anchor="middle" font-family="Chango" font-size="36" fill="${INK}">${l + 2}</text>`;
  }).join('');
  return `<svg width="${WALL.width}" height="${WALL.height}" viewBox="0 0 ${WALL.width} ${WALL.height}" aria-hidden="true"><path d="M0 830V470L330 60 505 0l175 60 330 410v360z" fill="#000" opacity=".22"/>${ladders}</svg>`;
}

/** The ladders of one player, small enough for a phone. `now` has the climbers of this turn. */
export function ladderBars(safe: number[], now: Map<number, number>, owners: (string | null)[], me: string, marked: number[] = []) {
  const bars = HEIGHTS.map((height, l) => {
    const x = l * 30 + 3;
    const mine = owners[l] === me;
    const cells = Array.from({ length: height }, (_, i) => {
      const reached = now.get(l) ?? 0;
      const fill = mine ? '#ffc63a' : owners[l] ? '#00000030' : i < safe[l] ? '#3fc7a0' : i < reached ? '#ffc63a' : '#ffffff38';
      return `<rect x="${x}" y="${130 - i * 14}" width="24" height="11" rx="3" fill="${fill}"/>`;
    }).join('');
    return `${cells}<text x="${x + 12}" y="162" text-anchor="middle" font-family="Chango" font-size="16" fill="${marked.includes(l) ? '#ffc63a' : '#fff6e0'}" opacity="${owners[l] && !mine ? 0.35 : 1}">${l + 2}</text>`;
  }).join('');
  return `<svg viewBox="0 0 330 168" aria-hidden="true">${bars}</svg>`;
}
