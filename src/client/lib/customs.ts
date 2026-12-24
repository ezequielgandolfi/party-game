import { INFO, type Good } from '../../games/customs/view.ts';
import { h } from './dom.ts';
import './customs.css';

const INK = '#1d1a2f';
const line = (d: string, width = 3, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const eye = (x: number, y: number, r: number, dx = 0) => dot(x, y, r, '#fff') + dot(x + dx, y + r * 0.1, r * 0.5, INK);

/** Everything that fits in a suitcase, for a 100x100 box. */
export const GOODS_ART: Record<Good, string> = {
  sock: `<path d="M36 6h34v44c0 8-4 12-10 17L38 86c-9 8-24 6-28-4-4-9 1-17 9-22l17-12z" fill="#5cb8ff" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>
    <path d="M37.500 24h31v9h-31zM37.500 41h31v8l-3 5H36z" fill="#fff6e0"/><path d="M34 4h38v13H34z" fill="#f2553d" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>
    <path d="M13 64c8-1 17 9 17 23-9 4-18 0-20-7-1-7 0-12 3-16z" fill="#f2553d"/><path d="M50 73c-3-10 6-18 16-13-1 4-4 6-7 8z" fill="#f2553d"/>${line('M42 7v7M50 7v7M58 7v7M65 7v7', 2.5, '#a92c1c')}${line('M20 72l5 3M17 78l6 2', 2, '#a92c1c')}`,
  duck: `<ellipse cx="50" cy="91" rx="38" ry="5" fill="#5cb8ff" opacity=".7"/><path d="M10 60c4 2 10 2 16-2 8-5 12-8 20-8-10-6-14-14-14-22C32 14 43 6 56 6s24 9 24 22c0 9-4 14-8 19 10 5 16 13 16 23 0 14-14 21-36 21-26 0-42-9-42-31z" fill="#ffc63a" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>
    <path d="M42 66c10-8 26-6 32 4-6 10-24 12-32-4z" fill="#f0a41c" stroke="#b97e08" stroke-width="3"/><path d="M76 26c8-3 17-3 20 1-2 8-12 12-21 9z" fill="#f2553d" stroke="${INK}" stroke-width="3"/>${line('M77 31q9 0 17-3', 2)}${eye(62, 23, 6.5, 2)}${dot(66, 35, 4, '#ff9d5c')}${line('M44 14q5-5 11-4', 4, '#ffe9a3')}`,
  cheese: `<path d="M6 54L70 16c14 6 24 20 25 38z" fill="#ffe08a" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M6 54h89v32H6z" fill="#ffc63a" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>
    ${dot(26, 70, 8, '#d9992a')}${dot(52, 78, 5, '#d9992a')}${dot(62, 64, 6, '#d9992a')}${dot(82, 74, 7, '#d9992a')}<ellipse cx="66" cy="36" rx="8" ry="5" fill="#f0bf4a"/><ellipse cx="44" cy="47" rx="6" ry="3" fill="#f0bf4a"/>${line('M12 60h20', 3, '#ffe9a3')}
    ${line('M20 26q-5-5 0-10t0-10M34 20q-5-5 0-9t0-8', 3, '#9dc45a')}`,
  gnome: `<path d="M28 88h20v8H22q0-6 6-8zM72 88H52v8h26q0-6-6-8z" fill="#5e3315"/><path d="M28 60q22-10 44 0l6 30H22z" fill="#3fc7a0" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M23 78h54v7H23z" fill="${INK}"/><rect x="44" y="76" width="12" height="11" rx="2" fill="#ffc63a"/>
    <path d="M28 38h44v12q-4 26-22 30-18-4-22-30z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M31 36q19-7 38 0v12q-19 8-38 0z" fill="#f2b48c"/><path d="M24 40Q34 12 52 2q18 12 24 38-26-10-52 0z" fill="#f2553d" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>
    ${line('M38 28q4-10 11-16', 3.5, '#ff9d8c')}${eye(42, 43, 4)}${eye(58, 43, 4)}<ellipse cx="50" cy="50" rx="7" ry="6" fill="#e8835e"/>${line('M43 61q7 5 14 0', 3)}${line('M38 66l2 6M50 70v6M62 66l-2 6', 2, '#cfc6b0')}`,
  pigeon: `<ellipse cx="50" cy="94" rx="28" ry="4" fill="rgba(29,26,47,.25)"/>${line('M44 82v10h-7M44 92h7M58 82v10h-7M58 92h7', 3.5, '#f2553d')}<path d="M4 66l24-8 6 16-26 4z" fill="#4b5272" stroke="${INK}" stroke-width="3"/>
    <path d="M24 66c2-14 16-18 26-20 6-2 6-8 6-16 0-12 8-20 18-20s17 8 17 18c0 12-8 16-8 28 0 18-14 28-32 28-16 0-28-6-27-18z" fill="#8d95a8" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M58 36q14 8 27 0-1 8-3 12-12 6-24 0z" fill="#3fc7a0"/><path d="M59 45q12 7 23 1v6q-12 6-24 1z" fill="#9b6bf2"/>
    <path d="M28 64c10-10 26-10 32-2-4 14-22 16-32 2z" fill="#6b7288" stroke="${INK}" stroke-width="2.500"/>${line('M36 68q10 4 18-2', 2.5)}<path d="M89 24l11 5-11 4z" fill="#ffc63a" stroke="${INK}" stroke-width="2"/>
    <path d="M58 10q14-9 30-1l-2 5H60z" fill="${INK}"/><path d="M52 13h42" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><rect x="63" y="18" width="13" height="9" rx="3" fill="${INK}"/><rect x="79" y="18" width="11" height="9" rx="3" fill="${INK}"/>${line('M60 21h20M66 21l4-1', 2.5)}${line('M66 21l4 0', 1.8, '#fff')}`,
  moustache: `<path d="M50 40C44 24 26 24 20 38 16 48 8 50 3 42c-2 20 14 32 30 28 10-2 15-8 17-14 2 6 7 12 17 14 16 4 32-8 30-28-5 8-13 6-17-4-6-14-24-14-30 2z" fill="#6e3f17" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>
    ${line('M46 46c-6-12-16-12-22-2M43 56c-8 8-18 8-26 4M54 46c6-12 16-12 22-2M57 56c8 8 18 8 26 4', 3, '#a8683a')}${line('M54 66L70 84', 2, '#8d95a8')}<path d="M62 78l24 6-3 14-25-6z" fill="#fff6e0" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/>${line('M67 85l13 3M66 90l9 2', 2.5, '#f2553d')}
    ${line('M30 18l-3-8M50 16V6M70 18l3-8', 3.5, '#ffc63a')}`,
  trumpet: `<path d="M70 34c12-2 20-10 26-20v58c-6-10-14-18-26-20z" fill="#ffc63a" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M10 37h62v11H10z" fill="#ffc63a" stroke="${INK}" stroke-width="3.500"/><ellipse cx="95" cy="43" rx="4" ry="29" fill="#d9992a" stroke="${INK}" stroke-width="3"/>
    <path d="M26 48v14q0 10 10 10h28q10 0 10-10V48" fill="none" stroke="${INK}" stroke-width="13"/><path d="M26 46v16q0 10 10 10h28q10 0 10-10V46" fill="none" stroke="#ffc63a" stroke-width="6.500"/><path d="M4 36h8v14H4z" fill="#d9992a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${[36, 47, 58].map((x) => `<rect x="${x}" y="26" width="7" height="40" rx="2" fill="#fff6e0" stroke="${INK}" stroke-width="2.500"/>${dot(x + 3.5, 24, 4.500, '#f2553d')}`).join('')}${line('M14 41h18', 3, '#fff0b8')}${line('M16 14v12M16 14l9-3v11', 3)}${dot(13, 27, 4, INK)}${dot(22, 23, 4, INK)}${line('M40 92h28M54 80v12', 3, '#f2553d')}${dot(54, 86, 10, '#f2553d')}${line('M48 80l12 12', 3.5, '#fff')}`,
  penguin: `<path d="M30 90l-12 6h22zM70 90l12 6H60z" fill="#ff9a3c" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M50 4c18 0 26 14 26 32 0 10 8 18 8 34 0 16-14 23-34 23S16 86 16 70c0-16 8-24 8-34C24 18 32 4 50 4z" fill="#33405c" stroke="${INK}" stroke-width="3.500"/>
    <path d="M50 38c14 0 22 14 22 30s-8 21-22 21-22-5-22-21 8-30 22-30z" fill="#fff"/><path d="M50 24c4-8 18-6 18 6 0 10-8 16-18 16s-18-6-18-16c0-12 14-14 18-6z" fill="#fff"/><path d="M18 50C6 58 2 68 6 76c6-2 12-8 14-12zM82 50c12 8 16 18 12 26-6-2-12-8-14-12z" fill="#33405c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${eye(42, 28, 5.5, 1.5)}${eye(58, 28, 5.5, 1.5)}<path d="M43 35h14l-7 9z" fill="#ff9a3c" stroke="${INK}" stroke-width="2"/><path d="M28 50q22 10 44 0v8q-22 9-44 0z" fill="#f2553d"/><path d="M60 55l12 3-2 18-10-3z" fill="#f2553d"/>${line('M62 68l8 2', 2.5, '#fff6e0')}${dot(35, 37, 3, '#ff8fb8')}${dot(65, 37, 3, '#ff8fb8')}`,
  pants: `<path d="M8 28h84l3 38-32 14-13-20-13 20L5 66z" fill="#ff8fb8" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>${[[22, 46], [42, 42], [62, 48], [82, 42], [20, 62], [78, 62]].map(([x, y]) => `<path d="M${x - 6} ${y + 4}v-9l4 4 2-6 2 6 4-4v9z" fill="#ffc63a" stroke="#b97e08" stroke-width="1"/>`).join('')}
    <path d="M7 25h86v11H7z" fill="#fff6e0" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/>${line('M16 28v5M26 28v5M36 28v5M46 28v5M56 28v5M66 28v5M76 28v5M85 28v5', 2, '#cbbf9f')}${line('M50 38v20', 2.5, '#c2417c')}${line('M8 62l29 13M92 62L63 75', 3, '#fff6e0')}
    <path d="M32 20L28 3l12 8 10-10 10 10 12-8-4 17z" fill="#ffc63a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${dot(40, 15, 2.500, '#f2553d')}${dot(50, 14, 2.500, '#5cb8ff')}${dot(60, 15, 2.500, '#f2553d')}`,
};

const svg = (box: string, body: string) => `<svg viewBox="0 0 ${box}" aria-hidden="true">${body}</svg>`;

export const good = (which: Good, cls = '') =>
  h('span', { class: `customs-good ${cls}`, role: 'img', 'aria-label': INFO[which].label, html: svg('100 100', GOODS_ART[which]) });

/** The colours of the suitcases, by seat. */
const LEATHER: [string, string][] = [['#c98a4b', '#8a5522'], ['#f2553d', '#a92c1c'], ['#3fc7a0', '#1d7f63'], ['#9b6bf2', '#5a30ad'], ['#5cb8ff', '#1f6fb0'], ['#ffc63a', '#b97e08']];

/** A 240x200 suitcase, whose lid turns on its lower edge when it has the class `open`. */
export function suitcaseSvg(seat: number) {
  const [skin, dark] = LEATHER[seat % LEATHER.length];
  const strap = (x: number, y: number, tall: number) => `<path d="M${x} ${y}h16v${tall}h-16z" fill="${dark}" stroke="${INK}" stroke-width="3"/>`;
  return svg('240 200', `<ellipse cx="120" cy="193" rx="112" ry="7" fill="rgba(0,0,0,.28)"/>
    <g class="customs-inside"><path d="M14 104h212v28H14z" fill="${INK}"/><path d="M22 110h196v22H22z" fill="#7a2f45"/></g>
    <g class="customs-lid"><path d="M88 34V20q0-10 10-10h44q10 0 10 10v14" fill="none" stroke="${INK}" stroke-width="17"/><path d="M88 34V20q0-10 10-10h44q10 0 10 10v14" fill="none" stroke="${dark}" stroke-width="9"/>
      <path d="M26 32h188q14 0 14 14v66H12V46q0-14 14-14z" fill="${skin}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${strap(46, 34, 77)}${strap(178, 34, 77)}
      <path d="M22 50q0-8 8-8h12" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/><g transform="rotate(-8 104 74)"><rect x="80" y="54" width="52" height="36" rx="5" fill="#fff6e0" stroke="${INK}" stroke-width="2.500"/><path d="M88 78l10-14 8 9 5-6 12 11z" fill="#3fc7a0"/><circle cx="120" cy="63" r="4" fill="#ffc63a"/></g><g transform="rotate(12 152 66)"><circle cx="152" cy="66" r="15" fill="#5cb8ff" stroke="${INK}" stroke-width="2.500"/><path d="M143 70l18-9M147 62l5 4M155 73l-2-6" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/></g>
      <g class="customs-lining"><path d="M26 32h188q14 0 14 14v66H12V46q0-14 14-14z" fill="${dark}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M34 44h172q10 0 10 10v58H24V54q0-10 10-10z" fill="#a3476a"/><path d="M24 78q96 20 192 0v34H24z" fill="#7a2f45"/><path d="M24 78q96 20 192 0" fill="none" stroke="#ff8fb8" stroke-width="4"/></g></g>
    <path d="M12 112h216v62q0 14-14 14H26q-14 0-14-14z" fill="${skin}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M12 112h216v10H12z" fill="${dark}"/>${strap(46, 113, 73)}${strap(178, 113, 73)}
    <g class="customs-lock"><rect x="102" y="102" width="36" height="28" rx="5" fill="#ffc63a" stroke="${INK}" stroke-width="4"/><circle cx="120" cy="113" r="4.500" fill="${INK}"/><path d="M120 114v9" stroke="${INK}" stroke-width="4"/></g>
    <path d="M16 160v14q0 10 10 10h12M224 160v14q0 10-10 10h-12" fill="none" stroke="${dark}" stroke-width="7"/>`);
}

export const suitcase = (seat: number, cls = '') => h('span', { class: `customs-case ${cls}`, html: suitcaseSvg(seat) });

/** The cap of the officer, 160x90, to put on any head. */
export const CAP = svg('160 90', `<path d="M14 40Q20 8 80 4t66 36l-16 18H30z" fill="#28406b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M28 48q52-14 104 0v16q-52-12-104 0z" fill="#ffc63a" stroke="${INK}" stroke-width="4"/>
  <path d="M26 64q54-16 108 0 10 16-8 18-46-12-92 0-18-2-8-18z" fill="${INK}"/><path d="M42 70q38-9 70-3" fill="none" stroke="#6b7288" stroke-width="4" stroke-linecap="round"/><path d="M80 14l5 9 10 1-7 8 2 10-10-4-10 4 2-10-7-8 10-1z" fill="#ffc63a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M28 32q8-14 26-18" fill="none" stroke="#5f82bd" stroke-width="5" stroke-linecap="round"/>`);
