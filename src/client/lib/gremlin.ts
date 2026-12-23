import { GUESTS } from '../../games/gremlin/guests.ts';
import type { RoomId } from '../../games/gremlin/view.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const TOMATO = '#f2553d';
const SUN = '#ffc63a';
const MINT = '#3fc7a0';
const SKY = '#5cb8ff';
const BRASS = '#d9a441';
const NAVY = '#2c3f78';
const GREEN = '#7fbf4d';

/** Where each room is in the building, in the pixels of the TV. */
export const PLAN: Record<RoomId, { x: number; y: number; w: number; h: number }> = {
  roof: { x: 0, y: 0, w: 1160, h: 165 },
  ballroom: { x: 0, y: 165, w: 470, h: 190 },
  lift: { x: 470, y: 165, w: 220, h: 380 },
  laundry: { x: 690, y: 165, w: 470, h: 190 },
  kitchen: { x: 0, y: 355, w: 470, h: 190 },
  lobby: { x: 690, y: 355, w: 470, h: 190 },
  boiler: { x: 0, y: 545, w: 580, h: 190 },
  pool: { x: 580, y: 545, w: 580, h: 190 },
};

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const line = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

const washer = (x: number, fill: string) => `<g ${line}><rect x="${x}" y="84" width="82" height="84" rx="8" fill="${PAPER}"/><path d="M${x} 104h82"/><circle cx="${x + 14}" cy="94" r="3" fill="${TOMATO}"/><circle cx="${x + 41}" cy="137" r="24" fill="#a9d8ee"/></g><g class="gremlin-spin" style="transform-origin:${x + 41}px 137px"><path d="M${x + 26} 141q14-20 30-2-10 18-30 2z" fill="${fill}"/></g>`;
const sock = (x: number, y: number, fill: string) => `<path d="M${x} ${y}h15v22l12 9q4 9-6 10-16 0-21-12z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
const shirt = (x: number, y: number, fill: string) => `<path d="M${x} ${y}h30l12 12-9 9-5-4v22H${x + 2}v-22l-5 4-9-9z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;

const ART: Record<RoomId, string> = {
  roof: `<path d="M0 130h1160v35H0z" fill="#5a4a63"/><path d="M0 130h1160v9H0z" fill="#7b6785"/>
    ${range(24).map((i) => `<path d="M${i * 50} 139v26" stroke="#483a52" stroke-width="3"/>`).join('')}
    <g ${line}><path d="M60 132V66h64v66z" fill="#a34f3f"/><path d="M52 52h80v18H52z" fill="#7d3b30"/><path d="M60 88h30M94 88h30M76 110h34" stroke-width="3"/></g>
    <g class="gremlin-smoke" fill="${PAPER}" opacity=".35"><circle cx="86" cy="36" r="13"/><circle cx="102" cy="18" r="17"/></g>
    <path d="M196 130V104M340 130V104M484 130V104" stroke="${INK}" stroke-width="8"/>
    <g font-family="Chango" font-size="66" text-anchor="middle">${[...'HOTEL'].map((c, i) => `<text x="${196 + i * 72}" y="108" fill="${SUN}" stroke="${INK}" stroke-width="5" paint-order="stroke"${i === 3 ? ` class="gremlin-flicker" transform="rotate(14 ${196 + i * 72} 100)"` : ''}>${c}</text>`).join('')}</g>
    <g ${line} fill="none"><path d="M640 130V14" stroke="#8b97b4" stroke-width="8"/><path d="M588 30h104M600 54h80M614 78h52" stroke="#c3cedb" stroke-width="6"/><path d="M588 22v16M692 22v16M600 46v16M680 46v16" stroke="#8b97b4"/><path d="M640 96q50 6 60 36" stroke="${TOMATO}"/></g>
    <g ${line}><path d="M796 132l12-34M892 132l-12-34"/><path d="M790 40h108v60H790z" fill="#8a5a35"/><path d="M784 42q60-46 120 0z" fill="#6d4427"/><path d="M790 60h108M790 82h108" stroke-width="3"/></g>
    <g ${line} fill="${INK}"><path d="M1010 130q-10-46 20-46 26 0 26 46z"/><path d="M1016 88l-4-22 14 10h12l14-10-4 24q-2 14-16 14t-16-16z"/><path d="M1056 126q26 0 22-30" fill="none" stroke-width="8"/></g><circle cx="1026" cy="86" r="3.5" fill="${SUN}"/><circle cx="1040" cy="86" r="3.5" fill="${SUN}"/>`,
  ballroom: `<path d="M0 0h470v190H0z" fill="#6d3f86"/>${range(12).map((i) => `<path d="M${i * 40} 0h14v150h-14z" fill="#7a4a94"/>`).join('')}
    <path d="M0 150h470v40H0z" fill="#b5793f"/><path d="M0 170h470M60 150l-20 40M160 150l-10 40M260 150v40M360 150l12 40" stroke="#8a5a2c" stroke-width="3"/>
    <path d="M0 0h64q4 80-34 150H0zM470 0h-64q-4 80 34 150h30z" fill="${TOMATO}" stroke="${INK}" stroke-width="4"/><path d="M0 0h470v20q-29 16-58 0-30 16-59 0-29 16-59 0-29 16-59 0-29 16-59 0-29 16-59 0-29 16-59 0-29 16-58 0z" fill="#c43d2a" stroke="${INK}" stroke-width="4"/>
    <g ${line}><path d="M235 14v22" stroke="${BRASS}" stroke-width="6"/><path d="M178 58q57 34 114 0M196 58q39-40 78 0" fill="none" stroke="${BRASS}" stroke-width="7"/></g>
    ${[178, 216, 254, 292].map((x, i) => `<g class="gremlin-flicker" style="animation-delay:${-i * 0.7}s"><circle cx="${x}" cy="46" r="20" fill="${SUN}" opacity=".3"/><path d="M${x - 5} 58V44h10v14z" fill="${PAPER}"/><path d="M${x} 28q9 12 0 17-9-5 0-17z" fill="${SUN}"/></g>`).join('')}
    <g ${line}><path d="M318 150V96q0-12 12-12h54q8 26 26 30v36z" fill="${INK}"/><path d="M312 114h56v12h-56z" fill="${PAPER}"/><path d="M322 114v7M332 114v7M342 114v7M352 114v7" stroke-width="3"/></g>`,
  lift: `<path d="M0 0h220v380H0z" fill="#39415c"/><path d="M14 0v380M206 0v380" stroke="#59648a" stroke-width="10"/>${range(10).map((i) => `<path d="M9 ${i * 40 + 14}h10M201 ${i * 40 + 14}h10" stroke="${INK}" stroke-width="4"/>`).join('')}
    <path d="M94 0v150M126 0v150" stroke="#aeb9cf" stroke-width="5"/>
    <g ${line}><circle cx="110" cy="34" r="25" fill="#8b97b4"/><circle cx="110" cy="34" r="8" fill="${BRASS}"/><path d="M58 122h104v22H58z" fill="${BRASS}"/>
    <path d="M34 142h152v196H34z" fill="#8c5a3c"/><path d="M46 172h61v160H46zM113 172h61v160h-61z" fill="#c8a15a"/><path d="M58 186h38v62H58zM125 186h38v62h-38z" fill="#e0c07c"/><path d="M54 150h112v14H54z" fill="${INK}"/></g>
    <path d="M82 157l7-6 7 6z" fill="${SUN}"/><circle cx="110" cy="157" r="4" fill="${TOMATO}" class="gremlin-flicker"/><path d="M124 154l7 6 7-6z" fill="#6f7a96"/>
    <path d="M60 340v40M160 340v40" stroke="#7f8bab" stroke-width="7" stroke-dasharray="7 5"/>`,
  laundry: `<path d="M0 0h470v190H0z" fill="#8fd0c0"/><path d="M0 34h470M0 68h470M0 102h470M0 136h470${range(12).map((i) => `M${20 + i * 40} 0v168`).join('')}" stroke="#7bbdae" stroke-width="3"/>
    <path d="M0 166h470v24H0z" fill="#4f7d8a"/>${washer(26, TOMATO)}${washer(118, SKY)}
    <path d="M196 22q130 22 274 4" fill="none" stroke="${INK}" stroke-width="3"/>${sock(222, 28, TOMATO)}${shirt(276, 32, PAPER)}${sock(330, 33, SUN)}${shirt(384, 32, '#ff8fb8')}
    <g ${line}><path d="M350 118h96l-10 50h-76z" fill="#b98a52"/><path d="M356 134h84M360 150h76" stroke-width="3"/><path d="M356 118q6-26 34-20 20-16 34 4 16 0 14 16z" fill="${PAPER}"/></g>`,
  kitchen: `<path d="M0 0h470v190H0z" fill="#f0c65f"/><path d="M0 40h470M0 80h470M0 120h470${range(12).map((i) => `M${i * 40} 0v160`).join('')}" stroke="#ddb04a" stroke-width="3"/><path d="M0 164h470v26H0z" fill="#8f4a3a"/>
    <g ${line}><path d="M30 28h96v136H30z" fill="${MINT}"/><path d="M30 78h96M112 48v18M112 90v24" /></g>
    <g ${line}><path d="M186 92h132v72H186z" fill="#5d6680"/><path d="M202 112h100v40H202z" fill="#ffb347"/><circle cx="204" cy="101" r="4" fill="${TOMATO}"/><circle cx="222" cy="101" r="4" fill="${PAPER}"/><path d="M210 92V62h62v30z" fill="${TOMATO}"/><path d="M202 62h78" stroke-width="7"/><path d="M272 72h16"/></g>
    <g class="gremlin-smoke" fill="${PAPER}" opacity=".6"><circle cx="230" cy="44" r="9"/><circle cx="248" cy="28" r="12"/></g>
    <g ${line}><path d="M330 20h120" stroke="${BRASS}" stroke-width="6"/><path d="M350 20v18M392 20v18M430 20v18"/><circle cx="350" cy="54" r="17" fill="#4a5270"/><circle cx="392" cy="52" r="14" fill="#c77b3f"/><circle cx="430" cy="56" r="19" fill="#4a5270"/>
    <path d="M340 122h118v42H340z" fill="#a0622d"/><path d="M334 114h130v12H334z" fill="${PAPER}"/><path d="M366 114q2-22 24-16 24-4 20 16z" fill="${GREEN}"/></g>`,
  lobby: `<path d="M0 0h470v190H0z" fill="#b5523f"/>${range(8).map((i) => `<path d="M${30 + i * 60} 44l12 16-12 16-12-16z" fill="#c4634d"/>`).join('')}<path d="M0 118h470v48H0z" fill="#7d3a2d"/><path d="M0 164h470v26H0z" fill="#e3b866"/><path d="M150 190l26-26h120l26 26z" fill="${TOMATO}"/>
    <g ${line}><path d="M200 24h92v58h-92z" fill="#8a5a35"/>${[0, 1, 2, 3].flatMap((c) => [0, 1].map((r) => `<path d="M${212 + c * 21} ${36 + r * 26}v8" stroke="${BRASS}" stroke-width="5"/>`)).join('')}
    <path d="M176 104h144v62H176z" fill="#a0622d"/><path d="M168 94h160v14H168z" fill="#c98a4b"/><path d="M232 94q0-18 16-18t16 18z" fill="${BRASS}"/><path d="M248 76v-6"/></g>
    <g ${line}><path d="M28 164V40q46-40 92 0v124z" fill="#5a7fa8"/><path d="M74 20v144M28 92h92" stroke="${BRASS}" stroke-width="6"/></g>
    <g ${line}><path d="M384 130h42l-6 36h-30z" fill="${BRASS}"/><path d="M405 130q-44-20-40-56 34 10 40 56 0-60 22-76 18 40-22 76 14-40 48-38-8 32-48 38z" fill="#4e9a55"/></g>`,
  boiler: `<path d="M0 0h580v190H0z" fill="#5b3a3a"/>${range(6).map((r) => `<path d="M0 ${r * 30}h580${range(10).map((i) => `M${i * 64 + (r % 2 ? 32 : 0)} ${r * 30}v30`).join('')}" stroke="#4a2d2f" stroke-width="4"/>`).join('')}<path d="M0 168h580v22H0z" fill="#3a2a30"/>
    <path d="M0 26h170q26 0 26 26v20M384 72V46q0-24 26-24h170" fill="none" stroke="${INK}" stroke-width="24"/><path d="M0 26h170q26 0 26 26v20M384 72V46q0-24 26-24h170" fill="none" stroke="#8b97b4" stroke-width="16"/>
    <g ${line}><path d="M170 168V84q0-26 26-26h188q26 0 26 26v84z" fill="#c0603a"/><path d="M170 92h240" stroke-width="3"/>${range(9).map((i) => `<circle cx="${186 + i * 26}" cy="78" r="3" fill="${INK}"/>`).join('')}
    <circle cx="242" cy="118" r="21" fill="${PAPER}"/><circle cx="338" cy="118" r="21" fill="${PAPER}"/><path d="M242 118l9-13M338 118l-9-13" stroke="${TOMATO}" stroke-width="5"/><path d="M252 148h76q6 0 6 6v14h-88v-14q0-6 6-6z" fill="#ff9d2e"/></g>
    <path class="gremlin-flicker" d="M264 168q-2-12 8-14 2 6 6 0 10 2 10 6 8-8 14 0 8 0 6 8z" fill="${SUN}"/>
    <g ${line}><circle cx="484" cy="104" r="30" fill="none" stroke="${TOMATO}" stroke-width="9"/><path d="M484 74v60M454 104h60" stroke="${TOMATO}" stroke-width="7"/><path d="M484 134v34" stroke-width="10"/><path d="M60 168l10-44h52l10 44z" fill="#2c2433"/><path d="M66 128q14-20 30-8 18-10 22 8z" fill="${INK}"/></g>`,
  pool: `<path d="M0 0h580v190H0z" fill="#77c5dc"/><path d="M0 30h580M0 60h580${range(15).map((i) => `M${i * 40} 0v90`).join('')}" stroke="#66b2ca" stroke-width="3"/>
    <path d="M0 88h580v14H0z" fill="${PAPER}"/><path d="M26 102h528v72H26z" fill="#2f7fc0"/><path d="M0 174h580v16H0zM0 102h26v72H0zM554 102h26v72h-26z" fill="#d9e6ea"/>
    <path class="gremlin-wave" d="M26 114q22-14 44 0t44 0 44 0 44 0 44 0 44 0 44 0 44 0 44 0 44 0 44 0 44 0v-12H26z" fill="#5fb2e6"/>
    <g ${line}><path d="M30 88V44h20v44" fill="#c3cedb"/><path d="M24 44h132v9H24z" fill="${SUN}"/><path d="M508 60v62M536 60v62M508 80h28M508 100h28" stroke="#c3cedb" stroke-width="6"/></g>
    <g class="gremlin-bob"><g ${line}><path d="M236 122q-10-26 14-30-2-22 18-22t18 20q-2 8-8 10 18 4 30-10 6 30-18 34h-40z" fill="${SUN}"/><path d="M248 84l-14 4 12 6z" fill="${TOMATO}"/></g><circle cx="262" cy="82" r="3.5" fill="${INK}"/></g>
    <g ${line}><ellipse cx="410" cy="122" rx="40" ry="13" fill="${PAPER}"/><ellipse cx="410" cy="120" rx="17" ry="5" fill="#2f7fc0"/><path d="M382 114l12 5M438 114l-12 5M382 130l10-5" stroke="${TOMATO}" stroke-width="8"/></g>`,
};

/** Jagged cracks, and something that comes out of the wall. Each level adds to the one before. */
function damage(id: RoomId, w: number, h: number) {
  const crack = (x: number, y: number, s: number) => `<path d="M${x} ${y}l${12 * s} ${20 * s} ${-10 * s} ${14 * s} ${18 * s} ${20 * s} ${-6 * s} ${22 * s}M${x + 2 * s} ${y + 34 * s}l${-18 * s} ${12 * s}M${x + 20 * s} ${y + 54 * s}l${20 * s} ${4 * s}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`;
  const drops = (x: number, y: number, fill: string) => range(3).map((i) => `<path class="gremlin-drop" style="animation-delay:${-i * 0.4}s" d="M${x + i * 20} ${y}q9 14 0 19-9-5 0-19z" fill="${fill}"/>`).join('');
  const sparks = (x: number, y: number) => `<path class="gremlin-spark" d="M${x} ${y}l5-22 5 18 16-16-8 20 20 0-18 10 14 14-19-6-4 20-7-18-14 12 6-18-18-2z" fill="${SUN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  const wet = id === 'pool' || id === 'laundry' || id === 'boiler' || id === 'kitchen';
  const hurt = (x: number, y: number) => (wet ? drops(x - 20, y, id === 'kitchen' ? '#8fd14f' : '#bfe6ff') : sparks(x, y));
  const top = id === 'roof' ? 126 : 6;
  const size = id === 'roof' ? 0.4 : 1;
  return `<g class="gremlin-c1">${crack(w * 0.3, top, size)}${hurt(w * 0.36, h * 0.42)}</g>
    <g class="gremlin-c2">${crack(w * 0.68, top, size)}${hurt(w * 0.72, h * 0.46)}</g>
    <g class="gremlin-c3">${crack(w * 0.5, top, size * 1.2)}${crack(w * 0.9, top, size)}${hurt(w * 0.52, h * 0.6)}<path d="M0 0h${w}v${h}H0z" fill="#3a0f1a" opacity=".28"/></g>`;
}

/** Set `data-cracks` on a parent to show the damage. */
export function roomArt(id: RoomId) {
  const { w, h } = PLAN[id];
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="${id === 'roof' ? 'xMinYMid' : 'xMidYMid'} slice" aria-hidden="true">${ART[id]}${damage(id, w, h)}</svg>`;
}

export const CRACK = `<svg viewBox="0 0 30 40" aria-hidden="true"><path d="M17 2L8 15l10 6L9 38M18 21l8 5M8 15l-6 5" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const HAT = `<g ${line}><path d="M34 26q2-26 40-26t40 26z" fill="${TOMATO}"/><path d="M32 24h84v14H32z" fill="${SUN}"/><circle cx="74" cy="0" r="6" fill="${SUN}"/></g>`;
const COAT = `<g ${line}><path d="M20 200q-6-74 54-76 60 2 54 76z" fill="${NAVY}"/><path d="M74 126v74" stroke="${SUN}" stroke-width="3"/><circle cx="60" cy="150" r="5" fill="${SUN}"/><circle cx="88" cy="150" r="5" fill="${SUN}"/><circle cx="60" cy="176" r="5" fill="${SUN}"/><circle cx="88" cy="176" r="5" fill="${SUN}"/><path d="M48 130l26 14 26-14-8-10H56z" fill="${TOMATO}"/></g>`;

/** Anybody of the staff. Their face stays hidden. */
export const PORTER = `<svg viewBox="0 -8 148 210" aria-hidden="true">${COAT}<circle cx="74" cy="74" r="46" fill="#cfd6e6" ${line}/>${HAT.replace('<g ', '<g transform="translate(0 8)" ')}<text x="74" y="108" font-family="Chango" font-size="54" text-anchor="middle" fill="${NAVY}">?</text></svg>`;

const gremlinFace = `<g ${line}><path d="M36 74Q4 60-14 22q44 0 62 26zM112 74q32-14 50-52-44 0-62 26z" fill="${GREEN}"/><path d="M28 60Q12 48 2 34q22 4 36 16zM120 60q16-12 26-26-22 4-36 16z" fill="#c4708a" stroke-width="2"/>
  <path d="M28 74q0-44 46-44t46 44q0 48-46 50-46-2-46-50z" fill="${GREEN}"/><circle cx="54" cy="70" r="17" fill="${SUN}"/><circle cx="94" cy="70" r="17" fill="${SUN}"/></g><g class="gremlin-eyes"><ellipse cx="56" cy="71" rx="5" ry="12" fill="${INK}"/><ellipse cx="92" cy="71" rx="5" ry="12" fill="${INK}"/></g>
  <g ${line}><path d="M40 96q34 20 68 0-4 26-34 26T40 96z" fill="${INK}"/><path d="M48 100l6 10 7-7 7 9 7-9 7 9 7-9 6 7 6-10" fill="${PAPER}" stroke-width="2"/><path d="M70 84q4-6 8 0" fill="none"/></g>`;

export const GREMLIN = `<svg viewBox="-20 -8 188 210" aria-hidden="true">${COAT}${gremlinFace}${HAT}
  <g ${line}><path d="M20 160q-26 0-30-34l8 8 2-14 8 12 6-12q10 22 18 26zM128 160q26 0 30-34l-8 8-2-14-8 12-6-12q-10 22-18 26z" fill="${GREEN}"/></g></svg>`;

/** The photo on a staff card. Both kinds have the same colours, so from the sofa they look alike. */
export const badge = (gremlin: boolean) => `<svg viewBox="0 -8 148 210" aria-hidden="true">${COAT}${gremlin ? `<path d="M30 78L10 48l30 8zM118 78l20-30-30 8z" fill="#e8c39a" ${line}/>` : ''}
  <circle cx="74" cy="74" r="46" fill="#e8c39a" ${line}/>${HAT.replace('<g ', '<g transform="translate(0 8)" ')}<circle cx="56" cy="74" r="6" fill="${INK}"/><circle cx="92" cy="74" r="6" fill="${INK}"/>
  ${gremlin ? `<path d="M50 92q24 18 48 0l-7 8-5-4-6 8-6-6-6 6-6-8-5 4z" fill="${PAPER}" ${line}/>` : `<path d="M54 94q20 14 40 0" fill="none" ${line}/>`}</svg>`;

const HAIR = [
  'M34 74q-6-50 40-50t40 50q-12-24-40-26-28 2-40 26z', 'M40 60q4-30 34-30t34 30q-16-10-34-10t-34 10z', 'M28 96q-10-74 46-74t46 74q-10-6-12-34-34-4-52-16-8 40-28 50z',
  'M36 62l-8-22 16 8 4-20 14 14 12-20 12 20 14-14 4 20 16-8-8 22q-38-20-76 0z',
];
const HAIRS = ['#d9d9e6', '#8a5a35', INK, '#c9713a', '#f0c65f', '#b06fc4'];
const SKIN = ['#f0c9a0', '#c98d5e', '#8c5a3c', '#f6d7bd'];
const CLOTHES = ['#5cb8ff', '#ff8fb8', '#3fc7a0', '#c4a1e8', '#f2a03d', '#9fb3c8'];
const EXTRA = [
  `<g fill="none" ${line}><circle cx="57" cy="78" r="14"/><circle cx="91" cy="78" r="14"/><path d="M71 78h6"/></g>`,
  `<path d="M50 98q12-12 24 0 12-12 24 0-10 14-24 4-14 10-24-4z" fill="${INK}"/>`,
  `<g ${line}><circle cx="91" cy="78" r="16" fill="#bfe6ff" fill-opacity=".5"/><path d="M107 82q10 20 0 40" fill="none" stroke-width="3"/></g>`,
  `<path d="M44 22q-8-22 8-20l60 14q14 6 2 14z" fill="${SKY}" ${line}/><circle cx="118" cy="24" r="9" fill="${PAPER}" ${line}/>`,
  '',
];

/** One of the guests who saw something, in pyjamas. */
export function guestArt(i: number) {
  const sleepy = GUESTS[i].wrongIn === 3;
  return `<svg viewBox="0 -8 148 210" aria-hidden="true"><path d="M16 200q-4-74 58-76 62 2 58 76z" fill="${CLOTHES[i % 6]}" ${line}/><path d="M44 134v66M74 144v56M104 134v66" stroke="${PAPER}" stroke-width="6" opacity=".7"/><path d="M46 130l28 16 28-16" fill="none" ${line}/>
    <circle cx="74" cy="78" r="44" fill="${SKIN[(i * 3 + 1) % 4]}" ${line}/><path d="${HAIR[(i * 5 + 2) % 4]}" fill="${HAIRS[(i * 7) % 6]}" ${line}/>
    <circle cx="57" cy="79" r="9" fill="#fff"/><circle cx="91" cy="79" r="9" fill="#fff"/><circle cx="58" cy="81" r="4.5" fill="${INK}"/><circle cx="90" cy="81" r="4.5" fill="${INK}"/>${sleepy ? `<path d="M46 76q11-10 22 0zM80 76q11-10 22 0z" fill="${INK}"/>` : ''}
    <path d="${i % 2 ? 'M62 106q12 8 24 0' : 'M66 104a8 7 0 1 0 16 0 8 7 0 1 0-16 0'}" fill="${i % 2 ? 'none' : INK}" ${line}/>${EXTRA[i % 5]}</svg>`;
}
