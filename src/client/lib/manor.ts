import { ARCHES, COLUMNS, DOORS, LADDERS, ROOMS, ROUTE, type Find } from '../../games/manor/house.ts';
import type { LuckArt } from '../../games/manor/content.ts';
import type { StaffId, Trick } from '../../games/manor/view.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const GOLD = '#e0a93a';
const WOOD = '#8a5a34';
const DARK = '#5c3a24';
const SKIN = '#efc7a4';
const RED = '#c8402f';
const STEEL = '#aebccb';

const svg = (w: number, h: number, art: string) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${art}</svg>`;
const shape = (d: string, fill: string, width = 3) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"/>`;
const flat = (d: string, fill: string, opacity = 1) => `<path d="${d}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const line = (d: string, stroke = INK, width = 3) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, fill: string, width = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ''}/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, width = 3) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ''}/>`;
const box = (x: number, y: number, w: number, h: number, fill: string, r = 3, width = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ''}/>`;
const at = (x: number, y: number, art: string, size = 1, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})">${art}</g>`;
const times = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');

/** The size of a room inside the house. */
export const ROOM_W = 320;
export const ROOM_H = 235;
/** Where people stand. */
export const FLOOR_Y = 220;
export const HOUSE_W = ROOM_W * COLUMNS;
export const HOUSE_H = ROOM_H * 3;
export const roomX = (room: number) => (room % COLUMNS) * ROOM_W;
export const roomY = (room: number) => Math.floor(room / COLUMNS) * ROOM_H;
/** The ladders are close to a side wall, at the same place in both rooms. */
export const ladderX = (room: number) => (room % COLUMNS < 2 ? 44 : ROOM_W - 44);
export const numberOf = (room: number) => ROUTE.indexOf(room) + 1;

const window = (x: number, y: number, w = 52, h = 84) => box(x, y, w, h, '#22305c', 4, 4) + flat(`M${x + 8} ${y + h - 8}l${w - 22} ${-h + 22}h6l${-w + 22} ${h - 22}z`, '#fff', 0.16) + line(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}`, INK, 3);
const frame = (x: number, y: number, w: number, h: number, inside: string) => box(x, y, w, h, GOLD, 3) + box(x + 6, y + 6, w - 12, h - 12, '#5a4a6e', 1, 2) + inside;
const wallpaper = (fill: string, mark: string, draw: (x: number, y: number) => string) =>
  flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, fill) + `<g fill="${mark}" stroke="${mark}" opacity=".5">${times(40, (i) => draw((i % 8) * 42 + 14 + (Math.floor(i / 8) % 2) * 20, Math.floor(i / 8) * 42 + 24))}</g>`;
const panel = (fill: string) => flat(`M0 168h${ROOM_W}v60H0z`, fill) + times(7, (i) => `<rect x="${8 + i * 46}" y="178" width="34" height="34" fill="#000" opacity=".13"/>`) + flat(`M0 164h${ROOM_W}v7H0z`, '#000', 0.28);
const clover = '<path d="M50 52C28 60 14 44 24 34s24 0 26 18C44 32 34 14 50 10s20 14 0 42c18-20 34-28 40-14S72 60 50 52z" fill="#3fc26b" stroke="#1d1a2f" stroke-width="4" stroke-linejoin="round"/><path d="M50 52c20-2 36 8 30 20s-26 2-30-20c2 20 4 30-6 40" fill="#3fc26b" stroke="#1d1a2f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>';

const ROOM_ART = [
  // Observatory
  `${flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, '#3a4a86')}${panel('#2b3566')}<path d="M84 160V96q0-74 84-74t84 74v64z" fill="#131a3e" stroke="${GOLD}" stroke-width="7"/>${line('M168 22v138M84 100h168', GOLD, 3)}
    <g fill="#ffe9a8">${[[104, 82], [128, 50], [150, 130], [186, 54], [226, 76], [206, 126], [120, 126], [240, 140], [196, 88]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 2.2 : 3.6}"/>`).join('')}</g><path d="M222 104a17 17 0 1 0 12 28 21 21 0 0 1-12-28z" fill="#ffe9a8"/>
    ${line('M176 150l-26 70M184 150l26 70M180 150v70', DARK, 7)}${at(180, 140, `${shape('M-64 -13h84v26h-84z', GOLD)}${shape('M20 -18h50v36H20z', '#c9812c')}${shape('M-84 -8h20v16h-20z', '#c9812c')}${oval(70, 0, 7, 18, '#8fd0ff')}`, 1, -28)}
    ${line('M276 220v-26M258 220h36', DARK, 6)}${dot(276, 172, 24, '#4f9bd6')}${flat('M262 158q12-8 18 2t-8 16-14-6zM282 176q10-2 10 6t-10 6z', '#7ec46a')}`,
  // Bedroom
  `${wallpaper('#a8596e', '#c98395', (x, y) => `<path d="M${x} ${y}q6-10 12 0-6 10-12 0z"/>`)}${panel('#7a3b50')}${window(24, 62, 48, 80)}${flat('M16 56h22q-2 60-18 92zM58 56h22q2 60 12 92-26-20-34-92z', '#e8c9d2')}
    ${shape('M112 60h12v160h-12zM286 60h12v160h-12z', WOOD)}${shape('M104 50h202v16H104z', DARK)}${flat('M108 66h194q-4 24-24 26-8-12-22 0-14-12-26 0-14-12-26 0-14-12-26 0-14-12-26 0-26 0-44-26z', '#5b2f6e')}
    ${shape('M122 128q80-46 164 0v30H122z', WOOD)}${shape('M126 152h60v24h-60z', PAPER)}${shape('M122 172q84-20 166 0v36H122z', '#6f8fd0')}${line('M150 172v32M184 168v38M218 168v38M252 170v36', '#4b69a8', 4)}${shape('M120 204h170v12H120z', DARK)}`,
  // Bathroom
  `${flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, '#8cc7cf')}<g stroke="#6fafb8" stroke-width="2.5">${times(8, (i) => `<path d="M${i * 42} 0v235"/>`)}${times(6, (i) => `<path d="M0 ${i * 42}h320"/>`)}</g>${flat(`M0 168h${ROOM_W}v7H0z`, '#3f7f8a')}
    ${oval(64, 100, 28, 38, GOLD)}${oval(64, 100, 20, 30, '#d9f2f7', 2)}${flat('M54 112l18-34 5 4-18 34z', '#fff', 0.8)}${shape('M36 160h56l-8 22H44z', '#fff')}${line('M64 182v38', '#e9eef2', 10)}${line('M64 160v-10h10', '#8895a3', 5)}
    ${shape('M126 146h166q0 60-34 62h-98q-34-2-34-62z', '#fff')}${shape('M118 138h182v12H118z', '#fff')}${line('M152 208l-8 12M268 208l8 12', GOLD, 8)}<g fill="#f2fbff" stroke="${INK}" stroke-width="2.5">${[[150, 132, 14], [176, 122, 18], [206, 130, 15], [232, 120, 17], [258, 131, 14]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    ${line('M286 138V74h-34', '#8895a3', 6)}${shape('M236 72h28l6 10h-40z', '#8895a3')}`,
  // Trophy Room
  `${wallpaper('#4c6b4a', '#6d8f66', (x, y) => `<path d="M${x} ${y}h9v9h-9z" transform="rotate(45 ${x} ${y})"/>`)}${panel('#4a2f22')}
    ${at(162, 92, `${shape('M-28 -34h56l8 40-36 34-36-34z', WOOD)}${shape('M-16 -8C-60 -14 -72 -34 -66 -60q8 14 18 16-2-16 6-26 2 22 14 26 2-16 10-20 0 24 8 42zM16 -8C60 -14 72 -34 66 -60q-8 14-18 16 2-16-6-26-2 22-14 26-2-16-10-20 0 24-8 42z', '#d8b98a')}${shape('M-20 -14q20-14 40 0l-4 30q2 26-16 26t-16-26z', '#7a4e2f')}${dot(-9, 0, 5, '#fff', 2)}${dot(9, 2, 5, '#fff', 2)}${dot(-8, 1, 2, INK, 0)}${dot(8, 3, 2, INK, 0)}${oval(0, 30, 13, 9, '#5a3620', 2)}`)}
    ${at(66, 220, `${shape('M-30 0q-10-60 0-84-14-18 2-26 8-4 12 4 16-6 32 0 6-8 14-4 14 10 0 26 12 26 0 84z', '#6e452a')}${dot(-6, -88, 4, '#fff', 1.5)}${dot(14, -88, 4, '#fff', 1.5)}${oval(4, -76, 10, 8, '#c79a6b', 2)}${line('M-3 -74q7 6 14 0M-34 -58l-14-16M40 -58l14-16', INK, 3)}`)}
    ${shape('M196 176h84v44h-84z', DARK)}${at(238, 176, `${shape('M-18 -52h36q0 34-18 36t-18-36z', GOLD)}${line('M-18 -46q-16 2-12 14t16 8M18 -46q16 2 12 14t-16 8M0 -16v10', GOLD, 5)}${shape('M-14 -6h28v6h-28z', GOLD)}`)}`,
  // Library
  `${flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, '#5d3b2b')}${[14, 74, 134].map((y, r) => `<rect x="86" y="${y}" width="226" height="52" fill="#2f1c18"/>${times(15, (i) => {
    const [w, h] = [10 + ((i * 7 + r * 5) % 4), 34 + ((i * 11 + r * 3) % 13)];
    return `<rect x="${90 + i * 14.6}" y="${y + 52 - h}" width="${w}" height="${h}" rx="1.5" fill="${['#c8402f', '#e0a93a', '#3f8f86', '#5b78b8', '#a06fb0', '#d9c9a0'][(i * 5 + r * 2) % 6]}"/>`;
  })}<rect x="82" y="${y + 52}" width="234" height="8" fill="${WOOD}"/>`).join('')}
    ${flat(`M0 194h${ROOM_W}v41H0z`, '#432a20')}${at(212, 220, `${shape('M-42 0v-52q-2-52 42-52t42 52V0z', '#8d2f3a')}${shape('M-54 -4v-34q0-14 14-14t14 14v14h52v-14q0-14 14-14t14 14v34z', '#b0424c')}${dot(-14, -76, 3, INK, 0)}${dot(14, -76, 3, INK, 0)}${dot(0, -60, 3, INK, 0)}`)}`,
  // Gallery
  `${wallpaper('#8c3340', '#ab4b56', (x, y) => `<path d="M${x} ${y - 8}l7 8-7 8-7-8z"/>`)}${panel('#4d1f2b')}
    ${frame(84, 50, 70, 88, `${shape('M96 128q2-26 23-26t23 26z', '#2f5b57', 2)}${oval(119, 86, 13, 16, SKIN, 2)}${line('M108 92q11 8 22 0', PAPER, 5)}${line('M113 83h2M124 83h2', INK, 3)}${flat('M105 78q14-22 28 0-14-7-28 0z', '#d8d8d8')}`)}
    ${frame(176, 62, 78, 58, `${flat('M184 108l18-24 14 14 12-18 18 28z', '#7fae7a')}${dot(232, 78, 6, '#ffd97a', 0)}`)}
    ${at(286, 220, `${line('M-34 0v-150', '#7b5a3a', 5)}${shape('M-42 -146l8-26 8 26z', STEEL)}${shape('M-22 -76h40l6 76h-20l-6-40-4 40h-22z', STEEL)}${shape('M-26 -112q24-12 48 0l-4 42h-40z', '#c3cedb')}${shape('M-18 -140q16-20 32 0v24h-32z', STEEL)}${line('M-12 -130h20M-12 -123h20', INK, 3)}${flat('M-4 -152q-4-20 14-20-6 8-4 20z', RED)}`)}`,
  // Ballroom
  `${flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, '#d6b27a')}${flat(`M0 172h${ROOM_W}v63H0z`, '#a87842')}${times(8, (i) => flat(`M${i * 46 - 20} 235l26-63h22l-14 63z`, '#c4945a', 0.6))}
    ${[22, 252].map((x) => `<path d="M${x} 166V80q0-26 24-26t24 26v86z" fill="#22305c" stroke="${INK}" stroke-width="4"/>${line(`M${x + 24} 54v112M${x} 104h48`)}${shape(`M${x - 10} 48h18q4 70-10 122h-8zM${x + 58} 48h-18q-4 70 10 122h8z`, '#a8323f')}`).join('')}
    ${line('M160 0v28', GOLD, 5)}${shape('M112 48q48 40 96 0l-14 24q-34 18-68 0z', GOLD)}${[112, 136, 160, 184, 208].map((x, i) => `${box(x - 4, [30, 40, 46, 40, 30][i], 8, 18, PAPER, 1, 2)}<path class="manor-flame" d="M${x} ${[14, 24, 30, 24, 14][i]}q8 10 0 15-8-5 0-15z" fill="#ffb52e"/>`).join('')}<g fill="#dff6ff" stroke="${INK}" stroke-width="1.5">${times(7, (i) => `<path d="M${126 + i * 11.4} ${74 + (i % 2) * 5}l4 8-4 6-4-6z"/>`)}</g>
    ${at(160, 220, `${shape('M-58 -56q-2-44 40-44 20 0 26 18 8 12 34 10 18 0 18 16z', INK)}${shape('M-62 -56h124v18H-62z', '#2f2a45')}${box(-54, -52, 108, 9, PAPER, 0, 2)}${times(10, (i) => box(-48 + i * 10, -52, 5, 6, INK, 0, 0))}${line('M-50 -38V0M50 -38V0M0 -38v20', INK, 7)}`)}`,
  // Dining Room
  `${wallpaper('#3f6e78', '#5f929b', (x, y) => `<circle cx="${x}" cy="${y}" r="5"/>`)}${panel('#2b4a55')}
    ${frame(104, 44, 96, 58, `${oval(152, 78, 28, 12, '#dfe7ee', 2)}${shape('M132 76q4-20 22-18t20 18z', '#c77b3a', 2)}${dot(180, 68, 6, PAPER, 2)}`)}${window(222, 48, 44, 74)}
    ${[34, 238].map((x) => `${shape(`M${x} 116h44v60h-44z`, WOOD)}${line(`M${x + 12} 126v40M${x + 22} 126v40M${x + 32} 126v40`, DARK, 4)}`).join('')}${shape('M18 158h284v14H18z', PAPER)}${flat('M22 172h276v16q-14 12-28 0-14 12-28 0-14 12-28 0-14 12-28 0-14 12-28 0-14 12-28 0-14 12-28 0-14 12-28 0-14 12-28 0-14 12-24 0z', '#efe2c4')}${line('M52 184v36M268 184v36', DARK, 9)}
    ${line('M160 156v-30M138 132q0 14 22 14t22-14', GOLD, 5)}${[138, 160, 182].map((x, i) => `${box(x - 4, i === 1 ? 108 : 114, 8, 18, '#fff', 1, 2)}<path class="manor-flame" d="M${x} ${i === 1 ? 92 : 98}q8 10 0 15-8-5 0-15z" fill="#ffb52e"/>`).join('')}${oval(92, 154, 26, 8, STEEL)}${shape('M70 150q22-34 44 0z', '#cfd9e3')}${dot(92, 131, 4, GOLD, 2)}${oval(226, 154, 22, 7, '#fff')}${dot(222, 145, 9, RED, 2)}${dot(236, 147, 7, '#7ec46a', 2)}`,
  // Cellar
  `${flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, '#4c4a5e')}<g fill="none" stroke="#3a384a" stroke-width="4">${times(6, (r) => `<path d="M0 ${r * 38 + 10}h320"/>${times(6, (i) => `<path d="M${i * 62 + (r % 2) * 31} ${r * 38 + 10}v38"/>`)}`)}</g>${line('M320 0q-50 6-60 50M320 0q-22 26-18 60M320 0q-40 34-46 46 26-2 34 6', '#b9b6c9', 2)}
    ${at(214, 178, `${dot(0, 0, 42, WOOD)}${dot(0, 0, 32, '#a26c3f', 3)}${line('M-11 -30v60M11 -30v60', DARK, 3)}${shape('M-5 20h10v12h12v7H-5z', GOLD, 2)}`)}${at(136, 178, `${dot(0, 0, 42, WOOD)}${dot(0, 0, 32, '#a26c3f', 3)}${line('M-11 -30v60M11 -30v60', DARK, 3)}`)}${at(176, 112, `${dot(0, 0, 38, WOOD)}${dot(0, 0, 29, '#a26c3f', 3)}${line('M-10 -26v52M10 -26v52', DARK, 3)}`)}
    ${shape('M264 104h48v116h-48z', DARK)}${times(6, (i) => dot(277 + (i % 2) * 22, 122 + Math.floor(i / 2) * 36, 9, ['#3f7a4a', '#7a2f3f'][i % 2], 2.5))}${line('M96 60v24', INK, 3)}${shape('M84 84h24l4 26H80z', '#ffd97a')}`,
  // Laboratory
  `${flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, '#56707a')}<g fill="none" stroke="#475f69" stroke-width="4">${times(5, (r) => `<path d="M0 ${r * 46 + 20}h320"/>${times(5, (i) => `<path d="M${i * 74 + (r % 2) * 37} ${r * 46 + 20}v46"/>`)}`)}</g>
    ${shape('M96 70h110v9H96z', WOOD)}${[108, 134, 160, 184].map((x, i) => shape(`M${x} 70v-${20 + (i % 2) * 8}h14v${20 + (i % 2) * 8}z`, ['#7ee06a', '#ff8fb8', '#ffc63a', '#8fd0ff'][i])).join('')}
    ${shape('M90 162h150v12H90z', WOOD)}${line('M102 174v46M228 174v46', DARK, 9)}${shape('M112 162l16-26v-18h14v18l16 26z', '#7ee06a')}${line('M124 116h22', INK, 4)}<g fill="#c9ffb8" class="manor-bubbles"><circle cx="135" cy="106" r="6"/><circle cx="146" cy="92" r="4"/><circle cx="128" cy="84" r="5"/></g>${shape('M184 162q-10-30 14-34v-12h12v12q24 4 14 34z', '#b66bf0')}${line('M204 116q0-16 18-14t18 60', STEEL, 5)}
    ${line('M280 220v-90', '#8a4a2a', 16)}${times(5, (i) => line(`M268 ${142 + i * 16}h24`, '#e08a4a', 5))}${dot(280, 112, 20, STEEL)}${line('M260 100l-14-8 4-8-14-6M296 98l10-14-8-4 12-14', '#cfe8ff', 4)}`,
  // Kitchen
  `${flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, '#d99a55')}<g stroke="#c4853f" stroke-width="3">${times(7, (i) => `<path d="M${i * 50} 92v90"/>`)}<path d="M0 92h320M0 137h320M0 182h320"/></g>
    ${line('M40 40h150', INK, 5)}${[[60, 15], [100, 19], [146, 14]].map(([x, r]) => `${line(`M${x} 40v24`, INK, 4)}${dot(x, 64 + r, r, '#8895a3')}`).join('')}${line('M178 40v26', INK, 4)}${shape('M170 66h16v26q-8 10-16 0z', STEEL)}
    ${shape('M78 142h120v78H78z', '#3a4356')}${box(94, 170, 88, 40, '#22283a', 5)}${flat('M100 206q10-24 20-8 8-20 18-2 8-16 16 0 10-12 20 10z', '#ff8a3c')}${times(4, (i) => dot(94 + i * 28, 156, 5, PAPER, 2))}${shape('M96 142v-26h56v26z', RED)}${line('M90 116h68', INK, 5)}<g class="manor-steam">${line('M112 106q-8-10 0-20M134 104q-8-10 0-20', '#fff', 5)}</g>
    ${shape('M212 150h70v70h-70z', PAPER)}${line('M247 150v70M238 184v8M256 184v8', INK, 3)}${shape('M204 140h86v12h-86z', WOOD)}${shape('M216 140q4-24 22-22t22 22z', '#e0b06a')}${dot(274, 131, 9, '#7ec46a')}`,
  // Conservatory
  `${flat(`M0 0h${ROOM_W}v${ROOM_H}H0z`, '#26406b')}<g stroke="#cfe0ea" stroke-width="6" fill="none"><path d="M0 60Q160 -30 320 60M60 34v180M124 16v200M196 16v200M260 34v180M0 112h320"/></g>${flat('M20 100l40-60 8 4-40 60zM210 104l36-60 8 4-36 60z', '#fff', 0.14)}${flat(`M0 186h${ROOM_W}v49H0z`, '#6d7f5a')}
    ${at(84, 220, `${flat('M0 -30Q-60 -70 -66 -118 -20 -110 0 -50 2 -130 40 -150 44 -90 8 -40 50 -80 76 -72 60 -36 4 -24z', '#3f9a56')}${line('M0 -30Q-40 -70 -58 -108M2 -36Q14 -100 34 -138M6 -30q30-28 58-38', '#2b6e3d', 4)}${shape('M-26 -34h52l-8 34h-36z', '#c8693a')}`)}
    ${at(210, 220, `${line('M0 -30v-52', '#3f9a56', 8)}${shape('M-34 -112q34-40 68 0l-34 10z', '#e0507a')}${shape('M-34 -104q34 34 68 0l-34-6z', '#b8355e')}${flat('M-26 -110l5 9 6-10 6 11 7-11 6 11 7-11 6 10 6-9z', '#fff')}${dot(-10, -126, 6, '#fff', 2)}${dot(12, -126, 6, '#fff', 2)}${dot(-9, -125, 2.5, INK, 0)}${dot(11, -125, 2.5, INK, 0)}${flat('M0 -50q-28-20-36 0 18 14 36 4zM0 -46q28-20 36 0-18 14-36 4z', '#3f9a56')}${shape('M-24 -30h48l-7 30h-34z', '#4f7fb0')}`)}`,
];

const wall = (x: number, y: number) => {
  const h = ROOM_H;
  return { solid: `<rect x="${x - 8}" y="${y}" width="16" height="${h}" fill="#33243c"/>`, top: `<rect x="${x - 8}" y="${y}" width="16" height="52" fill="#33243c"/>` };
};

/** The house, cut open. With `plain`, there is only what a phone has space for. */
function house(plain: boolean) {
  const rooms = ROOM_ART.map((art, room) => `<svg x="${roomX(room)}" y="${roomY(room)}" width="${ROOM_W}" height="${ROOM_H}" viewBox="0 0 ${ROOM_W} ${ROOM_H}"><g${plain ? ' opacity=".5"' : ''}>${art}</g></svg>`).join('');
  const floors = [1, 2, 3].map((f) => `<rect x="0" y="${f * ROOM_H - 15}" width="${HOUSE_W}" height="15" fill="#33243c"/><rect x="0" y="${f * ROOM_H - 15}" width="${HOUSE_W}" height="5" fill="#a06d42"/>`).join('');
  const arches = ARCHES.map(([a, b]) => {
    const [x, y] = [roomX(b), roomY(a)];
    return `${wall(x, y).top}<path d="M${x - 34} ${y}h68v34q-6 26-26 30-8 6-16 0-20-4-26-30z" fill="#b98a3a" stroke="${INK}" stroke-width="4"/><path d="M${x - 24} ${y + 8}h48v20q-4 18-24 24-20-6-24-24z" fill="#5e3a63"/><path d="M${x - 17} ${y + 27}q17-20 34 0-17 20-34 0z" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y + 27}" r="6" fill="${INK}"/>`;
  }).join('');
  const doors = DOORS.map(([a, b]) => {
    const [x, y] = [roomX(b), roomY(a)];
    return `${wall(x, y).solid}<path d="M${x - 17} ${y + 84}h34v136h-34z" fill="#7a4a26" stroke="${INK}" stroke-width="5"/><path d="M${x - 9} ${y + 94}h18v46h-18zM${x - 9} ${y + 152}h18v56h-18z" fill="#5e371b"/><circle cx="${x + 10}" cy="${y + 148}" r="5" fill="#ffc63a"/>`;
  }).join('');
  const ladders = LADDERS.map(([up, down]) => {
    const x = roomX(down) + ladderX(down);
    const [top, end] = [roomY(down) - 26, roomY(down) + FLOOR_Y];
    return `<rect x="${x - 25}" y="${roomY(up) + FLOOR_Y - 2}" width="50" height="17" fill="#120d1e"/><path d="M${x - 17} ${top}V${end}M${x + 17} ${top}V${end}" stroke="${INK}" stroke-width="11"/><path d="M${x - 17} ${top}V${end}M${x + 17} ${top}V${end}" stroke="#d9a35c" stroke-width="6"/><path d="${times(11, (i) => `M${x - 17} ${top + 14 + i * 22}h34`)}" stroke="#d9a35c" stroke-width="6"/>`;
  }).join('');
  return `${rooms}${floors}${arches}${doors}${ladders}<path d="M0 0v${HOUSE_H}M${HOUSE_W} 0v${HOUSE_H}" stroke="#33243c" stroke-width="16"/>`;
}
export const houseArt = (plain = false) => svg(HOUSE_W, HOUSE_H, house(plain));
export const roomArt = (room: number) => svg(ROOM_W, ROOM_H, ROOM_ART[room]).replace('<svg ', '<svg preserveAspectRatio="xMidYMax slice" ');

/** The count, 120 wide and 220 high. His eyes are always almost shut. */
export const COUNT = svg(120, 220, `<g class="manor-count">
  <path d="M96 92l14 118" stroke="#6b4526" stroke-width="7" stroke-linecap="round"/><path d="M96 92q-4-14 8-14" stroke="${GOLD}" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${oval(42, 212, 18, 7, '#7a2f4a')}${oval(76, 212, 18, 7, '#7a2f4a')}${shape('M36 170h12v38H36zM68 170h12v38H68z', '#d8d2e4')}
  ${shape('M28 104q30-16 62 0l10 82q-40 16-82 0z', '#7d2338')}${shape('M52 100h14l6 86H46z', '#f0e6d2')}${line('M46 142q14 8 28 0', GOLD, 5)}${line('M56 146l-4 26M62 146l4 24', GOLD, 4)}
  ${shape('M30 108q-20 26-12 54l12-2q-2-24 10-38zM88 108q18 10 16 36l-12 2q0-14-12-22z', '#93304a')}${dot(24, 164, 8, SKIN)}${dot(98, 146, 8, SKIN)}
  <g class="manor-face">${shape('M30 62q-2-34 29-34t29 34q0 38-29 38T30 62z', SKIN)}${flat('M28 58q-12-4-8-20 10 2 12 14zM90 58q12-4 8-20-10 2-12 14z', '#f4f1ea')}${line('M28 58q-12-4-8-20 10 2 12 14M90 58q12-4 8-20-10 2-12 14')}
    ${shape('M24 34h70v7H24z', INK, 2)}${shape('M36 34V2h46v32z', INK, 2)}${flat('M36 24h46v8H36z', RED)}
    ${oval(46, 60, 7, 6, '#fff', 2)}${oval(74, 60, 7, 6, '#fff', 2)}${flat('M38 53h16v7H38zM66 53h16v7H66z', SKIN)}${dot(46, 62, 2.5, INK, 0)}${dot(74, 62, 2.5, INK, 0)}${line('M38 60h16M66 60h16', INK, 2.5)}<circle cx="74" cy="61" r="11" fill="none" stroke="${GOLD}" stroke-width="3"/>${line('M84 66q8 16 2 34', GOLD, 2)}
    ${shape('M60 62q8 12 0 15-8-2-6-7', '#e8a98a', 2)}${shape('M59 78q-10-8-20 0-8 4-14-2 4 16 22 13 8 0 12-5 4 5 12 5 18 3 22-13-6 6-14 2-10-8-20 0z', '#f4f1ea', 2.5)}${line('M54 92q5 4 10 0', INK, 2.5)}</g></g>`);

const BUTLER = svg(90, 170, `${shape('M26 116h16v46H26zM48 116h16v46H48z', '#2b2740')}${oval(32, 163, 13, 6, INK)}${oval(58, 163, 13, 6, INK)}${shape('M20 68q25-12 50 0l4 62H16z', '#2b2740')}${shape('M36 66h18l-9 40z', '#fff', 2)}${shape('M45 70l-9-5v10zM45 70l9-5v10z', INK, 1)}${line('M22 74q-12 20-4 36M68 74q16 2 16-22', '#2b2740', 11)}
  ${dot(84, 50, 6, '#fff', 2)}${oval(76, 42, 26, 5, STEEL, 2)}${shape('M66 40q10-16 20 0z', '#cfd9e3', 2)}${shape('M26 38q0-28 19-28t19 28q0 26-19 26T26 38z', SKIN)}${flat('M25 32q0-26 20-24t20 24q-8-14-20-14T25 32z', INK)}${line('M34 34h7M50 34h7M37 27l-6-2M54 27l6-2', INK, 3)}${dot(38, 39, 2.5, INK, 0)}${dot(53, 39, 2.5, INK, 0)}${line('M39 54h12', INK, 2.5)}${shape('M45 38q5 9-1 10', '#e2ab88', 2)}`);
const MAID = svg(90, 170, `${line('M80 40v122', '#8a5a34', 5)}${shape('M68 138h24l4 26H64z', '#e0b85a', 2)}${line('M34 140v20M54 140v20', PAPER, 8)}${oval(31, 163, 11, 6, INK)}${oval(57, 163, 11, 6, INK)}${shape('M28 70q16-8 32 0l16 76H12z', '#33415e')}${shape('M34 84h20l10 54H24z', '#fff', 2)}${line('M28 76q-14 16-6 34M60 76q14 4 18 22', '#33415e', 10)}${dot(80, 100, 6, SKIN, 2)}
  ${dot(44, 18, 13, '#a9a3b5')}${shape('M24 42q0-26 20-26t20 26q0 24-20 24T24 42z', SKIN)}${flat('M23 40q2-26 21-26t21 26q-8-12-21-12T23 40z', '#a9a3b5')}${shape('M24 26q4-12 8-6 4-10 12-6 8-4 12 6 4-6 8 6-20-8-40 0z', '#fff', 2)}${dot(36, 42, 7, '#fff', 2)}${dot(53, 42, 7, '#fff', 2)}${dot(37, 43, 2.5, INK, 0)}${dot(52, 43, 2.5, INK, 0)}${line('M38 57q6-4 12 0', INK, 2.5)}`);
export const staffArt: Record<StaffId, string> = { butler: BUTLER, maid: MAID };

/** A tired angel. She has had enough of him. */
export const ANGEL = svg(100, 100, `${shape('M36 56Q4 30 6 66q2 18 32 10zM64 56q32-26 30 10-2 18-32 10z', '#fff')}${shape('M34 60q16-8 32 0l8 34H26z', '#dcefff')}${dot(50, 42, 19, SKIN)}${flat('M31 38q2-20 19-18t19 18q-10-10-19-9t-19 9z', '#ffd35c')}<ellipse cx="50" cy="12" rx="17" ry="5" fill="none" stroke="#ffc63a" stroke-width="5"/>${line('M40 42h7M53 42h7M39 36l8 2M61 36l-8 2M44 53q6-4 12 0', INK, 3)}`);
/** What is left of him, on his way up. */
export const GHOST = svg(120, 170, `${shape('M34 76Q-6 40 2 96q4 24 36 12zM86 76q40-36 32 20-4 24-36 12z', '#fff')}<g opacity=".92">${shape('M28 70q0-34 32-34t32 34v82l-12-9-10 11-10-11-10 11-10-11-12 9z', '#e4f1fb')}</g><ellipse cx="60" cy="8" rx="22" ry="6" fill="none" stroke="#ffc63a" stroke-width="6"/>${shape('M34 40h52v6H34zM42 40V18h36v22z', INK, 2)}${line('M44 66h10M66 66h10', INK, 3)}<circle cx="71" cy="67" r="10" fill="none" stroke="${GOLD}" stroke-width="3"/>${shape('M60 84q-8-6-16 0-6 3-11-1 3 12 17 10 6 0 10-4 4 4 10 4 14 2 17-10-5 4-11 1-8-6-16 0z', '#fff', 2)}${line('M46 106l-4 24 18 0 6-26', GOLD, 4)}${line('M48 128l6-22M54 129l5-23', GOLD, 2)}`);

export const CLOVER = svg(100, 100, clover);
export const findArt: Record<Find, string> = {
  luck: CLOVER,
  weapon: svg(100, 100, `${dot(44, 60, 32, '#3a3560', 5)}${shape('M58 22l18 14-10 12-18-14z', '#6b6594', 4)}${line('M70 28q10-20 22-8', '#d9b98c', 6)}<path d="M92 6l3 9 8-3-4 8 7 5-9 2-1 9-6-7-8 4 4-8-7-6 9-1z" fill="#ffc63a" stroke="${INK}" stroke-width="2.5"/><path d="M26 54q4-14 16-16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/>`),
  trick: svg(100, 100, `${line('M46 52L86 88M72 76l10-10M62 66l8-8', INK, 17)}${line('M46 52L86 88M72 76l10-10M62 66l8-8', GOLD, 9)}<circle cx="34" cy="38" r="20" fill="none" stroke="${INK}" stroke-width="19"/><circle cx="34" cy="38" r="20" fill="none" stroke="${GOLD}" stroke-width="11"/>`),
};
export const trickArt: Record<Trick, string> = {
  passage: svg(100, 100, `${box(10, 8, 80, 86, DARK, 3, 4)}${times(3, (r) => `${box(16, 14 + r * 26, 68, 22, '#2f1c18', 1, 0)}${times(7, (i) => `<rect x="${18 + i * 9.4}" y="${18 + r * 26}" width="7" height="18" fill="${['#c8402f', '#e0a93a', '#3f8f86', '#5b78b8'][(i + r) % 4]}"/>`)}`)}${shape('M44 14l32 10v70H44z', '#0f0b1a')}${dot(56, 54, 4, '#ffe06a', 0)}${dot(68, 54, 4, '#ffe06a', 0)}`),
  dark: svg(100, 100, `${shape('M24 42q0-32 26-32t26 32q0 14-12 24v10H36V66Q24 56 24 42z', '#6d7488', 4)}${line('M42 62l-6-18 10 6 4-10 4 10 10-6-6 18', INK, 4)}${shape('M36 76h28v14q-14 8-28 0z', STEEL, 4)}${line('M36 83h28', INK, 3)}${line('M12 88L88 12', RED, 9)}`),
  tea: svg(100, 100, `${line('M76 46q20-2 16 14t-22 14', INK, 13)}${line('M76 46q20-2 16 14t-22 14', '#5b8fc9', 6)}${shape('M26 60Q8 58 6 36l8-2q4 14 16 12z', '#5b8fc9', 4)}${shape('M22 54q4-20 28-20t28 20q4 34-14 38H36q-18-4-14-38z', '#5b8fc9', 4)}${shape('M34 36q16-12 32 0z', '#3f6fa8', 4)}${dot(50, 24, 6, GOLD, 3)}${line('M32 64q18 10 36 0', PAPER, 5)}<path d="M16 24q-6-8 0-16M30 20q-6-8 0-14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`),
};

const spark = (x: number, y: number, size = 1) => at(x, y, `<path d="M0 -14l4 9 10-3-6 8 7 7-10 1-1 10-6-8-9 5 3-10-9-5 10-3z" fill="#ffc63a" stroke="${INK}" stroke-width="2.5"/>`, size);
const bolt = (x: number, y: number, size = 1, turn = 0) => at(x, y, `<path d="M4 -20L-12 4h9l-6 18L12 -4H2z" fill="#ffe14d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`, size, turn);
const book = (x: number, y: number, w: number, fill: string, turn = 0) => at(x, y, `${box(-w / 2, -6, w, 12, fill, 2, 3)}${line(`M${-w / 2 + 8} -5v10M${w / 2 - 8} -5v10`, GOLD, 2.5)}`, 1, turn);

const WEAPON_ART: Record<string, string> = {
  push: `${shape('M6 40h30v28H6z', '#5b3f8a')}${shape('M34 38h26l26-6q8 0 6 7l-22 6 22 2q6 4 0 8l-22 1 18 4q4 5-1 8l-20 0 12 5q2 6-4 6-24 2-42-6z', SKIN)}${line('M94 20l4-8M98 50h8M94 82l5 7')}`,
  telescope: `${line('M44 66L30 96M52 66l14 30', DARK, 7)}${at(42, 58, `${shape('M-34 -9h44v18h-44z', GOLD)}${shape('M10 -13h14v26H10z', '#c9812c')}`, 1, -24)}<path d="M64 46l4 7 4-11 4 8 4-11" stroke="${STEEL}" stroke-width="4" fill="none"/>${at(84, 28, `${shape('M-14 -8q2-14 18-12 16 2 12 16t-18 12q-14-2-12-16z', RED)}${line('M-12 4q6-6 14-2', INK, 3)}`)}`,
  meteor: `${flat('M96 4L52 34 70 54z', '#ffb52e')}${flat('M96 4L60 38l8 10z', '#fff0a8')}${shape('M18 48q6-20 28-16t24 26-14 30-34 0-4-40z', '#7b6a78', 4)}${oval(34, 56, 7, 5, '#5a4c58', 2)}${oval(54, 74, 8, 6, '#5a4c58', 2)}${dot(42, 82, 3, '#5a4c58', 2)}${dot(48, 52, 6, '#fff', 2)}${dot(62, 58, 5, '#fff', 2)}${dot(49, 53, 2.4, INK, 0)}${dot(61, 59, 2.4, INK, 0)}`,
  pillow: `${shape('M12 30q38 8 76 0-8 26 0 52-38-8-76 0 8-26 0-52z', '#cfe0f5', 4)}${shape('M36 24h22v12H36zM58 22h20v12H58z', '#b8573a')}${line('M20 38l10 6M80 38l-10 6M20 74l10-6M80 74l-10-6')}${flat('M8 14q8-6 14 2-8 6-14-2zM84 10q8 0 8 8-8 0-8-8z', '#fff')}`,
  bed: `${shape('M10 26q40-22 80 0v18H10z', WOOD, 4)}${shape('M14 44h72v8H14z', '#fff')}<g fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"><path d="M16 52l6 12 6-12 6 12 6-12 6 12 6-12 6 12 6-12 6 12 6-12 6 12 5-12z"/><path d="M16 80l6-10 6 10 6-10 6 10 6-10 6 10 6-10 6 10 6-10 6 10 6-10 5 10z"/></g>${shape('M12 80h76v12H12z', '#6f8fd0', 4)}${dot(34, 32, 6, '#fff', 2)}${dot(66, 32, 6, '#fff', 2)}${dot(35, 34, 2.5, INK, 0)}${dot(65, 34, 2.5, INK, 0)}`,
  blanket: `${shape('M12 34q38-16 76 0v44l-8-6-10 8-10-8-10 8-10-8-10 8-10-8-8 6z', '#d0647a', 4)}${line('M20 44q30-12 60 0M20 58q30-12 60 0', '#f3b6c2', 5)}${flat('M22 84q5 8 0 11-6-3 0-11zM52 86q5 8 0 11-6-3 0-11zM78 84q5 8 0 11-6-3 0-11z', '#5cb8ff')}${bolt(30, 22, 0.8, -14)}${bolt(68, 20, 0.9, 16)}`,
  duck: `${shape('M14 62q4 28 40 28t36-34q-14 8-26 0 10-16-2-30t-28-4q-12 8-8 24l-16 4 12 8q-6 0-8 4z', '#ffd23f', 4)}${shape('M26 44L8 48l14 9z', '#ff8a3c')}${dot(42, 38, 6, '#fff', 2)}${dot(41, 39, 2.6, INK, 0)}${line('M52 68q14 10 26-2', '#c99a12', 4)}${bolt(82, 26, 1.1, 14)}${bolt(66, 12, 0.7, -10)}`,
  soap: `${at(50, 60, `${shape('M-34 -14q34-12 68 0v24q-34 12-68 0z', '#ff9fc4', 4)}${line('M-16 -4q16-6 32 0', '#fff', 5)}`, 1, -10)}<g fill="#e4f6ff" stroke="${INK}" stroke-width="2.5"><circle cx="24" cy="32" r="10"/><circle cx="44" cy="20" r="7"/><circle cx="78" cy="30" r="12"/><circle cx="62" cy="14" r="5"/></g>${line('M16 88h34M60 92h26', '#8fd0ff', 5)}`,
  moose: at(50, 60, `${shape('M-12 -10C-44 -14 -52 -32 -46 -52q6 12 14 12-2-12 4-20 2 16 10 20 2-12 8-14 0 20 4 38zM12 -10C44 -14 52 -32 46 -52q-6 12-14 12 2-12-4-20-2 16-10 20-2-12-8-14 0 20-4 38z', '#d8b98a')}${shape('M-18 -14q18-12 36 0l-4 26q2 26-14 26t-14-26z', '#7a4e2f')}${dot(-8, 0, 6, '#fff', 2)}${dot(8, 0, 6, '#fff', 2)}${dot(-6, 2, 2.4, INK, 0)}${dot(6, 2, 2.4, INK, 0)}${oval(0, 27, 12, 9, '#5a3620', 2)}${line('M-26 34q-8 4-6 8M26 34q8 4 6 8')}`),
  bear: `<path d="M50 66l-14 6 28 5-28 6 28 5-28 6" stroke="${STEEL}" stroke-width="6" fill="none" stroke-linejoin="round"/>${shape('M26 62Q18 30 28 24 22 8 36 10q4 0 6 5 8-3 16 0 2-5 6-5 14-2 8 14 10 6 2 38z', '#7a4e2f', 4)}${shape('M28 44L8 30l4 18 14 10zM72 44l20-14-4 18-14 10z', '#7a4e2f')}${dot(42, 30, 4, '#fff', 1.5)}${dot(58, 30, 4, '#fff', 1.5)}${oval(50, 42, 12, 9, '#d3a878', 2)}${flat('M43 44h14l-3 6h-8z', '#fff')}${oval(50, 37, 4, 3, INK, 0)}`,
  books: `${book(50, 88, 76, '#5b78b8')}${book(48, 74, 68, RED, 2)}${book(52, 60, 74, '#3f8f86', -2)}${book(47, 46, 64, '#a06fb0', 3)}${book(54, 32, 70, GOLD, -4)}${book(48, 16, 60, '#c8693a', 9)}`,
  ink: `${shape('M16 40h54q0 44-18 48H34Q16 84 16 40z', '#fff', 4)}${line('M70 48q22-2 16 14t-22 10', INK, 5)}${oval(43, 42, 27, 7, '#2a2560')}${shape('M26 56h34v16H26z', PAPER, 2)}<text x="43" y="69" font-family="Chango" font-size="13" text-anchor="middle" fill="${INK}">TEA?</text>${line('M32 28q-6-8 0-16M46 28q-6-8 0-16', '#6a5fc0', 5)}${oval(43, 91, 36, 5, '#fff')}`,
  chair: `${flat('M28 76q-8 14 2 22 2-8 6-10 2 8 6 10 8-10 2-22zM60 76q-8 14 2 22 2-8 6-10 2 8 6 10 8-10 2-22z', '#ff8a3c')}${shape('M26 62V30q0-22 24-22t24 22v32z', '#8d2f3a', 4)}${shape('M14 70V48q0-10 10-10t10 10v8h32v-8q0-10 10-10t10 10v22z', '#b0424c', 4)}${box(24, 68, 16, 12, STEEL)}${box(60, 68, 16, 12, STEEL)}${dot(42, 26, 2.5, INK, 0)}${dot(58, 26, 2.5, INK, 0)}${dot(50, 38, 2.5, INK, 0)}`,
  armour: at(52, 98, `${shape('M-18 -40h34l6 40H4l-5-24-4 24h-18z', STEEL)}${shape('M-24 -66q22-12 44 0l-4 28h-34z', '#c3cedb')}${line('M-24 -62l-14 22M20 -62l16 14', INK, 11)}${line('M-24 -62l-14 22M20 -62l16 14', STEEL, 6)}${shape('M-16 -88q14-16 28 0v20h-28z', STEEL)}${line('M-11 -80h18M-11 -74h18', INK, 3)}${flat('M-4 -96q-4-14 12-14-6 6-4 14z', RED)}${line('M-40 -10q-8-8-4-16M34 -8q8-8 4-16', INK, 3)}`, 0.9, 10),
  portrait: `${dot(50, 8, 4, STEEL, 2)}${line('M50 10L24 30M50 10l26 20')}${at(50, 60, `${box(-36, -34, 72, 68, GOLD, 3, 4)}${box(-27, -25, 54, 50, '#5a4a6e', 1, 2)}${shape('M-20 25q2-20 20-20t20 20z', '#2f5b57', 2)}${oval(0, -6, 11, 13, SKIN, 2)}${line('M-10 0q10 7 20 0', PAPER, 5)}${line('M-6 -9h3M4 -9h3', INK, 3)}`, 1, 7)}`,
  piano: `${line('M50 24V0', '#c79a63', 6)}${line('M50 14L18 38M50 14l32 24', '#c79a63', 4)}${shape('M12 58q-2-30 30-28 16 0 20 12 6 8 26 6v10z', INK)}${shape('M8 58h84v14H8z', '#2f2a45')}${box(14, 60, 72, 8, PAPER, 0, 1.5)}${times(8, (i) => box(18 + i * 8.6, 60, 4, 5, INK, 0, 0))}${line('M18 72v20M82 72v20M50 72v14', INK, 6)}`,
  chandelier: `${line('M50 0v30', '#c79a63', 5)}${shape('M14 46q36 28 72 0l-10 22q-26 14-52 0z', GOLD)}${[14, 32, 50, 68, 86].map((x, i) => `${box(x - 3, [30, 36, 40, 36, 30][i], 6, 14, PAPER, 1, 2)}<path d="M${x} ${[18, 24, 28, 24, 18][i]}q6 7 0 11-6-4 0-11z" fill="#ffb52e"/>`).join('')}<g fill="#dff6ff" stroke="${INK}" stroke-width="1.5">${times(5, (i) => `<path d="M${30 + i * 10} 74l4 8-4 7-4-7z"/>`)}</g>${at(66, 12, `${line('M-12 -6L12 6M-12 6L12 -6', STEEL, 5)}<circle cx="18" cy="8" r="6" fill="none" stroke="${RED}" stroke-width="4"/><circle cx="18" cy="-8" r="6" fill="none" stroke="${RED}" stroke-width="4"/>`)}`,
  marbles: [[24, 74, 14, '#5cb8ff'], [52, 80, 13, RED], [78, 74, 14, '#3fc26b'], [38, 52, 12, '#ffc63a'], [66, 52, 13, '#b66bf0'], [50, 28, 11, '#ff8fb8'], [86, 46, 8, PAPER], [14, 48, 8, '#ff8a3c']].map(([x, y, r, fill]) => `${dot(x as number, y as number, r as number, fill as string)}${line(`M${(x as number) - (r as number) * 0.5} ${y}q${(r as number) * 0.5} ${-(r as number) * 0.8} ${r} 0`, '#fff', 3)}`).join(''),
  soup: `${shape('M10 50h80q0 38-28 40H38Q10 88 10 50z', '#e9eef2', 4)}${oval(50, 50, 40, 10, '#ff7a3c', 4)}${dot(36, 49, 5, '#ffc63a', 2)}${dot(60, 51, 5, '#7ec46a', 2)}${spark(28, 26, 1)}${spark(54, 18, 1.3)}${spark(78, 28, 0.9)}${line('M22 70q28 12 56 0', '#5b8fc9', 5)}`,
  candles: `${line('M50 90V60M22 50q0 18 28 18t28-18', GOLD, 7)}${shape('M32 88h36v8H32z', GOLD)}${[22, 50, 78].map((x) => `${box(x - 8, 22, 16, 32, RED, 2)}${line(`M${x - 7} 34h14`, PAPER, 4)}${line(`M${x} 22q-4-6 2-10`, '#d9b98c', 3)}${spark(x + 3, 9, 0.55)}`).join('')}`,
  barrel: `${at(54, 54, `${shape('M-34 -24q34-14 68 0 8 24 0 48-34 14-68 0-8-24 0-48z', WOOD, 4)}${line('M-18 -30q-6 30 0 60M18 -30q6 30 0 60', '#8895a3', 6)}${line('M-34 -8h68M-34 8h68', DARK, 3)}`, 1, -16)}${line('M8 30h-6M10 54H0M14 78H4', PAPER, 5)}${line('M10 94h84', INK, 4)}`,
  cork: `${at(44, 62, `${shape('M-42 -14h38q12 0 16 8h18v12H12q-4 8-16 8h-38z', '#3f7a4a', 4)}${box(-32, -9, 22, 18, PAPER, 1, 2)}`, 1, -28)}${shape('M80 22l12-6 6 12-12 6z', '#d9a878')}${flat('M66 40q10-14 14-6 12-6 8 6 8 6-4 8-2 10-10 2-10 2-8-10z', '#fff')}${line('M70 20l-4-8M96 46l8 4')}`,
  flask: `${shape('M40 10h20v26l26 44q4 14-10 14H24q-14 0-10-14l26-44z', '#dff6ff', 4)}${flat('M31 56h38l14 26q2 9-7 9H24q-9 0-7-9z', '#7ee06a')}${line('M34 10h32', INK, 6)}<g fill="#d8ffcc" stroke="${INK}" stroke-width="2"><circle cx="38" cy="74" r="6"/><circle cx="58" cy="80" r="5"/><circle cx="54" cy="62" r="4"/></g>${flat('M42 4q-6-10 4-10t10 8', '#7ee06a')}${spark(80, 22, 0.8)}`,
  jar: `${shape('M22 26h56q8 0 8 10v46q0 12-12 12H26q-12 0-12-12V36q0-10 8-10z', '#bfe3ff', 4)}${shape('M20 12h60v14H20z', '#8895a3', 4)}${bolt(40, 58, 1.3, -8)}${bolt(64, 64, 1, 14)}${line('M24 40v34', '#fff', 5)}`,
  scone: `${oval(50, 82, 42, 9, '#fff', 4)}${shape('M20 74q-4-34 30-36t30 36q-30 12-60 0z', '#e0b06a', 4)}${flat('M24 58q26 14 52 0l2 8q-28 14-56 0z', '#7ee06a')}${flat('M30 50q20-18 40 0-20 8-40 0z', '#fff')}${at(50, 24, `${dot(0, 0, 11, '#fff')}${dot(-4, -1, 3, INK, 0)}${dot(4, -1, 3, INK, 0)}${line('M-3 6h6', INK, 2)}`)}`,
  turkey: `${shape('M12 58q-2-30 34-30 20 0 28 16l14-10q8 2 4 10l6 6q-2 8-10 4L76 66q-6 20-34 20-28 0-30-28z', '#a9d6f0', 4)}${line('M26 50q8-10 20-10', '#fff', 6)}${flat('M22 84l4 12 4-11 6 13 4-11 6 11 4-12z', '#dff3ff')}${line('M14 20l8 8M22 14l-2 14M8 30l12-2', '#dff3ff', 4)}${line('M44 64q12 2 18-8')}`,
  banana: `${shape('M44 40Q14 44 6 84q14 4 24-16-2 20 16 26 8-12 4-28 12 22 30 16 2-16-14-26 16 4 26-6-14-16-36-12z', '#ffd23f', 4)}${shape('M42 42q-2-20 6-26h12q4 14-4 26z', '#ffe58a')}${shape('M46 10h14v8H46z', '#7a5a2a')}`,
  mushrooms: `${shape('M24 58h16l4 34H20zM60 46h20l4 46H56z', PAPER)}${shape('M6 60q2-28 26-28t26 28q-26 8-52 0z', '#8d4fb0', 4)}${shape('M42 48q2-36 28-36t28 36q-28 10-56 0z', '#3fae6a', 4)}${dot(24, 46, 5, '#fff', 0)}${dot(40, 52, 4, '#fff', 0)}${dot(62, 30, 6, '#fff', 0)}${dot(82, 38, 5, '#fff', 0)}${dot(66, 66, 3, INK, 0)}${dot(75, 66, 3, INK, 0)}${line('M66 76q5-4 10 0')}`,
  bees: `${shape('M20 50h60l-4 42H24z', '#e58fb0', 4)}${shape('M14 38h72v14H14z', '#c4688c', 4)}${line('M50 52v40', PAPER, 7)}${[[22, 18, -10], [54, 12, 8], [82, 24, 14]].map(([x, y, turn]) => at(x, y, `${oval(-3, -9, 6, 8, '#dff3ff', 2)}${oval(5, -9, 6, 8, '#dff3ff', 2)}${oval(0, 0, 12, 8, '#ffc63a', 2.5)}${line('M-3 -7v14M4 -7v14', INK, 4)}`, 1, turn)).join('')}`,
};
export const weaponArt = (id: string) => svg(104, 100, WEAPON_ART[id]);

export const luckArt: Record<LuckArt, string> = {
  bird: svg(100, 100, `${shape('M20 56q4 30 34 28t30-30l12-10-16-2q-8-14-22-8-10 2-14 14-14 2-24 8z', '#8fa3bd', 4)}${shape('M40 58q18-10 28 4-10 16-28 10z', '#6b7f9c')}${shape('M88 42l12 6-12 6z', '#ff9a3c')}${dot(76, 44, 5, '#fff', 2)}${dot(77, 45, 2, INK, 0)}${line('M46 84v10M58 84v10', '#ff9a3c', 4)}${line('M10 24h14M6 38h10', PAPER, 5)}`),
  coin: svg(100, 100, `${oval(50, 52, 36, 38, GOLD, 5)}${oval(50, 52, 26, 28, '#ffd35c', 3)}<text x="50" y="67" font-family="Chango" font-size="40" text-anchor="middle" fill="#a8741a">1</text>${line('M88 14l6-8M94 26h8', PAPER, 5)}`),
  phone: svg(100, 100, `${shape('M20 62q30-16 60 0l10 28H10z', INK, 4)}${dot(50, 74, 14, PAPER)}${dot(50, 74, 5, INK, 0)}${shape('M8 46q0-20 42-20t42 20l-4 10H74l-4-10q-20-6-40 0l-4 10H12z', '#3a3560', 4)}${line('M20 16l-6-8M50 14V4M80 16l6-8', '#ffc63a', 6)}`),
  shoe: svg(100, 100, `${shape('M12 30h32l8 18 32 12q12 6 8 20H12z', '#a0522d', 4)}${shape('M10 78h84v10H10z', DARK, 4)}${line('M44 44l12-10M50 54l14-10M44 44q-14-20 2-26M56 34q20-14 26-2', PAPER, 5)}`),
  cat: svg(100, 100, `${shape('M20 88Q10 54 26 40L22 12l20 16h16l20-16-4 28q16 14 6 48z', '#3d3552', 4)}${oval(38, 48, 8, 9, '#ffe06a', 2)}${oval(62, 48, 8, 9, '#ffe06a', 2)}${line('M38 42v12M62 42v12', INK, 4)}${flat('M45 60h10l-5 6z', '#ff8fb8')}${line('M10 58l18 4M10 70l18-2M90 58l-18 4M90 70l-18-2', PAPER, 3)}${line('M80 86q18 2 14-20', '#3d3552', 9)}`),
  hat: svg(100, 100, `${at(50, 54, `${shape('M-44 20q44 14 88 0l2 8q-46 16-92 0z', INK, 4)}${shape('M-28 20v-54q28-10 56 0v54q-28 8-56 0z', '#3a3560', 4)}${flat('M-28 4q28 8 56 0v14q-28 8-56 0z', RED)}`, 1, -12)}${line('M4 92h18M10 82h10', PAPER, 5)}`),
  tea: svg(100, 100, `${shape('M16 44h58q0 42-18 44H34Q16 86 16 44z', '#fff', 4)}${line('M74 52q20-2 14 14t-20 8', INK, 5)}${oval(45, 45, 29, 7, '#b5692e')}${line('M34 30q-6-8 0-18M50 30q-6-8 0-18', '#fff', 5)}${flat('M28 62q8-8 14 0t-7 14q-7-6-7-14z', '#ff8fb8')}${oval(46, 91, 38, 5, '#fff')}`),
  door: svg(100, 100, `${box(16, 6, 58, 88, '#0f0b1a', 2, 4)}${shape('M16 6l44 12v82L16 94z', WOOD, 4)}${flat('M24 20l26 7v24l-26-4zM24 54l26 4v26l-26-6z', DARK)}${dot(53, 58, 4, GOLD, 2)}`),
  wind: svg(100, 100, line('M6 40h56q18 0 16-14T62 18M6 56h76q16 2 12 16t-18 6M6 72h38q12 2 10 12t-14 6', '#cfe8ff', 8)),
  nap: svg(100, 100, `${shape('M14 60Q20 20 56 22q30 4 38 30l-10 4q-10-10-20-12 10 20 4 34H20z', '#6f8fd0', 4)}${dot(90, 58, 8, '#fff')}${shape('M14 70h58v14H14z', '#fff', 4)}<text x="22" y="34" font-family="Chango" font-size="24" fill="#fff6e0">Z</text><text x="6" y="16" font-family="Chango" font-size="16" fill="#fff6e0">z</text>`),
  letter: svg(100, 100, `${at(50, 54, `${box(-42, -28, 84, 58, PAPER, 3, 4)}${line('M-42 -26L0 8l42-34')}${dot(0, 10, 10, RED)}`, 1, -7)}`),
  sneeze: svg(100, 100, `${shape('M58 18q30 6 28 36t-32 30-30-26l-12-4 14-10q2-28 32-26z', SKIN, 4)}${line('M50 46h12M52 38l10-4', INK, 4)}${dot(38, 66, 6, INK, 0)}<g fill="#bfe8ff"><circle cx="18" cy="72" r="6"/><circle cx="8" cy="60" r="4"/><circle cx="20" cy="88" r="5"/><circle cx="6" cy="82" r="4"/></g>`),
};

export const EYE = svg(100, 100, `${shape('M4 50Q50 -14 96 50 50 114 4 50z', '#fff', 7)}${dot(50, 50, 22, RED, 5)}${dot(50, 50, 10, INK, 0)}`);
export const EYE_SHUT = svg(100, 100, `${line('M6 42q44 44 88 0M20 60L10 74M50 68v16M80 60l10 14', INK, 15)}${line('M6 42q44 44 88 0M20 60L10 74M50 68v16M80 60l10 14', '#7ff0c4', 8)}`);
export const roomName = (room: number) => ROOMS[room].the;

export const BOOM = svg(200, 200, `<path d="M100 4l18 44 38-30-6 48 46 2-38 32 36 34-48 0 2 48-36-32-24 46-16-48-46 20 18-44-42-14 42-22-24-40 48 12z" fill="#ff8a3c" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M100 48l10 26 24-14-6 28 28 6-24 14 14 24-28-4-4 26-18-20-20 16 2-26-26-4 22-16-14-22 26 2z" fill="#ffe14d"/>`);
export const DUST = svg(300, 90, `<path d="M20 84q-22-4-14-22 8-14 24-8 2-26 28-24 8-22 34-16 14-18 38-8 22-12 38 6 26-6 36 16 26-2 30 22 20-6 26 10 6 22-16 24z" fill="#e9dcc8" opacity=".92"/>`);
export const HUNTER = svg(170, 90, `${shape('M20 66Q24 10 86 8t64 58z', '#9a7a4a', 4)}${line('M50 20q-8 22-8 46M86 8v58M122 20q8 22 8 46M26 44h120', '#6e5430', 4)}${shape('M4 78q16-20 36-14h92q20-4 34 14-26 8-40-2H44q-20 10-40 2z', '#7a5c34', 4)}${dot(86, 8, 6, '#6e5430')}`);
