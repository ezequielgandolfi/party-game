import type { GameId } from '../../shared/protocol.ts';
import { SHIP } from './art.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const TOMATO = '#f2553d';
const SUN = '#ffc63a';
const MINT = '#3fc7a0';
const SKY = '#5cb8ff';
const PINK = '#ff8fb8';

/** Another drawing, placed inside a poster. */
const inset = (svg: string, x: number, y: number, width: number, height: number) =>
  svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${height}" `);
const eyes = (x: number, y: number, r: number, apart = r * 2.3) => [x - apart / 2, x + apart / 2]
  .map((cx) => `<circle cx="${cx}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${cx}" cy="${y + r * 0.15}" r="${r * 0.45}" fill="${INK}"/>`).join('');
const turned = (degrees: number, x: number, y: number, art: string) => `<g transform="translate(${x} ${y}) rotate(${degrees})">${art}</g>`;
const words = (x: number, y: number, size: number, text: string, fill = INK) =>
  `<text x="${x}" y="${y}" font-family="Chango" font-size="${size}" fill="${fill}" text-anchor="middle">${text}</text>`;
const DOTS: Record<number, [number, number][]> = {
  1: [[0, 0]], 4: [[-1, -1], [1, 1], [1, -1], [-1, 1]], 5: [[0, 0], [-1, -1], [1, 1], [1, -1], [-1, 1]],
};
const die = (size: number, value: number, fill = PAPER) =>
  `<rect x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" rx="${size * 0.18}" fill="${fill}"/>` +
  DOTS[value].map(([x, y]) => `<circle cx="${x * size * 0.26}" cy="${y * size * 0.26}" r="${size * 0.09}" fill="${INK}"/>`).join('');
const sheep = (face: string) => `<path d="M-66 10c-20-30 6-60 34-50 10-30 60-30 70 0 30-12 56 20 34 50 12 34-30 50-50 36-16 20-44 18-56 0-22 12-50-4-32-36z" fill="${PAPER}"/>
  <path d="M-34 50v34M34 50v34" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="30" ry="36" fill="${INK}"/>${face}`;

/** The picture of each game on its card in the lobby, for a 600x270 box. */
const ART: Record<GameId, string> = {
  bluff: `${turned(-7, 180, 130, `<rect x="-150" y="-70" width="300" height="140" rx="16" fill="${PAPER}"/>${words(0, 22, 62, 'TRUE')}`)}
    ${turned(8, 420, 170, `<rect x="-130" y="-66" width="260" height="132" rx="16" fill="${SUN}"/>${words(0, 22, 62, 'LIE')}`)}
    ${turned(-14, 500, 60, `<rect x="-62" y="-26" width="124" height="52" rx="10" fill="none" stroke="${PAPER}" stroke-width="9"/>${words(0, 13, 34, 'HMM', PAPER)}`)}`,
  doodle: `<rect x="130" y="24" width="290" height="222" rx="8" fill="${PAPER}"/><path d="M190 190c10-70 40-110 90-108s76 50 74 100" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
    <path d="M178 196q90 26 196-6" fill="none" stroke="${TOMATO}" stroke-width="11" stroke-linecap="round"/><circle cx="246" cy="138" r="13" fill="${INK}"/><circle cx="306" cy="132" r="19" fill="${INK}"/><path d="M250 172q24 16 52-4" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
    ${turned(28, 448, 118, `<path d="M-19-100h38v150l-19 44-19-44z" fill="${SUN}"/><path d="M-19-100h38v26h-38z" fill="${PINK}"/><path d="M-8 78h16L0 94z" fill="${INK}"/>`)}`,
  brain: `${[[190, PINK], [410, PINK]].map(([x, fill]) => `<path d="M${Number(x) - 90} 150c-24-50 20-90 54-80 20-34 70-30 82 4 40-6 62 40 40 74 14 44-34 70-60 50-24 26-66 16-72-8-30 2-50-14-44-40z" fill="${fill}"/><path d="M${Number(x)} 76c-12 30 14 44 0 74s10 40-4 62" fill="none" stroke="#b8447a" stroke-width="8" stroke-linecap="round"/>${eyes(Number(x) - 4, 142, 19)}`).join('')}
    <path d="M276 126h48M276 152h48" stroke="${SUN}" stroke-width="15" stroke-linecap="round"/>`,
  dial: `<path d="M100 236a200 200 0 0 1 400 0z" fill="${PAPER}"/><path d="M300 236L176 79a200 200 0 0 1 76-37z" fill="${SKY}"/><path d="M300 236L252 42a200 200 0 0 1 96 0z" fill="${SUN}"/><path d="M300 236L348 42a200 200 0 0 1 76 37z" fill="${TOMATO}"/>
    ${turned(24, 300, 230, `<rect x="-7" y="-176" width="14" height="176" rx="7" fill="${INK}"/><circle r="26" fill="${INK}"/>`)}`,
  clues: `<rect x="190" y="56" width="220" height="180" rx="24" fill="#a3b6c9"/><rect x="216" y="84" width="168" height="66" rx="10" fill="${INK}"/>${eyes(300, 116, 20)}<rect x="230" y="176" width="140" height="22" rx="8" fill="${INK}"/><path d="M300 56V26" stroke="#a3b6c9" stroke-width="12"/><circle cx="300" cy="22" r="15" fill="${TOMATO}"/>
    ${[['WET', 98, 86, -12, SUN], ['BIG', 500, 74, 10, MINT], ['LOUD', 96, 190, 8, PINK], ['HAT', 508, 188, -9, SKY]].map(([t, x, y, r, c]) => turned(Number(r), Number(x), Number(y), `<rect x="-70" y="-34" width="140" height="68" rx="12" fill="${c}"/>${words(0, 14, 38, String(t))}`)).join('')}`,
  agents: `<path d="M196 262c0-70 40-96 104-96s104 26 104 96z" fill="${INK}"/><path d="M270 172l30 46 30-46z" fill="${PAPER}"/><path d="M293 190h14l8 60h-30z" fill="${TOMATO}"/><circle cx="300" cy="118" r="62" fill="${SUN}"/>
    <path d="M196 78q104 34 208 0l-20-16-16-46q-68-24-136 0l-16 46z" fill="${INK}"/><path d="M230 60q70 20 140 0v14q-70 18-140 0z" fill="${TOMATO}"/><path d="M238 104h56v18a28 20 0 0 1-56 0zM306 104h56v18a28 20 0 0 1-56 0z" fill="${INK}"/><path d="M276 154q24 12 48-4" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
    ${turned(-10, 104, 170, `<rect x="-64" y="-38" width="128" height="76" rx="10" fill="${MINT}"/>${words(0, 14, 34, 'MOON')}`)}${turned(9, 500, 162, `<rect x="-64" y="-38" width="128" height="76" rx="10" fill="${SKY}"/>${words(0, 14, 34, 'SOCK')}`)}`,
  monster: `<path d="M170 270C140 150 160 40 300 34s160 116 130 236z" fill="#7a3b8f"/><path d="M196 74L156 14l78 28zM404 74l40-60-78 28z" fill="${SUN}"/>${eyes(300, 116, 38)}
    <path d="M206 178h188c0 60-40 84-94 84s-94-24-94-84z" fill="${INK}"/><path d="M216 178l18 30 18-30zM258 178l18 30 18-30zM306 178l18 30 18-30zM348 178l18 30 18-30z" fill="${PAPER}"/>${words(82, 130, 100, '?', SUN)}${words(520, 170, 100, '?', TOMATO)}`,
  rooms: `<path d="M150 262V130L300 26l150 104v132z" fill="${INK}"/><path d="M126 142L300 14l174 128-18 20L300 50 144 162z" fill="${TOMATO}"/><path d="M258 262v-76q42-46 84 0v76z" fill="${SUN}"/><rect x="186" y="140" width="46" height="46" rx="6" fill="${SUN}"/><rect x="368" y="140" width="46" height="46" rx="6" fill="${SUN}"/>
    <path d="M474 236c-6-60 0-100 40-100s46 40 40 100l-16-14-12 14-12-14-12 14-12-14z" fill="${PAPER}"/><circle cx="502" cy="174" r="7" fill="${INK}"/><circle cx="526" cy="174" r="7" fill="${INK}"/>${[[60, 240], [98, 246], [80, 222]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="${SUN}" stroke="#b97e08" stroke-width="6"/>`).join('')}`,
  dice: `${turned(-14, 170, 158, die(130, 5))}${turned(12, 320, 176, die(112, 1, SUN))}${turned(-6, 306, 62, die(84, 4))}
    ${turned(20, 474, 142, '<path d="M-62-86h124l22 160H-84z" fill="#6e3f17"/><path d="M-84 74H84v22H-84z" fill="#a0622d"/><path d="M-62-86h124l3 20H-65z" fill="#a0622d"/>')}`,
  tasks: `<rect x="150" y="70" width="300" height="180" rx="26" fill="${INK}"/><path d="M230 70l20-36h100l20 36z" fill="${INK}"/><circle cx="300" cy="160" r="72" fill="${PAPER}"/><circle cx="300" cy="160" r="56" fill="${SKY}"/>${eyes(300, 148, 17)}<path d="M276 178q24 22 48 0" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><circle cx="414" cy="104" r="14" fill="${TOMATO}"/>
    <path d="M90 50l14 34 36 2-28 24 10 36-32-20-32 20 10-36-28-24 36-2zM512 120l12 30 32 2-25 21 9 32-28-18-28 18 9-32-25-21 32-2z" fill="${SUN}"/>`,
  sheep: `${turned(0, 128, 150, sheep(eyes(0, -8, 9)))}${turned(0, 300, 170, sheep(`<rect x="-30" y="-20" width="60" height="24" rx="8" fill="${TOMATO}"/>${eyes(0, -8, 8)}`))}${turned(0, 472, 150, sheep(eyes(0, -8, 9)))}`,
  count: `${[[7, -16, 150, 160, SKY], [23, -3, 260, 142, PAPER], [58, 6, 372, 146, SUN]].map(([n, r, x, y, c]) => turned(Number(r), Number(x), Number(y), `<rect x="-56" y="-84" width="112" height="168" rx="14" fill="${c}"/>${words(0, 24, 66, String(n))}`)).join('')}
    ${turned(16, 476, 170, `<rect x="-56" y="-84" width="112" height="168" rx="14" fill="${TOMATO}"/>${words(0, 24, 66, '?')}`)}`,
  defuse: `<circle cx="300" cy="158" r="98" fill="${INK}"/><path d="M340 74l26 20 20-28-26-20z" fill="#6c8097"/><path d="M374 54q34-50 78-18" fill="none" stroke="${PAPER}" stroke-width="10" stroke-linecap="round"/><path d="M456 6l8 22 24-4-14 20 18 16-24 4-4 24-16-18-20 12 6-22-20-12 24-6z" fill="${SUN}"/>
    <rect x="232" y="134" width="136" height="54" rx="8" fill="${TOMATO}"/>${words(300, 177, 42, '0:07', PAPER)}<path d="M40 210q100-60 170-20M40 240q110-50 180-24" fill="none" stroke-width="12" stroke-linecap="round" stroke="${MINT}"/>`,
  knows: `<circle cx="170" cy="160" r="92" fill="${MINT}"/>${eyes(186, 140, 24)}<path d="M150 196q32 24 64 0" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <path d="M330 40h200q24 0 24 24v96q0 24-24 24H400l-62 48 14-48h-22q-24 0-24-24V64q0-24 24-24z" fill="${PAPER}"/><path d="M430 156c-70-46-62-92-30-92 18 0 26 12 30 22 4-10 12-22 30-22 32 0 40 46-30 92z" fill="${TOMATO}"/>${words(516, 150, 70, '?')}`,
  five: `<rect x="278" y="14" width="44" height="34" rx="8" fill="#a3b6c9"/>${turned(38, 300, 150, '<rect x="-15" y="-132" width="30" height="30" rx="6" fill="#a3b6c9"/>')}<circle cx="300" cy="150" r="108" fill="#a3b6c9"/><circle cx="300" cy="150" r="88" fill="${PAPER}"/><path d="M300 150V62a88 88 0 0 1 76 132z" fill="${TOMATO}"/>${words(272, 184, 96, '5')}
    <path d="M60 90h100M30 140h120M60 190h90" stroke="${PAPER}" stroke-width="13" stroke-linecap="round"/>${turned(12, 496, 150, `<path d="M-18-84q18-14 34 0v70l52 16q20 8 14 30l-16 58h-86l-46-60q4-22 30-14l18 14z" fill="${SUN}"/>`)}`,
  costume: `<circle cx="190" cy="140" r="92" fill="#8fd6ff"/><path d="M120 226h140l22 34H98z" fill="#c98a1b"/><path d="M130 160q36-46 70-10t54-24" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".8"/>${eyes(190, 118, 20)}<path d="M136 92q14-26 40-32" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/>
    <path d="M436 92c54 0 78 30 78 84s-20 86-78 86-78-32-78-86 24-84 78-84z" fill="${PINK}"/>${eyes(436, 158, 24)}<path d="M356 104q80-26 160 0-8-24-32-26Q470 34 436 34t-48 44q-24 2-32 26z" fill="${INK}"/><path d="M426 58l20 8M446 58l-20 8" stroke="${PAPER}" stroke-width="5"/><path d="M404 214q32 24 64 0" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`,
  closest: `<g transform="rotate(-7 170 130)"><rect x="66" y="52" width="208" height="156" rx="20" fill="${PAPER}"/>${words(170, 158, 84, '42?')}</g>
    <circle cx="410" cy="150" r="78" fill="${TOMATO}"/><circle cx="410" cy="150" r="66" fill="none" stroke="${PAPER}" stroke-width="20" stroke-dasharray="26 26"/><circle cx="410" cy="150" r="48" fill="${PAPER}"/>${eyes(410, 142, 17)}<path d="M392 172q18 14 36 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><ellipse cx="410" cy="236" rx="78" ry="16" fill="${SKY}"/><ellipse cx="410" cy="250" rx="78" ry="16" fill="${MINT}"/>`,
  skulls: `<g transform="rotate(-10 150 140)"><circle cx="150" cy="140" r="84" fill="${PAPER}"/><circle cx="150" cy="140" r="76" fill="${MINT}"/><g fill="${PINK}">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="150" cy="98" rx="24" ry="31" transform="rotate(${a} 150 140)"/>`).join('')}</g><circle cx="150" cy="140" r="25" fill="${SUN}"/></g>
    <circle cx="420" cy="140" r="96" fill="${TOMATO}"/><circle cx="420" cy="140" r="88" fill="${INK}"/><path d="M420 74c44 0 66 29 66 63 0 22-10 34-24 41v26h-84v-26c-14-7-24-19-24-41 0-34 22-63 66-63z" fill="${PAPER}"/>${eyes(420, 138, 20)}<path d="M420 160l9 16h-18zM406 186v18M420 186v18M434 186v18" fill="${INK}" stroke="${INK}" stroke-width="5"/>`,
  hire: `<g transform="rotate(-6 170 140)"><rect x="82" y="38" width="176" height="212" rx="10" fill="${PAPER}"/><circle cx="130" cy="92" r="30" fill="${SKY}"/>${eyes(130, 90, 10)}<path d="M176 78h60M176 100h44M106 146h128M106 168h112M106 190h124" stroke="${INK}" stroke-width="9" stroke-linecap="round" opacity=".35"/><g transform="rotate(-12 180 200)"><rect x="112" y="176" width="140" height="50" rx="8" fill="${TOMATO}"/>${words(182, 213, 34, 'NO?', PAPER)}</g></g>
    <path d="M336 260q8-74 92-80 84 6 92 80z" fill="${INK}"/><path d="M410 182h36l-6 60h-24z" fill="${PAPER}"/><path d="M422 190h12l7 50-13 14-13-14z" fill="${TOMATO}"/><circle cx="428" cy="116" r="70" fill="${SUN}"/>${eyes(428, 106, 19)}<path d="M404 146h48" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M390 76l26 12M466 76l-26 12" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`,
  alibi: `${[0, 1].map((i) => `<g transform="translate(${70 + i * 250} 34)"><rect width="210" height="212" rx="6" fill="${PAPER}"/><rect x="10" y="10" width="190" height="150" fill="#b9c4cf"/><path d="M10 45h190M10 82h190M10 119h190" stroke="${INK}" stroke-width="3" opacity=".3"/><path d="M50 160v-52a55 55 0 0 1 110 0v52z" fill="${i ? PINK : MINT}"/>${eyes(105, 104, 16)}<path d="${i ? 'M88 138q17-12 34 0' : 'M90 134h30'}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><rect x="24" y="168" width="162" height="34" rx="5" fill="${INK}"/>${words(105, 195, 27, i ? 'PIZZA' : 'SOUP', SUN)}</g>`).join('')}`,
  friends: `${[[TOMATO, INK, -14, 120], ['#2f8f5f', INK, 0, 300], ['#6a4fb3', TOMATO, 14, 480]].map(([card, coat, turn, x], i) => `<g transform="translate(${x} ${i === 1 ? 128 : 146}) rotate(${turn})"><rect x="-74" y="-100" width="148" height="200" rx="14" fill="${PAPER}"/><rect x="-64" y="-90" width="128" height="180" rx="9" fill="${card}"/><path d="M-50 90q3-56 50-56t50 56z" fill="${coat}"/><circle cy="-8" r="38" fill="#f2b48c"/>${eyes(0, -12, 11)}${['<path d="M-38-32q38-44 76 0z" fill="#fff6e0"/>', '<path d="M-26-78h52v38h-52z" fill="#1d1a2f"/><path d="M-42-38h84" stroke="#1d1a2f" stroke-width="10" stroke-linecap="round"/>', '<path d="M-38-34q38-40 76 0z" fill="#1d1a2f"/><path d="M-14 14q16 8 26-4" fill="none" stroke="#1d1a2f" stroke-width="6" stroke-linecap="round"/>'][i]}</g>`).join('')}`,
  ship: `${[[60, 60], [160, 26], [520, 40], [560, 200], [40, 210]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${PAPER}"/>`).join('')}${inset(SHIP, 40, 26, 520, 218)}`,
};

export const poster = (id: GameId) => `<svg viewBox="0 0 600 270" aria-hidden="true">${ART[id]}</svg>`;
