import {
  dollars, EVENTS, HORSES, PIE_BONUS, placeName, SLOTS,
  type Card, type LootKind, type Planned, type StepView, type Way,
} from '../../games/train/view.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from '../tv/palette.ts';

const CREAM = '#fffaf0';
const icon = (body: string) => `<svg viewBox="0 0 60 60" aria-hidden="true"><g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

const RIGHT = 'M4 38h34V28l18 15-18 15V48H4z';
const LEFT = 'M56 38H22V28L4 43l18 15V48h34z';
const BOTH = 'M16 28L2 43l14 15V48h28v10l14-15-14-15v10H16z';
const arrow = (way?: Way) => `<path d="${way === 1 ? RIGHT : way === -1 ? LEFT : BOTH}" fill="${CREAM}"/>`;
const BOOT = '<path d="M20 3h17v17l13 6q4 2 3 8H20z" fill="#8a4b22"/><path d="M20 10h17" fill="none"/><path d="M20 34h9v5h-9z" fill="#3a2214" stroke-width="2"/>';
const STAR = `<path d="M30 2l6 11 12 2-9 9 2 12-11-6-11 6 2-12-9-9 12-2z" fill="${SUN}"/>`;
const PIE = `<path d="M8 38h44l-7 15H15z" fill="#c98a4b"/><path d="M4 38q0-7 7-7h38q7 0 7 7z" fill="#e9b06a"/><path d="M9 32q-3-10 8-11 3-10 13-9 11-1 13 9 11 1 8 11z" fill="${CREAM}"/><circle cx="30" cy="10" r="5" fill="${TOMATO}"/>`;
const SPLAT = 'M30 4q5 8 13 4 3 7 11 9-3 8 2 14-8 4-7 13-9-1-13 9-7-6-15-1-2-9-11-10 3-8-4-14 8-4 7-12 9 0 17-12z';
const GLOVE = '<path d="M22 14q0-10 14-10 20 0 20 20 0 18-20 18H24q-6 0-6-8-8-2-8-10 0-8 12-10z" fill="#f2553d"/><path d="M22 14q4 8 12 8" fill="none"/>';

const ART: Record<Card, (way?: Way) => string> = {
  walk: (way) => arrow(way) + BOOT,
  climb: () => `<path d="M17 57V6M43 57V6M17 16h26M17 27h26M17 38h26M17 49h26" stroke-width="10" fill="none"/><path d="M17 57V6M43 57V6M17 16h26M17 27h26M17 38h26M17 49h26" stroke="#c98a4b" stroke-width="4" fill="none"/>`,
  grab: () => `<path d="M22 14L16 4h28l-6 10q18 12 16 30-2 13-24 13T6 44q-2-18 16-30z" fill="#a9743c"/><path d="M20 15h20" fill="none" stroke-width="5"/><path d="M37 28q-6-5-12-1t5 8 5 8-12-1M30 22v26" fill="none" stroke="${SUN}" stroke-width="4"/>`,
  punch: () => `<path d="M4 52l8-8 0 10 8-10 0 8 7-10" fill="none" stroke-width="5"/>${GLOVE}`,
  pie: () => PIE,
  sheriff: (way) => arrow(way) + STAR,
  messy: () => `<path d="${SPLAT}" fill="${CREAM}"/><circle cx="23" cy="27" r="4" fill="${INK}"/><circle cx="37" cy="27" r="4" fill="${INK}"/><path d="M22 40q8-7 16 0" fill="none"/>`,
};
export const COLORS: Record<Card, string> = { walk: SKY, climb: MINT, grab: SUN, punch: '#ff9a86', pie: PINK, sheriff: '#bfa6f5', messy: '#cfc4ae' };
const LABELS: Record<Card, string> = { walk: 'Walk', climb: 'Climb', grab: 'Grab', punch: 'Punch', pie: 'Pie', sheriff: 'Sheriff', messy: 'Clean up' };

export const cardArt = ({ card, way }: Pick<Planned, 'card' | 'way'>) => icon(ART[card](way));
export const cardLabel = ({ card }: Pick<Planned, 'card'>) => LABELS[card];
export const arrowArt = (way: Way) => icon(arrow(way).replace(/<path d="/, '<path transform="translate(0 -13)" d="'));

export const pieArt = icon(PIE);
export const gloveArt = icon(GLOVE);
export const splatArt = icon(`<path d="${SPLAT}" fill="${CREAM}" stroke="#d9c7a5"/><circle cx="24" cy="26" r="4" fill="${PINK}" stroke="none"/><path d="M36 40q4 3 6-2" fill="none" stroke="#d9c7a5"/>`);
export const tunnelArt = icon(`<path d="M3 57V30Q3 4 30 4t27 26v27z" fill="#8b7a6b"/><path d="M13 57V33q0-19 17-19t17 19v24z" fill="#120d1e"/><path d="M24 35q0-7 6-7t6 6q0 4-6 7v3M30 50v.5" fill="none" stroke="${SUN}" stroke-width="4"/>`);

export const lootArt: Record<LootKind, string> = {
  purse: icon(`<path d="M18 20q0-15 12-15t12 15" fill="none" stroke-width="5"/><path d="M8 20h44l5 32q0 5-6 5H9q-6 0-6-5z" fill="#b8447a"/><path d="M8 20h44l2 12H6z" fill="${PINK}"/><circle cx="30" cy="33" r="5" fill="${SUN}"/>`),
  jewel: icon(`<path d="M14 10h32l12 16-28 30L2 26z" fill="#7fe3ff"/><path d="M2 26h56M14 10l8 16 8 30 8-30 8-16M22 26l8-16 8 16" fill="none" stroke-width="2"/>`),
  box: icon(`<path d="M3 12h54v40H3z" fill="#66758c"/><path d="M8 17h44v30H8z" fill="#8d9bb0"/><path d="M9 52v6h9v-6M42 52v6h9v-6" fill="#3a4356"/><circle cx="26" cy="32" r="10" fill="${SUN}"/><path d="M26 24v16M18 32h16" fill="none"/><path d="M45 26v12" stroke-width="5"/>`),
};

const HATS: [crown: string, brim: string, band: string][] = [
  ['#6b3f22', '#4d2b15', TOMATO], ['#2b2f38', '#14161c', PAPER], ['#d9b56b', '#b08a42', INK],
  ['#8c2f39', '#5e1c25', SUN], ['#3f5d8a', '#28406a', PAPER], ['#4c6b2f', '#33491d', SUN],
];
/** Drawn over an avatar, in its 200x210 box. */
export const outlaw = (i: number) => {
  const [crown, brim, band] = HATS[i % HATS.length];
  return `<svg viewBox="0 0 200 210" aria-hidden="true"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round">
    <path d="M46 168q54 26 108 0l-10 20q-22 8-34 8l-10 24-10-24q-14 0-34-8z" fill="${band === INK ? TOMATO : band}"/>
    <path d="M52 26q0-52 22-54 14 0 26 10 12-10 26-10 22 2 22 54z" fill="${crown}"/><path d="M52 12q48 12 96 0v18H52z" fill="${band}" stroke-width="4"/>
    <path d="M6 14q14 18 46 14 48 8 96 0 32 4 46-14-2 34-46 36-48 6-96 0-44-2-46-36z" fill="${brim}"/></g></svg>`;
};

export const SHERIFF = `<svg viewBox="0 0 200 250" aria-hidden="true"><g stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
  <path d="M60 214v30H38M140 214v30h22" fill="none" stroke-width="16"/><path d="M22 220q-8-92 78-92t78 92q-78 22-156 0z" fill="#3f5d8a"/><path d="M74 132l26 34 26-34" fill="${PAPER}"/>
  <path d="M134 158l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="${SUN}" stroke-width="4"/><path d="M24 206q76 20 152 0v14q-76 20-152 0z" fill="#6b3f22"/><path d="M88 208h24v18H88z" fill="${SUN}"/>
  <path d="M50 66h100v44q0 34-50 34t-50-34z" fill="#f0b98f"/><circle cx="78" cy="84" r="13" fill="#fff"/><circle cx="122" cy="84" r="13" fill="#fff"/><circle class="rob-eye" cx="80" cy="86" r="5" fill="${INK}"/><circle class="rob-eye" cx="124" cy="86" r="5" fill="${INK}"/>
  <path d="M60 68l32 8M140 68l-32 8" stroke-width="9"/><path d="M100 100q-14-6-28 6-16 14-32 0 6 32 38 28 14-2 22-12 8 10 22 12 32 4 38-28-16 14-32 0-14-12-28-6z" fill="#5b3216"/><circle cx="100" cy="98" r="10" fill="#e58f6b"/>
  <path d="M54 50Q52-2 78-2q12 0 22 8 10-8 22-8 26 0 24 52z" fill="#e8d6b0"/><path d="M53 34q47 12 94 0v18H53z" fill="${INK}"/><path d="M4 36q18 18 50 14 46 8 92 0 32 4 50-14 0 34-50 36-46 6-92 0-50-2-50-36z" fill="#c9b283"/></g></svg>`;

/* The train and what it passes, for the TV */
/** Every layer is drawn twice, so that it can move by half of its width without a jump. */
const twice = (height: number, body: string) =>
  `<svg viewBox="0 0 3840 ${height}" width="3840" height="${height}" aria-hidden="true"><g>${body}</g><g transform="translate(1920 0)">${body}</g></svg>`;

export const mesa = () => twice(330, `
  <path d="M0 330V210h120l20-90h170l26 90h150v-40l60-10 40-60h90l30 70 60 40h180l22-130h240l34 130h110l30-60h130l26 60h170l40-50 90-6 30 56h82v120z" fill="#8c3f4d"/>
  <path d="M140 120h170l6 22H134zM586 100h90l8 20H574zM848 80h240l6 26H842z" fill="#b5565a"/>
  <path d="M0 330v-60q180-50 380-10t420-6 460 4 380-8 280 20v60z" fill="#6d2f43"/>`);

const saguaro = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v-150M0-50h-40v-50M0-74h38v-40" fill="none" stroke="#1f4a3a" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path d="M-5 0v-150M-42-60v-40M34-84v-30" fill="none" stroke="#2f6b50" stroke-width="7" stroke-linecap="round"/></g>`;
export const cactus = () => twice(330, `
  ${saguaro(150, 300, 1)}${saguaro(620, 310, 1.5)}${saguaro(1130, 296, 0.8)}${saguaro(1690, 306, 1.3)}
  <path d="M380 300q10-40 50-40t56 40zM900 304q20-54 70-50t60 50z" fill="#54263a"/>
  <g transform="translate(1390 296)" stroke="#2c1420" stroke-width="10"><path d="M0 0v-110M80 0v-110M-14-104H94" fill="none"/><path d="M-16-100h112v-40H-16z" fill="#a9743c" stroke-width="6"/><path d="M4-120h70" stroke-width="7"/></g>
  <g stroke="#2c1420" stroke-width="9" fill="none"><path d="M330 300V110M290 134h80M1240 300V110M1200 134h80"/></g>`);

export const sleepers = () => twice(60, `<path d="M0 22h1920v12H0z" fill="#3a2a30"/>
  ${Array.from({ length: 24 }, (_, i) => `<path d="M${i * 80 + 10} 14h44v18H${i * 80 + 10}z" fill="#5a3a28"/>`).join('')}
  <path d="M0 4h1920v11H0z" fill="#c3cedb"/><path d="M0 12h1920v4H0z" fill="#6c7688"/>
  ${Array.from({ length: 16 }, (_, i) => `<circle cx="${i * 120 + 70}" cy="${44 + (i % 3) * 4}" r="${5 + (i % 4)}" fill="#7a4a30"/>`).join('')}`);

export const wheel = `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="#3a4356" stroke="${INK}" stroke-width="5"/><path d="M30 6v48M6 30h48M13 13l34 34M47 13L13 47" stroke="#8d9bb0" stroke-width="4"/><circle cx="30" cy="30" r="9" fill="${SUN}" stroke="${INK}" stroke-width="3"/></svg>`;
export const tumbleweed = `<svg viewBox="0 0 60 60" aria-hidden="true"><g fill="none" stroke="#c98a4b" stroke-width="3.5"><circle cx="30" cy="30" r="25"/><path d="M8 20q24 30 46 4M10 42q20-40 40-6M20 8q-10 26 14 46M44 10q-34 14-26 38M6 32q26-14 48 6"/></g></svg>`;

const WALLS = [['#8a4b3a', '#6e3829'], ['#2f7a6b', '#1f5c50'], ['#a83a48', '#842a37'], ['#3f5d9a', '#2c4478'], ['#b07a22', '#8a5c14'], ['#7a4a94', '#5b3372']];
const PAPERS = ['#f3d9a4', '#cfe8d8', '#f6cdb8', '#cfdcf2', '#f8e3ae', '#e4d2f0'];

/** What stands at the back of a carriage of this width, with its feet at y 0. */
const DECOR = [
  (w: number) => `<g fill="#c98a4b"><path d="M${w * 0.1} -60q-14 60 0 60h50q14 0 0-60q-10-16-25-16t-25 16z"/><path d="M${w * 0.1 + 66} -44q-12 44 0 44h44q12 0 0-44q-8-14-22-14t-22 14z" fill="#b57a3d"/></g><path d="M${w - 90} -70h64v70h-64z" fill="#a9743c"/><path d="M${w - 90} -70l64 70M${w - 26} -70l-64 70" stroke="#7d4f24" stroke-width="7"/>`,
  (w: number) => `<path d="M${w * 0.5 - 60} -64h120l12 26h-144z" fill="#fff"/><path d="M${w * 0.5} -40v40M${w * 0.5 - 26} 0h52" stroke="#7d4f24" stroke-width="10"/><path d="M${w * 0.5 - 30} -64q0-26 14-26t14 26z" fill="${TOMATO}"/><path d="M${w * 0.5 + 16} -64v-24h22v24z" fill="${SKY}"/>`,
  (w: number) => `<path d="M${w * 0.5 - 84} -96h168v96h-168z" fill="#5e2f1a"/><path d="M${w * 0.5 - 92} -50h184v18h-184z" fill="${PAPER}"/><path d="M${w * 0.5 - 80} -50v10M${w * 0.5 - 56} -50v10M${w * 0.5 - 32} -50v10M${w * 0.5 - 8} -50v10M${w * 0.5 + 16} -50v10M${w * 0.5 + 40} -50v10M${w * 0.5 + 64} -50v10" stroke="${INK}" stroke-width="8"/><path d="M${w * 0.5 - 30} -88h60v26h-60z" fill="#fff"/>`,
  (w: number) => `<path d="M20 -52h${w - 40}v22H20z" fill="${SKY}"/><path d="M20 -30h${w - 40}v14H20z" fill="#7d4f24"/><path d="M24 -16V0M${w - 24} -16V0" stroke="#7d4f24" stroke-width="10"/><path d="M26 -72h54v24H26z" fill="#fff"/>`,
  (w: number) => `<path d="M24 -74q0-16 16-16h26q16 0 16 16v44h30V0H24zM${w - 24} -74q0-16-16-16h-26q-16 0-16 16v44h-30V0h88z" fill="#8c2f39"/>`,
  (w: number) => `<path d="M${w * 0.5 - 70} -70h140v70h-140z" fill="#7d4f24"/><path d="M${w * 0.5 - 80} -80h160v14h-160z" fill="#a9743c"/><path d="M${w * 0.5 - 40} -80v-30h12v30zM${w * 0.5 - 10} -80v-24h14v24zM${w * 0.5 + 20} -80v-34h12v34z" fill="${MINT}"/>`,
];

/** Starts at y 330 of the stage. */
export function carriage(i: number, w: number) {
  const [wall, dark] = WALLS[i % WALLS.length];
  const inner = w - 24;
  const panes = w > 300 ? [0.2, 0.5, 0.8] : [0.28, 0.72];
  return `<svg width="${w}" height="330" viewBox="0 0 ${w} 330" aria-hidden="true">
    <path d="M${w - 14} 286h28v10h-28z" fill="${INK}"/>
    <path d="M4 42h${w - 16}v240H4z" fill="${dark}"/><path d="M14 46h${inner - 12}v230H14z" fill="${PAPERS[i % PAPERS.length]}"/>
    <path d="M14 46h${inner - 12}v62H14z" fill="${INK}" opacity=".16"/><path d="M14 108h${inner - 12}v7H14z" fill="#7d4f24"/>
    ${panes.map((f) => `<rect x="${f * w - 36}" y="130" width="64" height="62" rx="10" fill="#ffb35c" stroke="${dark}" stroke-width="7"/><path d="M${f * w - 32} 176q30-18 56 0v12h-56z" fill="#8c3f4d"/>`).join('')}
    <g transform="translate(8 276)" opacity=".85">${DECOR[i % DECOR.length](w - 32)}</g>
    <path d="M4 276h${w - 16}v18H4z" fill="${wall}"/><path d="M4 282h${w - 16}" stroke="${SUN}" stroke-width="3"/>
    <path d="M${w - 26} 40v252M${w - 10} 40v252${[60, 90, 120, 150, 180, 210, 240, 270].map((y) => `M${w - 26} ${y}h16`).join('')}" stroke="#d8b98a" stroke-width="5" fill="none"/>
    <path d="M-2 28h${w - 4}q6 0 6 7t-6 7H-2q-6 0-6-7t6-7z" fill="${wall}" stroke="${INK}" stroke-width="3"/></svg>`;
}

export function locomotive(w: number) {
  const cab = w * 0.62;
  return `<svg width="${w}" height="330" viewBox="0 0 ${w} 330" style="overflow:visible" aria-hidden="true">
    <path d="M${w - 40} 280l54 40h-84z" fill="${TOMATO}" stroke="${INK}" stroke-width="4"/>
    <path d="M${cab - 6} 150h${w - cab - 6}q14 0 14 20v92q0 20-14 20h-${w - cab - 6}z" fill="#2b2f38" stroke="${INK}" stroke-width="4"/>
    <path d="M${cab + 22} 152v128M${w - 26} 152v128" stroke="${SUN}" stroke-width="7"/>
    <path d="M${w * 0.8 - 17} 150V84h34v66z" fill="#3a4356" stroke="${INK}" stroke-width="4"/><path d="M${w * 0.8 - 30} 84l-8-36h76l-8 36z" fill="${TOMATO}" stroke="${INK}" stroke-width="4"/>
    <circle cx="${w - 6}" cy="184" r="20" fill="#fff3b0" stroke="${INK}" stroke-width="5"/>
    <path d="M2 42h${cab - 6}v240H2z" fill="#1f3f5c"/><path d="M12 46h${cab - 26}v230H12z" fill="#d6c7ae"/>
    <rect x="${cab * 0.4}" y="66" width="${cab * 0.42}" height="70" rx="12" fill="#ffb35c" stroke="#1f3f5c" stroke-width="7"/>
    <path d="M${cab * 0.4 + 6} 120q${cab * 0.2}-26 ${cab * 0.4} 0v12h-${cab * 0.4}z" fill="#8c3f4d"/>
    <circle cx="${cab * 0.2}" cy="100" r="22" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M${cab * 0.2} 100l10-12" stroke="${TOMATO}" stroke-width="5"/>
    <path d="M2 276h${w - 16}v18H2z" fill="${TOMATO}"/><path d="M2 282h${w - 16}" stroke="${SUN}" stroke-width="3"/>
    <path d="M-2 28h${cab + 6}q6 0 6 7t-6 7H-2q-6 0-6-7t6-7z" fill="${TOMATO}" stroke="${INK}" stroke-width="3"/></svg>`;
}

const join = (names: string[]) => (names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** What a step says on the screens: what happened, and why. */
export function tell(s: StepView, cars: number, name: (id: string) => string): [title: string, note: string] {
  const who = s.id ? name(s.id) : '';
  const them = (s.ids?.length ?? 0) > 3 ? `${s.ids!.length} bandits` : join((s.ids ?? []).map(name));
  const many = (s.ids?.length ?? 0) > 1;
  const at = placeName(s.car ?? 0, cars);
  switch (s.kind) {
    case 'ready': return ['The train leaves!', 'All the plans are ready. Nobody can change them now.'];
    case 'slot': return s.tunnel ? [`Move ${s.slot! + 1} is in a tunnel`, 'Nobody knows what the others planned.'] : [`Move ${s.slot! + 1} of ${SLOTS}`, 'These are the open cards. You knew this was coming.'];
    case 'walk': return s.roof ? [`${who} runs along the roof`, `As far as ${at}.`] : [`${who} walks to ${at}`, 'Inside, it is one carriage at a time.'];
    case 'bump': return [`${who} walks into the end`, 'There is no more train that way.'];
    case 'choose': return [`${who}, how far do you run?`, 'Choose on your phone. On the roof it can be up to 3 carriages.'];
    case 'climb': return s.roof ? [`${who} climbs onto the roof`, `On top of ${at}.`] : [`${who} climbs down`, `Into ${at}.`];
    case 'grab': return s.loot!.kind === 'box' ? [`${who} takes the strongbox!`, `${dollars(s.loot!.value)}, while the sheriff was away.`] : [`${who} grabs ${dollars(s.loot!.value)}`, 'It was the best loot there.'];
    case 'grabNothing': return [`${who} grabs some air`, `There is no loot ${s.roof ? 'on the roof' : 'inside'} here.`];
    case 'punch': return [`${who} punches ${them}`, s.loot ? `${them} drops ${dollars(s.loot.value)} and lands ${s.roof ? 'on' : 'in'} ${at}.` : `${them} has no loot to drop, but lands ${s.roof ? 'on' : 'in'} ${at}.`];
    case 'punchNothing': return [`${who} punches nobody`, 'There is no other bandit in the same place.'];
    case 'pie': return [`${who} hits ${them} with a pie`, `${them} gets a messy card, which is useless.`];
    case 'pieMiss': return [`${who} throws a pie at nobody`, s.roof ? 'There is nobody on the other roofs.' : 'There is nobody inside the next carriages.'];
    case 'sheriff': return [`${who} calls the sheriff`, `He walks to ${at}${s.turned ? ', because the train ends the other way' : ''}.`];
    case 'wipe': return [`${who} cleans up`, 'One messy card less.'];
    case 'caught': return [`The sheriff catches ${them}`, `A pie in the face, and up to the roof.`];
    case 'event': return [EVENTS[s.event!].name, EVENTS[s.event!].text];
    case 'bonus': return them ? [`${them} threw the most pies`, `${s.hits} hit${s.hits === 1 ? '' : 's'}. That is worth ${dollars(PIE_BONUS)}${many ? ' each' : ''}.`] : ['Nobody hit anybody with a pie', 'So nobody gets the prize for it.'];
    default: break;
  }
  const v = (one: string, more: string) => `${them} ${many ? more : one}`;
  switch (s.event!) {
    case 'brake': return them ? [v('slides forward', 'slide forward'), 'One carriage, over the roof.'] : ['Nobody slides', 'The roof was empty.'];
    case 'cow': return them ? [v('drops some loot', 'drop some loot'), 'The smallest that each of them had.'] : ['Nothing falls', 'Nobody had any loot.'];
    case 'angry': return them ? [`The sheriff hits ${them}`, 'They were too close to him.'] : ['The sheriff hits nobody', 'Everybody was far enough away.'];
    case 'grannies': return them ? [v('gets a pie', 'get a pie'), 'They were inside.'] : ['The grandmothers hit nobody', 'Everybody was on the roof.'];
    case 'bridge': return them ? [v('jumps down', 'jump down'), 'Just in time.'] : ['The bridge hits nobody', 'The roof was empty.'];
    case 'lucky': return them ? [v('takes the best loot', 'take the best loot'), 'Nobody was there to see it.'] : ['Nobody was alone with some loot', 'So nobody gets anything.'];
    case 'rich': return ['More loot on the train', 'Two new things in every carriage.'];
    default: return them ? [v('gets a horse', 'get a horse'), `And ${dollars(HORSES)}${many ? ' each' : ''}, for being at carriage 1.`] : ['Nobody gets a horse', 'Nobody was at carriage 1.'];
  }
}
