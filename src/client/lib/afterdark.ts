import { HEIGHT, WIDTH, type Gadget, type GuardView, type MuseumView } from '../../games/afterdark/view.ts';
import { TINTS } from './heist.ts';
import { ART } from './spot.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const SUN = '#ffc63a';
const TOMATO = '#f2553d';
export { TINTS };

/** Each room is 100x100 in the units of the map. */
export const middle = (room: number) => ({ x: (room % WIDTH) * 100 + 50, y: Math.floor(room / WIDTH) * 100 + 50 });
export const mapSvg = (body: string) => `<svg viewBox="0 0 ${WIDTH * 100} ${HEIGHT * 100}" aria-hidden="true">${body}</svg>`;

const EXHIBITS: [kind: keyof typeof ART, w: number, h: number, color: string][] = [
  ['statue', 140, 330, ''], ['vase', 60, 100, '#c98a4b'], ['armour', 150, 370, ''], ['globe', 90, 120, '#5cb8ff'], ['skull', 80, 80, ''], ['trophy', 80, 110, ''], ['clock', 120, 120, '#c98a4b'],
];
const inset = (body: string, w: number, h: number, x: number, y: number, size: number) => {
  const scale = size / Math.max(w, h);
  return `<g transform="translate(${x - (w * scale) / 2} ${y - h * scale}) scale(${scale})" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
};

const LIFT = `<path d="M-34-40h68v80h-68z" fill="#8fa3b5"/><path d="M-26-32h24v72h-24zM2-32h24v72H2z" fill="#dfe8ee"/><path d="M-10-46l10-10 10 10z" fill="${SUN}"/>`;

/** What never changes on a floor: the rooms, their walls, the things nobody wants to steal, and the lift. */
export function floorArt({ doors, lift, switches, painting }: Pick<MuseumView, 'doors' | 'lift' | 'switches' | 'painting'>) {
  const busy = new Set([lift, painting.room, ...switches.map((s) => s.room)]);
  const rooms = doors.map((_, room) => {
    const { x, y } = middle(room);
    const [kind, w, h, color] = EXHIBITS[(room * 5 + doors[room]) % EXHIBITS.length];
    const tone = ((room % WIDTH) + Math.floor(room / WIDTH)) % 2 ? '#39406b' : '#424a79';
    return `<path d="M${x - 50} ${y - 50}h100v100h-100z" fill="${tone}"/>${busy.has(room) || room % 3 === 1 ? '' : `<g opacity=".34">${inset(ART[kind](color), w, h, x + 27, y - 8, 36)}</g>`}`;
  }).join('');
  const walls = doors.map((open, room) => {
    const { x, y } = middle(room);
    const right = room % WIDTH === WIDTH - 1 ? '' : open & 2 ? `M${x + 50} ${y - 50}v22M${x + 50} ${y + 28}v22` : `M${x + 50} ${y - 50}v100`;
    const down = room >= WIDTH * (HEIGHT - 1) ? '' : open & 4 ? `M${x - 50} ${y + 50}h22M${x + 28} ${y + 50}h22` : `M${x - 50} ${y + 50}h100`;
    return right + down;
  }).join('');
  const { x, y } = middle(lift);
  return `${rooms}<path d="${walls}" stroke="#12142b" stroke-width="13" stroke-linecap="square"/><path d="${walls}" stroke="#a9b1da" stroke-width="5" stroke-linecap="square"/>
    <path d="M3 3h${WIDTH * 100 - 6}v${HEIGHT * 100 - 6}H3z" fill="none" stroke="#a9b1da" stroke-width="7"/><g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="4">${LIFT}</g>`;
}

export const PAINTING = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M-34-28h68v56h-68z" fill="#d99b2b"/><path d="M-25-19h50v38h-50z" fill="#8fc7d8"/><path d="M-13 19q-2-15 9-17-9-14 4-17 13 3 4 17 11 2 9 17z" fill="#f2c39b"/></g>`;
const lever = (off: boolean) => `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><rect x="-22" y="-27" width="44" height="54" rx="8" fill="${off ? '#3fc7a0' : TOMATO}"/><path d="M-9-10H9v20H-9z" fill="${INK}"/><path d="M0 0V${off ? 17 : -17}" stroke-width="13"/><path d="M0 0V${off ? 17 : -17}" stroke="${PAPER}" stroke-width="6"/></g>`;

export const lightArt = (rooms: number[], opacity = 0.62) => rooms.map((room) => {
  const { x, y } = middle(room);
  return `<rect x="${x - 45}" y="${y - 45}" width="90" height="90" rx="10" fill="#fff1a8" opacity="${opacity}"/>`;
}).join('');

/** What has light now, and what gets some during this round. */
export function lightsArt({ guards, lift, danger }: MuseumView) {
  const now = [...new Set(guards.flatMap((g) => [g.at, g.next]))].filter((r) => r !== lift);
  return lightArt(now) + lightArt(danger.filter((r) => !now.includes(r)), 0.2);
}

const COLORS = ['#ffd76a', '#ff9d6b', '#e6a8ff', '#a8f0ff'];
/** The round of each guard, with arrows, and the way to a noise. */
const routeArt = ({ at, next, route, goal }: GuardView, i: number) => {
  const shift = (i - 1) * 9;
  const spots = route.map((r) => ({ x: middle(r).x + shift, y: middle(r).y + shift }));
  const arrows = spots.map((a, n) => {
    const b = spots[(n + 1) % spots.length];
    return `<path d="M-7-8L7 0-7 8z" fill="${COLORS[i]}" transform="translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI})"/>`;
  }).join('');
  const heard = goal === undefined ? '' : `<path d="M${middle(at).x} ${middle(at).y}L${middle(next).x} ${middle(next).y}" stroke="${TOMATO}" stroke-width="8" stroke-dasharray="3 14" stroke-linecap="round"/>
    <text x="${middle(goal).x}" y="${middle(goal).y + 24}" font-family="Chango" font-size="66" text-anchor="middle" fill="${TOMATO}" stroke="${INK}" stroke-width="12" paint-order="stroke">?</text>`;
  return `<path d="M${spots.map((s) => `${s.x} ${s.y}`).join('L')}z" fill="none" stroke="${COLORS[i]}" stroke-width="5" stroke-dasharray="2 11" stroke-linecap="round" opacity=".85"/>${arrows}${heard}`;
};

/** Everything on the floor that changes from round to round, below the people. */
export function thingsArt(view: MuseumView) {
  const at = (room: number, art: string, dx = 0, dy = 0, size = 1) => `<g transform="translate(${middle(room).x + dx} ${middle(room).y + dy}) scale(${size})">${art}</g>`;
  const { painting, switches } = view;
  const locked = switches.some((s) => !s.off);
  const lasers = `<path d="M-42-34L42-18M-42 0h84M-42 34L42 18" stroke="${TOMATO}" stroke-width="4" stroke-linecap="round"/>`;
  return view.guards.map(routeArt).join('') + switches.map((s) => at(s.room, lever(s.off), 0, 0, s.off ? 0.7 : 1)).join('') + (painting.by ? '' : at(painting.room, PAINTING + (locked ? lasers : '')));
}

export const planArt = (view: MuseumView, only?: string) => view.thieves.flatMap(({ id, at, plan }, i) => {
  if (!plan || plan.to === at || (only && only !== id)) return [];
  const [a, b] = [middle(at), middle(plan.to)];
  return [`<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${TINTS[i]}" stroke-width="7" stroke-dasharray="1 13" stroke-linecap="round"/>
    <circle cx="${b.x}" cy="${b.y}" r="17" fill="none" stroke="${INK}" stroke-width="13"/><circle cx="${b.x}" cy="${b.y}" r="17" fill="none" stroke="${TINTS[i]}" stroke-width="7"/>`];
}).join('');

/** A guard in a 100x100 box. */
export const GUARD = `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M12 98q2-34 38-34t38 34z" fill="#2f5f9a"/><circle cx="50" cy="46" r="24" fill="#f0b98d"/><path d="M20 34q2-28 30-28t30 28q-30-12-60 0z" fill="#23457a"/><path d="M18 36q32-14 64 0l-6 8q-26-10-52 0z" fill="${INK}"/><path d="M50 10l4 8h8l-6 6 2 8-8-5-8 5 2-8-6-6h8z" fill="${SUN}" stroke-width="2.5"/><path d="M36 58q14-12 28 0-14 8-28 0z" fill="#5a3b2a"/></g><circle cx="41" cy="48" r="3.6" fill="${INK}"/><circle cx="59" cy="48" r="3.6" fill="${INK}"/></svg>`;

const icon = (art: string) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
export const gadgetArt: Record<Gadget, string> = {
  box: icon(`<path d="M12 34h76v56H12z" fill="#d0a066"/><path d="M12 34L4 14h40l6 20zM88 34l8-20H56l-6 20z" fill="#e2b87e"/><path d="M28 54h14v10H28zM58 54h14v10H58z" fill="${INK}"/>`),
  duck: `<svg viewBox="-8 -4 104 92" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${ART.duck(SUN)}</g></svg>`,
  skates: icon(`<path d="M26 10h26v28q30 2 36 24v8H22z" fill="${TOMATO}"/><path d="M26 22h26M44 40l8-8M54 44l7-8" fill="none" stroke="${PAPER}"/><path d="M18 70h72v8H18z" fill="#b4c2cf"/><circle cx="34" cy="86" r="10" fill="${SUN}"/><circle cx="74" cy="86" r="10" fill="${SUN}"/>`),
  drill: icon(`<path d="M8 24h48q12 0 12 14t-12 14H8z" fill="#3fc7a0"/><path d="M18 52h22l-6 40H14z" fill="#2a8f72"/><path d="M68 28h8v20h-8z" fill="#b4c2cf"/><path d="M76 32l20 6-20 6z" fill="${PAPER}"/><path d="M40 60q8 0 8 10"/>`),
};
