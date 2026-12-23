import type { MonsterId } from '../../games/rent/content.ts';
import { h } from './dom.ts';
import './rent.css';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';

/** `idle` waits, `happy` earns, `attack` hits, `hurt` was hit, and `out` is knocked out. */
export type Feel = 'idle' | 'happy' | 'attack' | 'hurt' | 'out';
type Eye = [x: number, y: number, r: number];

interface Face {
  eyes: Eye[];
  /** The colour of the eyebrows. */
  brow: string;
  mouth: Record<Feel, string>;
}

const line = (d: string, color: string, width: number, more = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const part = (feel: Feel, art: string) => `<g class="rm-m rm-${feel}">${art}</g>`;

/** A mouth with teeth, for monsters without a beak. `w` is half of its width. */
function jaws(x: number, y: number, w: number, lip: string): Face['mouth'] {
  const fangs = `<path d="M${x - w * 0.62} ${y + 1}l${w * 0.16} ${w * 0.34} ${w * 0.18}-${w * 0.32}zM${x + w * 0.3} ${y + 2}l${w * 0.16} ${w * 0.32} ${w * 0.18}-${w * 0.34}z" fill="#fff"/>`;
  const teeth = (up: number, from: number) => Array.from({ length: 5 }, (_, i) => `l${w * 0.17} ${up * w * 0.32} ${w * 0.17} ${-up * w * 0.32}`).join('') + `M${from} 0`;
  return {
    idle: line(`M${x - w} ${y - w * 0.1}q${w} ${w * 0.5} ${w * 2} 0`, lip, w * 0.17) + fangs,
    happy: `<path d="M${x - w} ${y - w * 0.2}h${w * 2}q-${w * 0.1} ${w * 1.15}-${w} ${w * 1.15}t-${w}-${w * 1.15}z" fill="${INK}"/><path d="M${x - w * 0.86} ${y - w * 0.2}h${w * 1.72}v${w * 0.26}h-${w * 1.72}z" fill="#fff"/><path d="M${x - w * 0.5} ${y + w * 0.76}q${w * 0.5}-${w * 0.5} ${w} 0-${w * 0.5} ${w * 0.4}-${w} 0z" fill="#ff8f8f"/>`,
    attack: `<path d="M${x - w * 1.05} ${y - w * 0.35}q${w * 1.05}-${w * 0.35} ${w * 2.1} 0 ${w * 0.15} ${w * 1.6}-${w * 1.05} ${w * 1.6}t-${w * 1.05}-${w * 1.6}z" fill="${INK}"/><path d="M${x - w * 0.6} ${y + w * 0.98}q${w * 0.6}-${w * 0.6} ${w * 1.2} 0-${w * 0.6} ${w * 0.5}-${w * 1.2} 0z" fill="#f2553d"/><path d="M${x - w * 0.86} ${y - w * 0.4}${teeth(1, 0).replace(/M.*$/, '')}zM${x - w * 0.7} ${y + w * 0.86}l${w * 0.14}-${w * 0.32} ${w * 0.18} ${w * 0.4}zM${x + w * 0.4} ${y + w * 0.94}l${w * 0.16}-${w * 0.42} ${w * 0.14} ${w * 0.32}z" fill="#fff"/>`,
    hurt: line(`M${x - w * 0.8} ${y + w * 0.3}q${w * 0.2}-${w * 0.5} ${w * 0.4} 0t${w * 0.4} 0 ${w * 0.4} 0 ${w * 0.4} 0`, lip, w * 0.16),
    out: line(`M${x - w * 0.8} ${y}h${w * 1.6}`, lip, w * 0.16) + `<path d="M${x + w * 0.05} ${y + 1}h${w * 0.62}v${w * 0.5}q0 ${w * 0.32}-${w * 0.31} ${w * 0.32}t-${w * 0.31}-${w * 0.32}z" fill="#ff8f8f"/>`,
  };
}

/** A beak that points at the viewer. */
function beak(x: number, y: number, w: number, color: string, dark: string): Face['mouth'] {
  const upper = (lift: number) => `<path d="M${x - w} ${y - lift}q${w * 0.4}-${w * 0.7} ${w}-${w * 0.7}t${w} ${w * 0.7}q-${w * 0.5} ${w * 0.5}-${w} ${w * 0.5}t-${w}-${w * 0.5}z" fill="${color}"/><ellipse cx="${x - w * 0.25}" cy="${y - lift - w * 0.3}" rx="${w * 0.08}" ry="${w * 0.05}" fill="${dark}"/><ellipse cx="${x + w * 0.25}" cy="${y - lift - w * 0.3}" rx="${w * 0.08}" ry="${w * 0.05}" fill="${dark}"/>`;
  const lower = (drop: number) => `<path d="M${x - w * 0.72} ${y + w * 0.1}q${w * 0.1} ${drop} ${w * 0.72} ${drop}t${w * 0.72}-${drop}z" fill="${dark}"/>`;
  const throat = (drop: number) => `<path d="M${x - w * 0.6} ${y}q${w * 0.1} ${drop} ${w * 0.6} ${drop}t${w * 0.6}-${drop}z" fill="${INK}"/><path d="M${x - w * 0.3} ${y + drop * 0.75}q${w * 0.3}-${w * 0.4} ${w * 0.6} 0-${w * 0.3} ${w * 0.3}-${w * 0.6} 0z" fill="#f2553d"/>`;
  return {
    idle: lower(w * 0.62) + upper(0),
    happy: lower(w * 1.15) + throat(w * 0.92) + upper(w * 0.12),
    attack: lower(w * 1.9) + throat(w * 1.65) + upper(w * 0.3),
    hurt: lower(w * 0.7) + `<g transform="rotate(-9 ${x} ${y})">${upper(0)}</g>`,
    out: lower(w * 0.85) + `<path d="M${x + w * 0.1} ${y + w * 0.2}h${w * 0.45}v${w * 0.75}q-${w * 0.22} ${w * 0.35}-${w * 0.45} 0z" fill="#ff8f8f"/>` + upper(w * 0.05),
  };
}

function face({ eyes, brow, mouth }: Face) {
  const middle = eyes.reduce((sum, [x]) => sum + x, 0) / eyes.length;
  const each = (draw: (x: number, y: number, r: number, side: number) => string) => eyes.map(([x, y, r]) => draw(x, y, r, x < middle ? -1 : 1)).join('');
  const ball = (pupil: number, inward: number) => each((x, y, r, side) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle class="rm-look" cx="${x - side * r * inward}" cy="${y + r * 0.12}" r="${r * pupil}" fill="${INK}"/><circle cx="${x - side * r * inward - r * 0.14}" cy="${y - r * 0.06}" r="${r * 0.13}" fill="#fff"/>`);
  const brows = (tilt: number, lift: number, thick: number) => each((x, y, r, side) =>
    line(`M${x - r * 1.15} ${y - r * (lift + (side < 0 ? tilt : -tilt))}L${x + r * 1.15} ${y - r * (lift - (side < 0 ? tilt : -tilt))}`, brow, r * thick));
  return part('idle', ball(0.48, 0.12) + brows(0.24, 1.02, 0.42) + mouth.idle)
    + part('happy', each((x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>` + line(`M${x - r * 0.6} ${y + r * 0.25}q${r * 0.6}-${r * 0.85} ${r * 1.2} 0`, INK, r * 0.3)) + brows(-0.12, 1.45, 0.36) + mouth.happy)
    + part('attack', ball(0.3, 0.2) + brows(0.42, 0.86, 0.52) + mouth.attack)
    + part('hurt', each((x, y, r, side) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>` + line(`M${x + side * r * 0.5} ${y - r * 0.5}L${x - side * r * 0.4} ${y}L${x + side * r * 0.5} ${y + r * 0.5}`, INK, r * 0.28)) + brows(-0.3, 1.35, 0.36) + mouth.hurt)
    + part('out', each((x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>` + line(`M${x - r * 0.45} ${y - r * 0.45}l${r * 0.9} ${r * 0.9}M${x + r * 0.45} ${y - r * 0.45}l-${r * 0.9} ${r * 0.9}`, INK, r * 0.26)) + mouth.out);
}

const BODIES: Record<MonsterId, string> = {
  pigeon: `${line('M112 262v22M112 284l-22 6M112 284l4 8M112 284l24 4M184 262v22M184 284l-22 6M184 284l4 8M184 284l24 4', '#f08a7a', 9)}
    <path d="M232 176l58 40-14 8 10 14-22 0 4 16-52-22z" fill="#5b6780"/><path d="M58 186q-6-70 40-100h92q56 34 50 112-8 68-92 68T58 186z" fill="#8e9bb3"/>
    <path d="M100 210q46 28 96-2-6 52-48 52t-48-50z" fill="#aab6ca"/>
    <g class="rm-arm rm-left"><path d="M74 146q-52 12-66 84l22-10-2 22 22-14 2 20q38-22 46-70z" fill="#6f7d98"/>${line('M34 214q6-28 28-42M52 226q6-24 22-36', '#5b6780', 6)}</g>
    <g class="rm-arm rm-right"><path d="M226 146q52 12 66 84l-22-10 2 22-22-14-2 20q-38-22-46-70z" fill="#6f7d98"/>${line('M266 214q-6-28-28-42M248 226q-6-24-22-36', '#5b6780', 6)}</g>
    <path d="M92 118q-6-34 6-54h104q12 24 8 56-60 46-118-2z" fill="#3fae8c"/><path d="M96 134q56 40 112 0l-4-20q-54 34-106 0z" fill="#8a5fc0"/>
    <ellipse cx="150" cy="64" rx="60" ry="54" fill="#7484a2"/><path d="M138 14q-6-14 6-14-2 8 6 6 8-8 14-2-10 2-8 12z" fill="#5b6780"/>
    <g transform="rotate(-6 150 150)"><path d="M84 142q-10-26 18-28h98q28 2 18 28l-8 6v46q0 10-10 10H100q-10 0-10-10v-46z" fill="#c98b45"/><path d="M96 142q-8-16 10-18h90q18 2 10 18l-8 6v40q0 6-6 6h-82q-6 0-6-6v-40z" fill="#ffe2a8"/><ellipse cx="150" cy="154" rx="34" ry="22" fill="#3fae8c"/><path d="M120 150q30 18 60 0 2 8-2 14-28 16-56 0-4-6-2-14z" fill="#8a5fc0"/></g>
    ${face({ eyes: [[124, 52, 20], [176, 52, 20]], brow: '#3d4660', mouth: beak(150, 86, 24, '#ffb03a', '#d97f1c') })}`,
  granny: `<g class="rm-puff"><circle cx="150" cy="-2" r="26" fill="#8d8798"/><circle cx="128" cy="6" r="17" fill="#a9a3b5"/><circle cx="174" cy="4" r="18" fill="#a9a3b5"/></g>
    ${line('M116 254v28h-18M184 254v28h18', '#4b3a48', 20)}<path d="M54 262q-12-116 60-138h72q72 22 60 138-96 30-192 0z" fill="#a33a6b"/><path d="M150 128v146" stroke="#7d2650" stroke-width="7"/><circle cx="162" cy="172" r="7" fill="${PAPER}"/><circle cx="162" cy="206" r="7" fill="${PAPER}"/><circle cx="162" cy="240" r="7" fill="${PAPER}"/>
    <path d="M56 246q94 30 188 0l1 18q-95 30-190 0z" fill="#ffc63a"/>${line('M66 258l12-8 12 10 12-8 12 10 12-8 12 9 12-8 12 9 12-9 12 7 12-9 12 7 12-10 12 6 12-9', '#d9861c', 4)}
    <path d="M62 78q-6-54 40-66 48-16 96 0 46 12 40 66 4 62-88 66T62 78z" fill="#57404f"/><path d="M74 104l22-14-6-20 20-16M226 96l-20-10 8-18-18-14M138 20l10 16-12 12M104 134l12-16-8-10M192 132l-8-18 14-8" fill="none" stroke="#ff7a2c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" class="rm-glow"/>
    <path d="M58 62Q50 8 100 8q14-22 50-22t50 22q50 0 42 54-18-30-44-30-20-18-48-18t-48 18q-26 0-44 30z" fill="#c9c4d4"/>${line('M84 30q14-14 34-10M216 30q-14-14-34-10M134 6q16-10 32 0', '#a9a3b5', 5)}
    <g class="rm-drip"><path d="M70 112q-8 18 0 22 9-4 0-22z" fill="#ff9a3c"/><path d="M232 104q-8 18 0 22 9-4 0-22z" fill="#ff9a3c"/></g>
    <g class="rm-arm rm-left"><path d="M66 156q-40 14-38 66" fill="none" stroke="#a33a6b" stroke-width="28" stroke-linecap="round"/><circle cx="28" cy="226" r="17" fill="#57404f"/>${line('M16 226q12-26 24 0', '#3d7a5a', 6)}<path d="M0 238h54l6 44H-6z" fill="#2f8f6a"/><path d="M0 238h54l2 14H-2z" fill="#1f6b4a"/><circle cx="27" cy="252" r="6" fill="#ffc63a"/></g>
    <g class="rm-arm rm-right"><path d="M234 156q40 6 34 58" fill="none" stroke="#a33a6b" stroke-width="28" stroke-linecap="round"/>${line('M268 206v78', '#8a5a2b', 11)}${line('M268 206q0-22 18-20', '#8a5a2b', 11)}<circle cx="268" cy="218" r="17" fill="#57404f"/></g>
    ${face({ eyes: [[118, 70, 21], [182, 70, 21]], brow: '#e6e2ee', mouth: jaws(150, 110, 24, '#ff9a3c') })}<g fill="none" stroke="#5cb8ff" stroke-width="7"><circle cx="118" cy="70" r="27"/><circle cx="182" cy="70" r="27"/><path d="M145 68q5-4 10 0M91 66l-24-8M209 66l24-8"/></g>`,
  octopus: `<g fill="none" stroke="#7a4fc4" stroke-width="30" stroke-linecap="round"><path d="M96 178q-20 66-62 68-26 0-22 26M122 192q-6 62-40 84M178 192q6 62 40 84M204 178q20 66 62 68 26 0 22 26"/></g><path d="M146 190q-8 60-14 92M156 190q8 60 14 92" fill="none" stroke="#6a40b4" stroke-width="24" stroke-linecap="round"/>
    <g fill="#c9a8ff"><circle cx="70" cy="238" r="6"/><circle cx="50" cy="253" r="5"/><circle cx="106" cy="250" r="6"/><circle cx="94" cy="268" r="5"/><circle cx="230" cy="238" r="6"/><circle cx="250" cy="253" r="5"/><circle cx="194" cy="250" r="6"/><circle cx="206" cy="268" r="5"/></g>
    <g class="rm-arm rm-left"><path d="M84 160Q18 164 18 96" fill="none" stroke="#8f62da" stroke-width="26" stroke-linecap="round"/><g fill="#c9a8ff"><circle cx="28" cy="126" r="5"/><circle cx="44" cy="146" r="5"/></g><path d="M-6 44h50v52H-6z" fill="#fff"/><path d="M4 58h30M4 70h30M4 82h18" stroke="#9aa7cf" stroke-width="5"/></g>
    <g class="rm-arm rm-right"><path d="M216 160q66 4 64 58" fill="none" stroke="#8f62da" stroke-width="26" stroke-linecap="round"/><g fill="#c9a8ff"><circle cx="258" cy="172" r="5"/><circle cx="272" cy="192" r="5"/></g><path d="M264 218q0-14 16-14t16 14" fill="none" stroke="#4b2f14" stroke-width="7"/><path d="M242 218h70v48h-70z" fill="#8a5a2b"/><path d="M242 236h70" stroke="#5f3b18" stroke-width="6"/><path d="M270 230h14v13h-14z" fill="#ffc63a"/></g>
    <path d="M60 118Q52 20 150 20t90 98q6 48-20 74-70 28-140 0-26-26-20-74z" fill="#9b6bf2"/><path d="M78 92Q82 40 126 32q-32 26-34 64z" fill="#b48bff"/><circle cx="214" cy="80" r="9" fill="#7a4fc4"/><circle cx="224" cy="104" r="6" fill="#7a4fc4"/>
    <path d="M96 176l54 22 54-22-14 34-40-10-40 10z" fill="#fff"/><path d="M138 194h24l6 14-18 62-18-62z" fill="#f2553d"/><path d="M138 194h24l5 12h-34z" fill="#a92c1c"/><path d="M137 222l28 10M141 238l20 8" stroke="#ffc63a" stroke-width="6"/>
    <path d="M70 40h160v13q-80 14-160 0z" fill="${INK}"/><path d="M98 42Q96-14 150-14t52 56z" fill="#2c2940"/><path d="M98 26q52 14 104 0v14q-52 12-104 0z" fill="#f2553d"/>
    ${face({ eyes: [[116, 98, 24], [184, 98, 24]], brow: '#4c2a93', mouth: jaws(150, 146, 28, '#4c2a93') })}`,
  sofa: `${line('M84 236v28M216 236v28', '#6e3f17', 18)}<path d="M56 262h46q8 0 8 12v14H48q-4-22 8-26zM198 262h46q12 4 8 26h-62v-14q0-12 8-12z" fill="#f2553d"/><path d="M46 282h66v9H46zM188 282h66v9h-66z" fill="#fff"/>${line('M66 268l12 6M80 266l12 6M220 268l12 6M206 266l12 6', '#fff', 4)}
    <path d="M42 176V66q0-44 46-44h124q46 0 46 44v110z" fill="#2f8f7a"/><path d="M150 26v96" stroke="#1f6b5a" stroke-width="7"/><g fill="#ffb7cf"><circle cx="74" cy="48" r="8"/><circle cx="228" cy="50" r="8"/><circle cx="66" cy="112" r="7"/><circle cx="236" cy="116" r="7"/><circle cx="106" cy="38" r="5"/><circle cx="192" cy="40" r="5"/><circle cx="150" cy="112" r="7"/></g><g fill="#ffc63a"><circle cx="74" cy="48" r="3"/><circle cx="228" cy="50" r="3"/><circle cx="66" cy="112" r="3"/><circle cx="236" cy="116" r="3"/><circle cx="150" cy="112" r="3"/></g>
    <path d="M40 160h220v72q0 12-12 12H52q-12 0-12-12z" fill="#1f6b5a"/><path d="M54 150h94v26q0 10-10 10H64q-10 0-10-10zM152 150h94v26q0 10-10 10h-74q-10 0-10-10z" fill="#43b39a"/>
    <g class="rm-puff">${line('M206 26q-14-8 0-14t0-14 0-14', '#c9d6e2', 5)}</g><path d="M190 30l14-12 12 8 10-6 4 14z" fill="${PAPER}"/>
    <g class="rm-arm rm-left"><rect x="6" y="116" width="52" height="118" rx="26" fill="#3aa58c"/><circle cx="32" cy="142" r="17" fill="#2f8f7a"/><circle cx="32" cy="142" r="6" fill="#ffc63a"/><path d="M6 214q-6 32 26 32t26-32z" fill="#43b39a"/>${line('M22 230v12M34 232v12M45 230v11', '#1f6b5a', 4)}</g>
    <g class="rm-arm rm-right"><rect x="242" y="116" width="52" height="118" rx="26" fill="#3aa58c"/><circle cx="268" cy="142" r="17" fill="#2f8f7a"/><circle cx="268" cy="142" r="6" fill="#ffc63a"/><path d="M242 214q-6 32 26 32t26-32z" fill="#43b39a"/>${line('M258 230v12M270 232v12M281 230v11', '#1f6b5a', 4)}</g>
    <circle cx="120" cy="150" r="9" fill="#ffc63a"/><circle cx="132" cy="147" r="8" fill="#e5a51f"/>
    ${face({ eyes: [[106, 84, 25], [194, 84, 25]], brow: '#0f4a3d', mouth: jaws(150, 202, 40, '#0b332a') })}`,
  broccoli: `<path d="M206 214q56 18 82-34 14 62-32 84-34 14-62-6z" fill="#86c25a"/><g fill="#2f7d3a"><circle cx="262" cy="208" r="13"/><circle cx="284" cy="186" r="11"/><circle cx="236" cy="216" r="12"/></g>
    <path d="M92 238h42l4 38q2 12-10 12H84q-8 0-4-12zM170 238h42l12 38q4 12-4 12h-44q-12 0-10-12z" fill="#6fae45"/><path d="M80 284l8-10 8 12 10-12 8 12 10-12 8 12zM168 284l8-10 8 12 10-12 8 12 10-12 8 12z" fill="${PAPER}"/>
    <path d="M84 176q-8-52 24-76h88q36 30 28 90-4 66-74 66t-66-80z" fill="#8fcf60"/><path d="M112 178q38 20 78-2 8 66-40 66t-38-64z" fill="#c4e89a"/>${line('M118 198q32 12 66 0M122 218q28 10 58 0', '#9ed172', 6)}
    <g class="rm-arm rm-left"><path d="M94 158q-30 6-40 30" fill="none" stroke="#6fae45" stroke-width="18" stroke-linecap="round"/>${line('M54 188l-12 4M54 188l-4 14M54 188l8 12', PAPER, 6)}</g><g class="rm-arm rm-right"><path d="M212 158q30 6 40 30" fill="none" stroke="#6fae45" stroke-width="18" stroke-linecap="round"/>${line('M252 188l12 4M252 188l4 14M252 188l-8 12', PAPER, 6)}</g>
    <g fill="#2f7d3a"><circle cx="78" cy="48" r="38"/><circle cx="116" cy="18" r="38"/><circle cx="168" cy="12" r="42"/><circle cx="216" cy="36" r="38"/><circle cx="236" cy="72" r="28"/><circle cx="62" cy="82" r="26"/></g><g fill="#48a24c"><circle cx="84" cy="38" r="22"/><circle cx="122" cy="8" r="24"/><circle cx="172" cy="2" r="26"/><circle cx="218" cy="28" r="22"/><circle cx="64" cy="76" r="14"/><circle cx="238" cy="66" r="15"/></g><g fill="#7cc862"><circle cx="78" cy="30" r="6"/><circle cx="114" cy="0" r="6"/><circle cx="130" cy="14" r="5"/><circle cx="166" cy="-8" r="7"/><circle cx="184" cy="8" r="5"/><circle cx="214" cy="20" r="6"/><circle cx="236" cy="60" r="5"/></g>
    <path d="M72 100q-4-46 34-52h88q38 6 34 52 0 48-78 48T72 100z" fill="#8fcf60"/><path d="M84 116q-2 24 66 24t66-24q8 40-66 40t-66-40z" fill="#79b94c"/><circle cx="140" cy="106" r="4" fill="#4c8a30"/><circle cx="160" cy="106" r="4" fill="#4c8a30"/>
    ${face({ eyes: [[112, 78, 21], [188, 78, 21]], brow: '#1f5a2a', mouth: jaws(150, 124, 34, '#2b5e1c') })}`,
  duck: `<ellipse cx="150" cy="286" rx="118" ry="10" fill="#9fd6ff"/><path d="M34 190q-24-10-30-46 28 20 62 10 60-34 144-4 78 24 66 82-10 54-130 54T34 190z" fill="#ffc63a"/><path d="M42 226q100 44 226-6-14 66-122 66-92 0-104-60z" fill="#e8a31c"/>
    <path d="M60 176q20-14 52-8" fill="none" stroke="#fff1b8" stroke-width="10" stroke-linecap="round"/>
    <g class="rm-arm rm-left"><path d="M94 186q-52 0-66 46 18-6 28 2 10-6 20 4 40 0 48-30z" fill="#f2b21f"/></g><g class="rm-arm rm-right"><path d="M206 186q52 0 66 46-18-6-28 2-10-6-20 4-40 0-48-30z" fill="#f2b21f"/></g>
    <circle cx="150" cy="96" r="76" fill="#ffd25a"/><path d="M90 62q14-28 44-34" fill="none" stroke="#fff1b8" stroke-width="11" stroke-linecap="round"/><path d="M82 128q68 58 136 0-8 44-68 44t-68-44z" fill="#f2b21f"/><circle cx="92" cy="116" r="12" fill="#ff9a7a" opacity=".7"/><circle cx="208" cy="116" r="12" fill="#ff9a7a" opacity=".7"/>
    <path d="M84 34q66-24 132 0l-6 16q-60-18-120 0z" fill="${INK}"/><path d="M84 30Q70-6 112-14q38-12 76 0 42 8 28 44-66-22-132 0z" fill="#fff"/><path d="M84 30q66-24 132 0v8q-66-22-132 0z" fill="#ffc63a"/>${line('M150-8v24M140 8q10 14 20 0M143-2h14', '#1f6fb0', 5)}
    <path d="M118 184h64l-6 34h-52z" fill="#f2553d"/><path d="M118 184h64l-2 10h-60z" fill="#a92c1c"/><path d="M124 196h12v10h-12zM144 196h12v10h-12zM164 196h12v10h-12z" fill="#bfe3f2"/><circle cx="134" cy="219" r="7" fill="${INK}"/><circle cx="166" cy="219" r="7" fill="${INK}"/>
    <g class="rm-puff" fill="#dff1ff"><circle cx="30" cy="262" r="15"/><circle cx="52" cy="276" r="12"/><circle cx="268" cy="262" r="16"/><circle cx="246" cy="277" r="11"/><circle cx="284" cy="244" r="9"/></g>
    ${face({ eyes: [[118, 80, 22], [182, 80, 22]], brow: '#8a5a0a', mouth: beak(150, 122, 34, '#ff8a2c', '#c95a12') })}`,
  hamster: `<path d="M64 150Q30 210 6 262q46-14 60 14 40-26 84 0 44-26 84 0 14-28 60-14-24-52-58-112z" fill="#a5283c"/><path d="M96 262q-24 0-24 26h52q0-26-28-26zM204 262q24 0 24 26h-52q0-26 28-26z" fill="#ffb7a8"/>
    <path d="M56 194q-8-70 44-92h100q52 22 44 92-6 84-94 84t-94-84z" fill="#e8963a"/><path d="M98 196q0-46 52-46t52 46q0 74-52 74t-52-74z" fill="#fff1d6"/>
    <circle cx="78" cy="30" r="27" fill="#e8963a"/><circle cx="78" cy="32" r="14" fill="#ffb7a8"/><circle cx="222" cy="30" r="27" fill="#e8963a"/><circle cx="222" cy="32" r="14" fill="#ffb7a8"/>
    <path d="M48 110q-6-88 102-92 108 4 102 92-6 56-102 56T48 110z" fill="#f0a548"/><path d="M126 18h48l-10 64h-28z" fill="#fff1d6"/><circle cx="84" cy="124" r="38" fill="#fff1d6"/><circle cx="216" cy="124" r="38" fill="#fff1d6"/><circle cx="68" cy="126" r="9" fill="#ff9a8a" opacity=".7"/><circle cx="232" cy="126" r="9" fill="#ff9a8a" opacity=".7"/>
    ${line('M54 108l-32-8M54 120l-34 4M246 108l32-8M246 120l34 4', '#a8651c', 4)}<path d="M66 156q84 30 168 0l-6 16q-78 24-156 0z" fill="#ffc63a"/><circle cx="150" cy="180" r="13" fill="#ffc63a"/><path d="M144 174h12l-6 14z" fill="#a5283c"/>
    <g class="rm-arm rm-left"><path d="M72 196q-34 6-34 34" fill="none" stroke="#e8963a" stroke-width="24" stroke-linecap="round"/><circle cx="38" cy="232" r="14" fill="#ffb7a8"/></g>
    <g class="rm-arm rm-right"><path d="M228 196q36-4 38-38" fill="none" stroke="#e8963a" stroke-width="24" stroke-linecap="round"/><path d="M270 164Q224 100 274 36q46 66-4 128z" fill="#3a3658"/>${line('M272 54q-3 50-2 92M260 76q-6 30 2 54M286 76q5 30-4 54', '#fff6e0', 5)}<circle cx="268" cy="160" r="14" fill="#ffb7a8"/></g>
    ${face({ eyes: [[112, 78, 21], [188, 78, 21]], brow: '#7a4210', mouth: jaws(150, 124, 23, '#7a4210') })}<path d="M143 98h14q4 6-7 13-11-7-7-13z" fill="#d9607a"/>`,
  teapot: `<g fill="none" stroke="#2c2940" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"><path d="M96 216L52 200 34 284M118 236l-28 14-6 36M182 236l28 14 6 36M204 216l44-16 18 84"/></g><path d="M20 282h26v8H20zM72 284h26v7H72zM202 284h26v7h-26zM254 282h26v8h-26z" fill="#2c2940"/>
    <g class="rm-arm rm-right"><path d="M236 100q60-14 54 40-6 44-62 50" fill="none" stroke="#dfe8f5" stroke-width="20" stroke-linecap="round"/><path d="M238 100q54-10 46 40" fill="none" stroke="#3f6fc0" stroke-width="5" stroke-linecap="round"/></g>
    <g class="rm-arm rm-left"><path d="M72 184Q30 178 26 120 22 96 2 92l22-20q32 14 34 50 6 20 26 24z" fill="#dfe8f5"/><path d="M2 92l22-20 8 5-22 20z" fill="#3f6fc0"/><g class="rm-puff">${line('M4 66q-12-12 0-24t0-26', '#fff', 7, 'opacity=".75"')}${line('M22 54q-10-10 0-20t0-20', '#fff', 6, 'opacity=".55"')}</g></g>
    <path d="M50 150q0-78 100-78t100 78q0 92-100 92T50 150z" fill="#f4f8ff"/><path d="M58 186q92 40 184 0-16 56-92 56t-92-56z" fill="#cfdcf0"/>
    <g fill="#3f6fc0"><path d="M66 178q10-16 20 0-10 14-20 0zM214 178q10-16 20 0-10 14-20 0z"/><circle cx="76" cy="164" r="6"/><circle cx="224" cy="164" r="6"/><circle cx="64" cy="190" r="4"/><circle cx="236" cy="190" r="4"/></g>${line('M84 214q66 24 132 0', '#3f6fc0', 6)}${line('M70 106q80-34 160 0', '#3f6fc0', 6)}
    <path d="M84 78q4-34 66-34t66 34q-66 16-132 0z" fill="#dfe8f5"/><path d="M90 68q60 14 120 0" fill="none" stroke="#3f6fc0" stroke-width="5"/><path d="M118 46v-44h64v44q-32 9-64 0z" fill="${INK}"/><path d="M102 44q48 14 96 0v8q-48 14-96 0z" fill="${INK}"/><path d="M118 28q32 9 64 0v12q-32 9-64 0z" fill="#f2553d"/>
    ${face({ eyes: [[116, 132, 22], [184, 132, 22]], brow: '#2f4f8f', mouth: jaws(150, 190, 22, '#2f4f8f') })}<path d="M150 170q-20-14-36 0-14 10-26-4 2 26 28 22 24-2 34-14 10 12 34 14 26 4 28-22-12 14-26 4-16-14-36 0z" fill="#6a4a2c"/><circle cx="184" cy="132" r="29" fill="none" stroke="#ffc63a" stroke-width="6"/>${line('M212 142q16 30 6 58', '#ffc63a', 4)}`,
};

export function monster(id: MonsterId, feel: Feel = 'idle') {
  return h('div.rm-monster', { 'data-feel': feel, html: `<svg viewBox="-10 -36 320 332" aria-hidden="true">${BODIES[id]}</svg>` });
}
export const setFeel = (el: HTMLElement, feel: Feel) => {
  if (el.dataset.feel !== feel) el.dataset.feel = feel;
};

const svg = (art: string, box = '0 0 100 100') => `<svg viewBox="${box}" aria-hidden="true">${art}</svg>`;
const HOUSE = `<path d="M50 6L4 46h12v46h68V46h12z" fill="#ffc63a" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
export const POINT = svg(HOUSE);
export const HEART_ICON = svg('<path d="M50 90C14 64 4 46 8 28 14 6 40 6 50 26 60 6 86 6 92 28c4 18-6 36-42 62z" fill="#f2553d"/><path d="M22 34q2-14 16-14" fill="none" stroke="#ffb3a5" stroke-width="7" stroke-linecap="round"/>');
export const COIN_ICON = svg('<circle cx="50" cy="50" r="44" fill="#e5a51f"/><circle cx="50" cy="46" r="42" fill="#ffd25a"/><circle cx="50" cy="46" r="31" fill="none" stroke="#e5a51f" stroke-width="6"/><path d="M42 30h16v32H42z" fill="#e5a51f"/>');
export const CLAW_ICON = svg(`<path d="M18 90Q14 40 34 8q8 40 0 82zM44 94q-4-52 14-88 10 44 0 88zM70 90q-2-44 12-74 10 38 2 74z" fill="#f2553d"/>`);

const number = (n: number) => `<path d="M50 9L13 40h9v46h56V40h9z" fill="#ffc63a"/><text x="50" y="79" font-family="Chango" font-size="50" fill="${INK}" text-anchor="middle">${n}</text>`;
const inside = (icon: string, size: number) => icon.replace('<svg ', `<svg x="${50 - size / 2}" y="${50 - size / 2}" width="${size}" height="${size}" `);
/** In the order of `FACES`, for a die of 100x100. */
export const DIE_FACES = [number(1), number(2), number(3), inside(CLAW_ICON, 70), inside(HEART_ICON, 70), inside(COIN_ICON, 68)];
export const dieFace = (face: number) => h('i.rm-die', { html: svg(`<rect x="4" y="4" width="92" height="92" rx="20" fill="${PAPER}"/>${DIE_FACES[face]}`) });
export const icon = (html: string, cls = '') => h('i', { class: `rm-icon ${cls}`, html });
export { CARD_ART } from './rent-cards.ts';
export const TOMATO = svg('<circle cx="50" cy="56" r="40" fill="#f2553d"/><path d="M22 46q6-18 22-20" fill="none" stroke="#ffb3a5" stroke-width="8" stroke-linecap="round"/><path d="M50 28l-26-8 18-4-2-14 12 10 14-10-2 14 18 4z" fill="#4faa5b"/>');
export const FLOWER = svg(`<path d="M50 56q8 20 0 42M50 80q16-14 26-8-6 14-26 14" fill="#4faa5b" stroke="#4faa5b" stroke-width="7" stroke-linecap="round"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="16" rx="13" ry="17" fill="#ff8fb8" transform="rotate(${a} 50 38)"/>`).join('')}<circle cx="50" cy="38" r="12" fill="#ffc63a"/>`);
