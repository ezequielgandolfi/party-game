import { TRACK } from '../../games/snails/view.ts';
import type { Spot } from './pieces.ts';

const UPPER = 436;
const LOWER = 786;

/** The middle of each space on the ground: along the top to the right, around the corner, and back. */
export const SPACES: Spot[] = Array.from({ length: TRACK + 2 }, (_, n) => {
  if (n < 1) return { x: 30, y: UPPER };
  if (n < 9) return { x: 122 + (n - 1) * 134, y: UPPER };
  if (n === 9) return { x: 1196, y: 614 };
  if (n <= TRACK) return { x: 1112 - (n - 10) * 126, y: LOWER };
  return { x: 98, y: LOWER };
});

/** Where the foot of a snail is. `near` puts those who pass in front of the others. */
export const stackAt = (space: number, level: number, near = 0): Spot => {
  const { x, y } = SPACES[space];
  return { x: x + (level % 2 ? 5 : -3) * (level ? 1 : 0), y: y - level * 45 + near };
};

const many = <T>(items: T[], draw: (item: T, i: number) => string) => items.map(draw).join('');

const stone = ({ x, y }: Spot, n: number) => `<g transform="translate(${x} ${y})"><ellipse cy="5" rx="61" ry="27" fill="#8f7d5c"/><ellipse rx="61" ry="26" fill="${n % 2 ? '#e9dcbc' : '#dccca6'}"/>
  <path d="M-42-6q14-12 34-12M20 14q16-2 26-10" fill="none" stroke="#b7a67f" stroke-width="3" stroke-linecap="round"/></g>
  <g transform="translate(${x} ${y + 44})"><rect x="-21" y="-14" width="42" height="30" rx="8" fill="#5b4327"/><text y="10" text-anchor="middle" font-family="Chango" font-size="24" fill="#fff6e0">${n}</text></g>`;

const ant = (x: number, y: number, flag: string, i: number) => `<g transform="translate(${x} ${y})"><g class="snails-fan" style="animation-delay:-${(i * 0.23) % 1}s">
  <path d="M-16 26l-8 12M0 28v12M14 26l9 12M12 4l16-20" stroke="#3a2218" stroke-width="4" stroke-linecap="round"/><path d="M28-14v-34" stroke="#7a5a35" stroke-width="4"/><path d="M28-48l32 9-32 10z" fill="${flag}"/>
  <ellipse cy="22" rx="17" ry="13" fill="#5c3423"/><circle cy="0" r="14" fill="#6e412c"/><path d="M-6-12q-4-12-12-13M6-12q3-12 11-14" fill="none" stroke="#3a2218" stroke-width="3" stroke-linecap="round"/>
  <circle cx="-5" cy="-2" r="5" fill="#fff"/><circle cx="6" cy="-2" r="5" fill="#fff"/><circle cx="-4" cy="-1" r="2.4"/><circle cx="7" cy="-1" r="2.4"/><path d="M-4 7q5 4 9 0" fill="none" stroke="#1d1a2f" stroke-width="2.5" stroke-linecap="round"/></g></g>`;

const ladybird = (x: number, y: number, i: number) => `<g transform="translate(${x} ${y})"><g class="snails-fan" style="animation-delay:-${(i * 0.31) % 1}s">
  <path d="M-18 24l-5 13M18 24l5 13" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/><circle cy="-10" r="15" fill="#2a2640"/><path d="M-27 28c-2-46 56-46 54 0z" fill="#e23b2e"/><path d="M0-6v34" stroke="#1d1a2f" stroke-width="3"/>
  <circle cx="-13" cy="8" r="5"/><circle cx="13" cy="8" r="5"/><circle cx="-9" cy="21" r="4"/><circle cx="9" cy="21" r="4"/><circle cx="-6" cy="-13" r="5.5" fill="#fff"/><circle cx="7" cy="-13" r="5.5" fill="#fff"/><circle cx="-5" cy="-12" r="2.6"/><circle cx="8" cy="-12" r="2.6"/></g></g>`;

const pot = (x: number, y: number, petals: string, size = 1) => `<g transform="translate(${x} ${y}) scale(${size})"><g class="snails-sway">
  <path d="M0 0q-4-40-26-58M0 0v-76M0 0q6-36 28-50" fill="none" stroke="#2f6f1c" stroke-width="6" stroke-linecap="round"/>
  ${many([[-28, -62], [0, -82], [30, -54]], ([a, b]) => `<g fill="${petals}">${many([0, 72, 144, 216, 288], (t) => `<ellipse cx="${a}" cy="${b - 13}" rx="8" ry="12" transform="rotate(${t} ${a} ${b})"/>`)}</g><circle cx="${a}" cy="${b}" r="8" fill="#ffc63a"/>`)}</g>
  <path d="M-34 0h68l-10 54h-48z" fill="#c8643a"/><path d="M-40-8h80v16h-80z" fill="#e07c4c"/></g>`;

const mushroom = (x: number, y: number, size: number) => `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-10 0h20l5 34h-30z" fill="#fff6e0"/><path d="M-34 4c0-46 68-46 68 0z" fill="#d9343f"/><circle cx="-14" cy="-10" r="6" fill="#fff6e0"/><circle cx="10" cy="-18" r="7" fill="#fff6e0"/><circle cx="20" cy="-3" r="4" fill="#fff6e0"/></g>`;

const bush = (x: number, y: number) => `<g transform="translate(${x} ${y})"><path d="M-56 30c-18-30 16-48 30-34 8-28 46-28 54-2 22-10 44 12 26 36z" fill="#3a7a32"/>${many([[-30, 10], [-2, -6], [24, 12]], ([a, b]) => `<circle cx="${a}" cy="${b}" r="7" fill="#ff8fb8"/><circle cx="${a}" cy="${b}" r="3" fill="#fff6e0"/>`)}</g>`;

/** The judge of the race, who has never moved. */
const gnome = (x: number, y: number) => `<g transform="translate(${x} ${y})"><ellipse cy="52" rx="42" ry="8" opacity=".2"/><path d="M-26 48q-6-46 26-46t26 46z" fill="#1f6fb0"/><path d="M-26 48h22v-8h-18zM26 48H4v-8h18z" fill="#3a2218"/><circle cy="-10" r="20" fill="#ffd9a8"/><path d="M-21-8q-4 44 21 46 25-2 21-46-10 14-21 8-11 6-21-8z" fill="#fff"/><path d="M-25-14Q-8-26 0-82q12 54 25 68-25-10-50 0z" fill="#d9343f"/><circle cx="-7" cy="-10" r="3"/><circle cx="8" cy="-10" r="3"/><circle cy="-3" r="5" fill="#f2a07a"/><circle cx="26" cy="20" r="12" fill="#fff6e0" stroke="#5b4327" stroke-width="4"/><path d="M26 20v-7M26 20l5 3" stroke="#1d1a2f" stroke-width="3"/></g>`;

const road = SPACES.slice(1).map(({ x, y }) => `${x} ${y}`).join('L').replace(`L${SPACES[9].x} ${SPACES[9].y}L`, `Q1250 ${UPPER} 1250 ${(UPPER + LOWER) / 2}T`);

/** Everything that never moves, behind the snails, on the whole stage. */
export const GARDEN = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><rect width="1920" height="1080" fill="#4c9440"/>
  <g fill="#559f48">${many([0, 1, 2, 3, 4, 5, 6, 7], (i) => `<path d="M${i * 280 - 200} 0h140l-240 1080h-140z"/>`)}</g>
  <rect width="1920" height="172" fill="#2c6b34"/>${many([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], (i) => `<circle cx="${i * 124 + 20}" cy="170" r="${i % 3 ? 34 : 42}" fill="#2c6b34"/>`)}
  ${many([60, 310, 520, 790, 1010, 1220], (x) => `<g fill="#ff8fb8"><circle cx="${x}" cy="184" r="7"/><circle cx="${x + 34}" cy="176" r="6"/></g><circle cx="${x + 74}" cy="190" r="6" fill="#fff6e0"/>`)}
  <path d="M${road}" fill="none" stroke="#3a7a32" stroke-width="122" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M${road}" fill="none" stroke="#c9b083" stroke-width="104" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M${road}" fill="none" stroke="#b79c6c" stroke-width="86" stroke-linecap="round" stroke-dasharray="2 42"/>
  ${SPACES.slice(1, TRACK + 1).map((s, i) => stone(s, i + 1)).join('')}
  <g transform="translate(166 ${LOWER})">${many([0, 1, 2, 3, 4, 5], (i) => `<rect x="-14" y="${-48 + i * 16}" width="14" height="16" fill="${i % 2 ? '#fff' : '#1d1a2f'}"/><rect y="${-48 + i * 16}" width="14" height="16" fill="${i % 2 ? '#1d1a2f' : '#fff'}"/>`)}</g>
  <g transform="translate(26 ${LOWER - 150})"><path d="M0 0v190" stroke="#7a5a35" stroke-width="10" stroke-linecap="round"/><path d="M4 0h150v46H4z" fill="#1d1a2f"/><text x="79" y="33" text-anchor="middle" font-family="Chango" font-size="29" fill="#ffc63a">FINISH</text><path d="M154 0v26" stroke="#7a5a35" stroke-width="8"/></g>
  <g><path d="M250 622h790" stroke="#7a5a35" stroke-width="12" stroke-linecap="round"/><path d="M270 604v50M460 604v50M650 604v50M840 604v50M1020 604v50" stroke="#7a5a35" stroke-width="10" stroke-linecap="round"/></g>
  ${many([300, 415, 610, 720, 890], (x, i) => ant(x, 570 + (x % 7), ['#f2553d', '#ff8fb8', '#5cb8ff', '#9b6bf2', '#ffc63a'][i], i))}
  ${many([356, 520, 668, 806, 966], (x, i) => ladybird(x, 572 + (x % 9), i))}
  ${pot(214, 586, '#ff8fb8', 0.9)}${pot(1068, 586, '#fff6e0', 0.9)}
  ${pot(1262, 838, '#f2553d', 0.8)}${gnome(1236, 322)}${mushroom(60, 330, 1)}${mushroom(98, 338, 0.65)}${mushroom(560, 290, 0.7)}${bush(760, 262)}${bush(330, 262)}
  <g fill="#fff6e0">${many([[330, 902], [700, 938], [980, 906], [1200, 960], [520, 978], [1160, 1030], [840, 1010]], ([x, y]) => `<circle cx="${x - 6}" cy="${y}" r="5"/><circle cx="${x + 6}" cy="${y}" r="5"/><circle cx="${x}" cy="${y - 6}" r="5"/><circle cx="${x}" cy="${y + 6}" r="5"/><circle cx="${x}" cy="${y}" r="4" fill="#ffc63a"/>`)}</g>
</svg>`;
