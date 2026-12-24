import { ROLE, type Role } from '../../games/badnight/roles.ts';
import { h } from './dom.ts';
import './badnight.css';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const TOMATO = '#f2553d';
const SUN = '#ffc63a';
const MINT = '#3fc7a0';
const SKY = '#5cb8ff';
const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const thin = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none"`;

const eye = (x: number, y: number, r: number, dx = 0, dy = 0, white = '#fff') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${white}" stroke="${INK}" stroke-width="4"/><circle cx="${x + dx}" cy="${y + dy}" r="${r * 0.42}" fill="${INK}"/>`;
const blush = (x: number, y: number, fill = TOMATO) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="7" fill="${fill}" opacity=".45"/>`;

const DRAWN: Record<Role, { back: string; art: string }> = {
  wolf: {
    back: '#7a2338',
    art: `<circle cx="150" cy="42" r="30" fill="${SUN}"/><path d="M22 204c0-40 30-58 78-58s78 18 78 58z" fill="#3c5a78" ${S}/><path d="M74 152l26 20 26-20 6 14-32 34-32-34z" fill="${PAPER}" ${S}/>
      <path d="M46 72L34 14l40 26h52l40-26-12 58q14 12 14 34l12 8-14 8 4 14-18 2q-18 24-48 24t-48-24l-18-2 4-14-14-8 12-8q0-22 14-34z" fill="#8a7a6c" ${S}/>
      <path d="M46 28l4 28 16-12zM154 28l-4 28-16-12z" fill="#d9a3a0"/><path d="M62 118q8-26 38-26t38 26-10 40-28 14-28-14-10-40z" fill="#d8c7b0" ${S}/>
      ${eye(76, 80, 14, 3, 3, '#ffe9a0')}${eye(124, 80, 14, -3, 3, '#ffe9a0')}<path d="M58 62l28 8M142 62l-28 8" ${S}/><path d="M86 102q14-9 28 0-3 13-14 13t-14-13z" fill="${INK}"/>
      <path d="M72 128q28 16 56 0-4 30-28 30t-28-30z" fill="${INK}"/><path d="M76 131l8 14 7-10 9 12 9-12 7 10 8-14q-24 12-48 0z" fill="#fff"/>
      <g fill="${PAPER}" stroke="${INK}" stroke-width="3.5"><circle cx="136" cy="132" r="9"/><circle cx="149" cy="138" r="8"/><circle cx="140" cy="146" r="8"/></g>`,
  },
  fan: {
    back: '#8c3a63',
    art: `<path d="M26 204c2-36 28-50 74-50s72 14 74 50z" fill="${SUN}" ${S}/><path d="M58 150q42 28 84 0l6 16q-48 34-96 0z" fill="${TOMATO}" ${S}/><path d="M70 160l-4 14M92 168v15M116 167l2 14M136 160l6 12" ${thin}/><path d="M66 170l-8 34h26l4-28z" fill="${TOMATO}" ${S}/>
      <path d="M48 98q0-52 52-52t52 52-22 62-60 0-22-62z" fill="#f0b48c" ${S}/><path d="M44 100q-6-56 56-58t56 58q-12-10-14-28-22 12-46 0-8 14-34 10-10 6-18 18z" fill="#6b3b23" ${S}/>
      <path d="M50 58q50-34 100 0" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M50 56L42 8l36 26zM150 56l8-48-36 26z" fill="#8a7a6c" ${S}/><path d="M52 24l4 20 12-8zM148 24l-4 20-12-8z" fill="${TOMATO}"/>
      ${eye(80, 98, 15, 0, -4)}${eye(122, 98, 15, 0, -4)}<path d="M72 126h58q-2 30-29 30t-29-30z" fill="${INK}"/><path d="M86 150q15-12 30 0-14 9-30 0z" fill="${TOMATO}"/><path d="M78 127h46v7H78z" fill="#fff"/>
      <path d="M52 112l-20-6M52 120l-22 3M150 112l18-6M150 120l20 3" ${thin}/><path d="M95 112l12 0-6 7z" fill="${INK}"/>
      <path d="M150 204l-6-38h44l-6 38z" fill="${SUN}" ${S}/><path d="M140 146q-8-14 2-20 6-4 10 4-2-20 9-20 8 0 8 16 2-16 10-14 10 2 4 20 8-8 13 0 4 8-4 20-2 22-26 22-22 0-26-28z" fill="#8a7a6c" ${S}/><path d="M156 152q10-14 20 0 2 10-10 10t-10-10z" fill="${TOMATO}" stroke="${INK}" stroke-width="3.5"/>`,
  },
  twin: {
    back: '#2f7a86',
    art: `<path d="M8 204c0-40 22-54 46-54 20 0 36 6 46 18 10-12 26-18 46-18 24 0 46 14 46 54z" fill="${TOMATO}" ${S}/><path d="M10 184h180" stroke="${PAPER}" stroke-width="12"/><path d="M8 204c0-40 22-54 46-54 20 0 36 6 46 18 10-12 26-18 46-18 24 0 46 14 46 54z" fill="none" ${S}/>
      ${[0, 1].map((i) => `<g transform="${i ? 'translate(200 0) scale(-1 1) rotate(6 56 150)' : 'rotate(-3 56 150)'}"><path d="M14 104q0-46 42-46t42 46-16 54-52 0-16-54z" fill="#ffd2a8" ${S}/><path d="M10 104Q6 46 56 46t46 58l-14-16H24z" fill="${SUN}" ${S}/><path d="M34 60v26M50 54v32M66 54v32M82 62v24" ${thin} opacity=".5"/>
        ${eye(42, 108, 11, 5, 1)}${eye(72, 108, 11, 5, 1)}${blush(30, 128)}${blush(84, 128)}<path d="M46 136q12 12 24 0" ${thin}/><path d="M52 136v8h9v-7" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M58 118l3 7h-6" ${thin}/></g>`).join('')}`,
  },
  neighbour: {
    back: '#4a7a4f',
    art: `<path d="M20 204c4-38 32-52 80-52s76 14 80 52z" fill="#b48ad0" ${S}/><g fill="${PAPER}"><circle cx="58" cy="182" r="6"/><circle cx="92" cy="192" r="6"/><circle cx="140" cy="180" r="6"/><circle cx="118" cy="170" r="5"/></g>
      <path d="M46 98q0-54 54-54t54 54-22 64-64 0-22-64z" fill="#f3c9ae" ${S}/>
      <g fill="#ff8fb8" ${S}>${[[46, 70, -30], [66, 44, -16], [100, 32, 0], [134, 44, 16], [154, 70, 30]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 19}" y="${y - 14}" width="38" height="28" rx="12"/><path d="M${x - 8} ${y - 12}v24M${x + 6} ${y - 12}v24" stroke-width="3"/></g>`).join('')}</g>
      <path d="M58 88h34v26H58zM108 88h34v26h-34zM90 94h20v12H90z" fill="#59648a" ${S}/><circle cx="72" cy="101" r="25" fill="#30365e" ${S}/><circle cx="128" cy="101" r="25" fill="#30365e" ${S}/><circle cx="72" cy="101" r="17" fill="#cfeaff"/><circle cx="128" cy="101" r="17" fill="#cfeaff"/><circle cx="75" cy="102" r="8" fill="${INK}"/><circle cx="125" cy="102" r="8" fill="${INK}"/><path d="M62 94q3-6 9-7M118 94q3-6 9-7" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
      <path d="M88 144q12-9 24 0-12 10-24 0z" fill="${TOMATO}" ${S}/><circle cx="126" cy="146" r="3.5" fill="#8a5a3c"/>
      <path d="M46 158q-14-34 4-42l18 8q-2 18-10 36zM154 158q14-34-4-42l-18 8q2 18 10 36z" fill="#f3c9ae" ${S}/>`,
  },
  pickpocket: {
    back: '#55507e',
    art: `<path d="M24 204c2-40 30-54 76-54s74 14 76 54z" fill="#33384f" ${S}/><path d="M28 180h146M34 164h132" stroke="${PAPER}" stroke-width="8"/><path d="M24 204c2-40 30-54 76-54s74 14 76 54z" fill="none" ${S}/>
      <path d="M52 96q0-46 48-46t48 46q0 38-20 58-28 22-56 0-20-20-20-58z" fill="#e5b48a" ${S}/><path d="M36 78q6-50 64-50t64 44q6 8-4 12-60-20-124-6z" fill="#7a5a3a" ${S}/><path d="M30 86q64-24 104-6-50 6-98 18-14-4-6-12z" fill="#5c4228" ${S}/><path d="M100 28v42M66 38l8 36M134 38l-4 34" ${thin} opacity=".5"/>
      <path d="M48 98q52-14 104 0l-4 24q-22 12-40-4-8-5-16 0-18 16-40 4z" fill="${INK}"/>${eye(76, 110, 11, 5, 0)}${eye(124, 110, 11, 5, 0)}
      <path d="M78 142q26 14 46-6" ${thin}/><path d="M76 136l3 9M112 142l7 1" ${thin}/><path d="M98 122l-4 10h9" ${thin}/><g fill="${INK}" opacity=".35"><circle cx="70" cy="146" r="2"/><circle cx="78" cy="154" r="2"/><circle cx="90" cy="158" r="2"/><circle cx="104" cy="159" r="2"/><circle cx="118" cy="153" r="2"/></g>
      <path d="M152 204l-8-36q2-14 14-12l24 6q10 6 6 18l-8 24z" fill="#33384f" ${S}/><g transform="rotate(14 160 124)"><rect x="140" y="92" width="42" height="58" rx="6" fill="${PAPER}" ${S}/><path d="M161 106l10 14-10 14-10-14z" fill="${TOMATO}"/></g><path d="M140 160q-6-16 8-16h32q10 4 6 18z" fill="${PAPER}" ${S}/><path d="M152 146v12M164 146v13M175 147v13" ${thin}/>`,
  },
  postman: {
    back: '#2f5f96',
    art: `<path d="M22 204c4-38 32-52 78-52s74 14 78 52z" fill="#2c3f78" ${S}/><path d="M100 156v48" ${S}/><circle cx="110" cy="174" r="4" fill="${SUN}"/><circle cx="110" cy="192" r="4" fill="${SUN}"/>
      <path d="M50 96q0-46 50-46t50 46q0 34-20 56-30 22-60 0-20-22-20-56z" fill="#f6c39c" ${S}/><path d="M44 70q-6-44 56-44t56 44q-56-18-112 0z" fill="#2c3f78" ${S}/><path d="M40 82q60-30 120 0-60-8-120 0z" fill="${INK}" ${S}/><path d="M86 44q8-14 22-4l10-6v22l-10-6q-10 10-22 2-6-4 0-8z" fill="${SUN}" ${S}/>
      ${eye(78, 100, 16, 6, 4)}${eye(122, 100, 16, -7, -4)}<ellipse cx="100" cy="122" rx="13" ry="10" fill="${TOMATO}" ${S}/>
      <path d="M100 132c-12-6-30-2-46 12 4 8 14 10 24 7 10-2 18-6 22-11 4 5 12 9 22 11 10 3 20 1 24-7-16-14-34-18-46-12z" fill="#7a4b22" ${S}/><path d="M92 156q8 5 16 0" ${thin}/>
      ${[[16, 34, -20], [170, 26, 18], [172, 120, -14], [8, 128, 16]].map(([x, y, a]) => `<g transform="rotate(${a} ${x + 12} ${y + 10})"><path d="M${x - 8} ${y}h40v27h-40z" fill="${PAPER}" ${S}/><path d="M${x - 8} ${y}l20 15 20-15" ${thin}/></g>`).join('')}`,
  },
  sleepwalker: {
    back: '#34508a',
    art: `<path d="M34 204c2-40 28-52 66-52s64 12 66 52z" fill="#cfe3f2" ${S}/><path d="M60 158l-6 46M84 154l-2 50M116 154l2 50M140 158l6 46" stroke="${SKY}" stroke-width="6"/><path d="M34 204c2-40 28-52 66-52s64 12 66 52z" fill="none" ${S}/>
      <path d="M50 98q0-48 50-48t50 48-22 60-56 0-22-60z" fill="#ffd2b4" ${S}/><path d="M46 84Q40 26 104 18q56-2 74 62 2 20-10 22-10 0-10-18-4-24-22-30 12 14 16 32-52-18-106-2z" fill="${TOMATO}" ${S}/><path d="M66 44q36-20 74 0M52 64q46-20 92 0" stroke="${PAPER}" stroke-width="7" fill="none"/><circle cx="168" cy="104" r="14" fill="${PAPER}" ${S}/><path d="M42 90q56-22 114 0" stroke="${PAPER}" stroke-width="14" fill="none" stroke-linecap="round"/>
      <path d="M66 108q11 10 22 0M112 108q11 10 22 0" fill="none" ${S}/><path d="M68 114l-3 6M77 116v7M86 114l3 6M114 114l-3 6M123 116v7M132 114l3 6" ${thin}/>${blush(64, 130)}${blush(136, 130)}<ellipse cx="100" cy="140" rx="9" ry="11" fill="${INK}"/><circle cx="118" cy="126" r="13" fill="#cfeaff" opacity=".85" stroke="${INK}" stroke-width="3"/><path d="M112 122q2-5 6-5" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M20 176q-10-22 6-26l34 4 4 24-30 6z" fill="#cfe3f2" ${S}/><path d="M22 176q-20 2-18-14 4-12 18-10z" fill="#ffd2b4" ${S}/><path d="M176 186q14-20 0-26l-34-2-6 22 28 12z" fill="#cfe3f2" ${S}/><path d="M174 186q18 4 20-12-2-12-18-13z" fill="#ffd2b4" ${S}/>
      <g fill="none" stroke="${PAPER}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 26h20L12 50h20M40 14h13L40 30h13"/></g>`,
  },
  baker: {
    back: '#a8642c',
    art: `<path d="M22 204c2-38 30-52 78-52s76 14 78 52z" fill="${PAPER}" ${S}/><path d="M72 152l28 18 28-18v14l-28 16-28-16z" fill="${SKY}" ${S}/>
      <path d="M48 104q0-42 52-42t52 42q0 36-22 54-30 20-60 0-22-18-22-54z" fill="#f6c9a4" ${S}/><path d="M56 78Q30 74 30 50t28-24q10-20 42-20t42 20q28 0 28 24t-26 28l-2 10q-42-14-84 0z" fill="#fff" ${S}/><path d="M80 34q-6 14 0 34M120 34q6 14 0 34M100 28v38" ${thin} opacity=".4"/>
      ${eye(76, 106, 18, 0, 0)}${eye(124, 106, 18, 0, 0)}<path d="M60 102l7 3M60 112l6-2M92 102l-6 3M108 102l7 3M140 102l-7 3M140 112l-7-2" stroke="${TOMATO}" stroke-width="2.5" stroke-linecap="round"/><path d="M60 128q16 9 32 0M108 128q16 9 32 0" stroke="#8d6aa0" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M82 148q9-7 18 0t18 0" fill="none" ${S}/><circle cx="100" cy="130" r="6" fill="#e39a7a"/><g fill="#fff" opacity=".9"><circle cx="56" cy="140" r="7"/><circle cx="66" cy="148" r="5"/><circle cx="144" cy="134" r="6"/></g>
      <g transform="rotate(-38 158 158)"><rect x="104" y="142" width="104" height="30" rx="15" fill="#e2a04c" ${S}/><path d="M126 146l10 14M146 146l10 14M166 146l10 14" stroke="${PAPER}" stroke-width="5" stroke-linecap="round"/></g><path d="M132 192q-6-16 8-20l14 4q10 8 2 22z" fill="#f6c9a4" ${S}/>`,
  },
  constable: {
    back: '#3a4f6b',
    art: `<path d="M22 204c4-38 32-52 78-52s74 14 78 52z" fill="#26304f" ${S}/><path d="M64 158h72l-8 14H72z" fill="#1d1a2f"/><circle cx="100" cy="186" r="5" fill="${SUN}" stroke="${INK}" stroke-width="3"/>
      <path d="M50 102q0-42 50-42t50 42q0 34-20 54-30 20-60 0-20-20-20-54z" fill="#eeb48c" ${S}/><path d="M48 84Q46 14 100 10q54 4 52 74-52-16-104 0z" fill="#26304f" ${S}/><path d="M38 92q62-28 124 0-62-6-124 0z" fill="#26304f" ${S}/><circle cx="100" cy="10" r="7" fill="${SUN}" ${S}/><path d="M100 32l6 11 12 2-9 9 3 13-12-6-12 6 3-13-9-9 12-2z" fill="${SUN}" ${S}/>
      ${eye(78, 108, 13, 4, 1)}${eye(122, 104, 16, 4, 1)}<path d="M62 94l28 6" ${S}/><path d="M108 84q16-10 30 2" fill="none" ${S}/><path d="M98 112q10 6 0 14" ${thin}/>
      <path d="M100 128c-14-8-38-2-54-10 2 18 16 28 34 26 10-1 16-4 20-9 4 5 10 8 20 9 18 2 32-8 34-26-16 8-40 2-54 10z" fill="#c4552d" ${S}/>
      <g transform="translate(10 122)"><path d="M10 10q14-22 28 0" ${thin}/><path d="M4 14h40v8H4zM4 62h40v9H4z" fill="${INK}"/><path d="M8 22h32v40H8z" fill="${SUN}" ${S}/><path d="M24 32q11 14 0 22-11-8 0-22z" fill="${TOMATO}"/></g><path d="M8 204q-2-14 12-14h20q10 2 8 14z" fill="#eeb48c" ${S}/>`,
  },
  shepherd: {
    back: '#5f7d3a',
    art: `<path d="M170 204V52q0-28-20-28-16 0-16 16" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><path d="M170 204V52q0-28-20-28-16 0-16 16" fill="none" stroke="#a9743f" stroke-width="7" stroke-linecap="round"/>
      <path d="M14 204c4-36 32-50 76-50s70 14 74 50z" fill="#7a5a3a" ${S}/><path d="M42 92q0-40 48-40t48 40v26H42z" fill="#e0a67c" ${S}/>
      <path d="M40 104q-6 60 26 80 24 14 48 0 32-20 26-80-10 14-26 12-24-8-48 0-18 2-26-12z" fill="#dfe3e6" ${S}/><path d="M62 140q4 24 14 34M90 146v36M118 140q-4 24-14 34" ${thin} opacity=".45"/><path d="M74 128q16-10 32 0-16 12-32 0z" fill="${INK}"/>
      <path d="M50 66q-4-46 40-46t40 46z" fill="#b98a52" ${S}/><path d="M10 72q80-26 160 0-10 14-34 10-46-10-92 0-24 4-34-10z" fill="#b98a52" ${S}/><path d="M50 60q40-12 80 0" stroke="${TOMATO}" stroke-width="8" fill="none"/>
      ${eye(72, 98, 11, 3, 2)}${eye(108, 98, 11, -3, 2)}<path d="M54 84l28 8M126 84l-28 8" stroke="#dfe3e6" stroke-width="9" stroke-linecap="round"/><ellipse cx="90" cy="112" rx="10" ry="8" fill="#d4856a" ${S}/>
      <path d="M118 204q-4-30 6-36l-2-22 16 12h16l16-12-2 24q12 10 6 34z" fill="#3a3a4c" ${S}/><path d="M138 178q8-8 16 0l4 26h-24z" fill="${PAPER}"/><circle cx="136" cy="176" r="5" fill="#fff"/><circle cx="157" cy="176" r="5" fill="#fff"/><circle cx="137" cy="177" r="2.5" fill="${INK}"/><circle cx="156" cy="177" r="2.5" fill="${INK}"/><ellipse cx="146" cy="188" rx="6" ry="4.5" fill="${INK}"/><path d="M142 196q4 4 9 0v8h-9z" fill="${TOMATO}"/>`,
  },
  tourist: {
    back: '#c8862a',
    art: `<path d="M20 204c4-38 32-52 80-52s76 14 80 52z" fill="${MINT}" ${S}/><g fill="${TOMATO}">${[[44, 184], [70, 196], [136, 194], [158, 180]].map(([x, y]) => `<path d="M${x} ${y - 11}l4 7 8-1-5 6 4 8-8-3-7 4 1-8-6-6 8-1z"/>`).join('')}</g><path d="M74 152l26 20 26-20" fill="#ff9d8a" ${S}/>
      <path d="M46 98q0-46 54-46t54 46q0 38-22 58-32 20-64 0-22-20-22-58z" fill="#ff9d8a" ${S}/><path d="M66 88h68v20q-34 10-68 0z" fill="#ffd2b4"/>
      <path d="M58 60q-2-42 42-42t42 42z" fill="${PAPER}" ${S}/><path d="M22 66q78-24 156 0 4 12-12 12-66-14-132 0-16 0-12-12z" fill="${PAPER}" ${S}/><path d="M58 54q42-12 84 0" stroke="${SKY}" stroke-width="9" fill="none"/>
      ${eye(80, 98, 14, -3, -5)}${eye(120, 98, 14, -3, -5)}<path d="M64 82l22-6M136 82l-22-6" ${S}/><path d="M80 142q20-20 40 0" fill="none" ${S}/><path d="M100 110q-10 14 2 14" ${thin}/><path d="M140 104q8 12 0 16-8-4 0-16z" fill="${SKY}" stroke="${INK}" stroke-width="3"/>
      <path d="M62 154l22 26M138 154l-22 26" ${S}/><rect x="70" y="168" width="60" height="34" rx="6" fill="#4a4a5c" ${S}/><path d="M84 168v-7h18v7z" fill="#4a4a5c" ${S}/><circle cx="102" cy="185" r="12" fill="#cfeaff" ${S}/><circle cx="102" cy="185" r="5" fill="${INK}"/><circle cx="121" cy="176" r="3" fill="${TOMATO}"/>`,
  },
  farmer: {
    back: '#3f8a68',
    art: `<path d="M22 204c4-38 32-52 78-52s74 14 78 52z" fill="${TOMATO}" ${S}/><path d="M30 178h140M50 160v44M150 160v44" stroke="#b33526" stroke-width="6"/><path d="M66 154l-2 50h72l-2-50-12 0v22H78v-22z" fill="#4a6fa8" ${S}/>
      <path d="M50 98q0-46 50-46t50 46q0 38-20 56-30 20-60 0-20-18-20-56z" fill="#f6c39c" ${S}/><path d="M60 62q-2-44 40-44t40 44z" fill="${SUN}" ${S}/><path d="M18 70q82-28 164 0-4 14-24 12-58-14-116 0-20 2-24-12z" fill="${SUN}" ${S}/><path d="M62 56q38-12 76 0" stroke="${TOMATO}" stroke-width="8" fill="none"/><path d="M36 72l10 4M60 68l8 5M126 72l10-4M150 76l10-4" ${thin} opacity=".5"/>
      ${eye(80, 102, 12, 0, 0)}${eye(120, 102, 12, 0, 0)}<g fill="#c9784a"><circle cx="64" cy="122" r="3"/><circle cx="72" cy="127" r="3"/><circle cx="128" cy="127" r="3"/><circle cx="136" cy="122" r="3"/></g><path d="M78 134q22 22 44 0z" fill="${INK}" ${S}/><path d="M92 137h9v8h-9z" fill="#fff"/><ellipse cx="100" cy="120" rx="9" ry="7" fill="#e39a7a" ${S}/><path d="M116 140l34 14M146 148l10-2M148 154l6 8" stroke="#d9a441" stroke-width="4" stroke-linecap="round"/>
      <g transform="translate(-4 4)"><path d="M38 134q-22-24-14-34 10 2 14 16 0-22 12-22 8 10-2 26 12-10 18-2-2 14-22 18z" fill="#5fae4a" ${S}/><path d="M14 158q0-26 28-26t28 26q0 22-22 32l-6 14-6-14q-22-10-22-32z" fill="#f3e6f2" ${S}/><path d="M14 156q2-24 28-24t28 24q-28 12-56 0z" fill="#b65a9c"/><circle cx="33" cy="164" r="4" fill="${INK}"/><circle cx="52" cy="164" r="4" fill="${INK}"/><path d="M36 176q6 5 12 0" ${thin}/></g>`,
  },
};

/** A portrait without a frame, on its own colour when `back` is set. */
export const portrait = (role: Role, back = true) =>
  `<svg viewBox="0 0 200 200" aria-hidden="true">${back ? `<rect width="200" height="200" fill="${DRAWN[role].back}"/><circle cx="100" cy="104" r="84" fill="#fff" opacity=".12"/>` : ''}${DRAWN[role].art}</svg>`;

export const SHEEP_ART = `<svg viewBox="0 0 220 180" aria-hidden="true"><path d="M70 130v36M94 136v32M138 136v32M160 130v36" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M60 138q-26 2-26-24-18-14-2-34-4-26 22-28 8-24 34-16 18-20 42-4 26-10 38 12 26 4 22 30 16 18-2 32 0 28-28 28-16 16-34 4-20 14-36 0-16 10-30 0z" fill="${PAPER}" ${S}/>
  <path d="M70 84q12 14 24 0M118 64q12 14 24 0M116 108q12 12 24 0" ${thin} opacity=".4"/><path d="M36 60q-16-8-26 4 4 14 22 12zM72 58q16-10 26 2-4 14-22 12z" fill="#4a4458" ${S}/><path d="M32 66q2-20 22-20t24 20l-4 38q-6 16-20 16t-20-16z" fill="#4a4458" ${S}/><circle cx="45" cy="76" r="9" fill="#fff"/><circle cx="65" cy="76" r="9" fill="#fff"/><circle cx="47" cy="78" r="4" fill="${INK}"/><circle cx="63" cy="78" r="4" fill="${INK}"/><path d="M48 104q7 5 14 0" stroke="${PAPER}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M36 48q18-20 38 0-8 12-18 6-12 8-20-6z" fill="${PAPER}" ${S}/></svg>`;

/** What is left of a sheep in the morning. */
export const REMAINS = `<svg viewBox="0 0 220 110" aria-hidden="true"><ellipse cx="110" cy="92" rx="96" ry="14" fill="#000" opacity=".2"/><g fill="${PAPER}" ${S}><circle cx="60" cy="76" r="17"/><circle cx="84" cy="66" r="15"/><circle cx="154" cy="80" r="14"/><circle cx="176" cy="74" r="10"/></g>
  <path d="M96 86l40-20" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M96 86l40-20" stroke="${PAPER}" stroke-width="9" stroke-linecap="round"/><g fill="${PAPER}" ${S}><circle cx="92" cy="82" r="8"/><circle cx="96" cy="94" r="8"/><circle cx="136" cy="58" r="8"/><circle cx="142" cy="69" r="8"/></g><path d="M20 90q0-22 16-22t16 22z" fill="${SUN}" ${S}/><circle cx="36" cy="93" r="5" fill="${INK}"/></svg>`;

/** The closed card: a moon and a sheep that looks at it, the same for everybody. */
export const SEAL = `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="35" fill="${SUN}" stroke="${INK}" stroke-width="4"/><circle cx="26" cy="28" r="6" fill="#e6ab1e"/><circle cx="54" cy="22" r="4" fill="#e6ab1e"/><path d="M22 62q-8-2-6-10-4-8 6-10 2-9 12-7 8-6 15 1 10-1 10 8 7 7-1 12 0 8-9 7-12 5-27-1z" fill="${PAPER}" stroke="${INK}" stroke-width="3.5"/><path d="M50 42q0-8 9-8t9 8l-2 11q-7 8-14 0z" fill="#4a4458" stroke="${INK}" stroke-width="3.5"/><circle cx="56" cy="43" r="2.4" fill="#fff"/><circle cx="63" cy="43" r="2.4" fill="#fff"/><path d="M28 63v8M46 64v7" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/></svg>`;

const BACK = `<svg viewBox="0 0 100 140" aria-hidden="true"><rect width="100" height="140" fill="#3a3780"/><g fill="none" stroke="#5a56ac" stroke-width="3">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${-40 + i * 25} 150L${60 + i * 25}-10M${-40 + i * 25}-10L${60 + i * 25} 150"/>`).join('')}</g><rect x="7" y="7" width="86" height="126" rx="6" fill="none" stroke="${SUN}" stroke-width="3"/><g transform="translate(18 38) scale(.8)">${SEAL.replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;


/** A card of 5em x 7em with both sides, sized by its font-size. Add `badnight-shut` to see its back. */
export function roleCard(role: Role, cls = '') {
  return h('div.badnight-card', { class: `badnight-card ${cls}`, 'data-side': ROLE[role].side },
    h('div.badnight-face', {}, h('i', { html: portrait(role) }), h('b', {}, h('span', {}, ROLE[role].name))), h('div.badnight-back', { html: BACK }));
}

/** Without a role, so that nothing can be read in the page. */
export const closedCard = (cls = '') => h('div.badnight-card.badnight-shut', { class: `badnight-card badnight-shut ${cls}` }, h('div.badnight-back', { html: BACK }));

const HOUSES = [
  { wall: '#d98e5f', roof: '#8c3a3a' }, { wall: '#8fb3a0', roof: '#4a5a86' }, { wall: '#e0bd6a', roof: '#6b4a34' }, { wall: '#b792b8', roof: '#3f4a78' }, { wall: '#c9d0b0', roof: '#a3563a' },
];

/** A crooked house of 240x300 with an empty window, where the avatar goes. */
export function house(i: number) {
  const { wall, roof } = HOUSES[i % HOUSES.length];
  const lean = [-7, 6, -4, 8, -9][i % 5];
  return `<svg viewBox="0 0 240 300" aria-hidden="true"><path d="M${168 + lean} 74V22h26v66z" fill="#7d5a4a" ${S}/><path d="M${163 + lean} 16h36v12h-36z" fill="#5c4038" ${S}/>
    <path d="M26 100h188l-6 196H34z" fill="${wall}" ${S}/><path d="M36 122h14M184 150h16M40 262h16M182 236h14M176 282h18M44 210h10" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".25"/><path d="M30 112h180M34 288h172" stroke="${INK}" stroke-width="9" opacity=".25"/>
    <path d="M4 112Q50 84 ${84 + lean} 40 ${104 + lean} 12 ${120 + lean * 2} 8q18 6 34 32 40 46 82 72-14 14-32 4-22 12-42 0-22 12-42 0-22 12-42 0-22 12-42 0-18 10-32-4z" fill="${roof}" ${S}/>
    <path d="M70 78q12 10 24 0M112 78q12 10 24 0M154 80q10 10 22 2M92 54q12 10 24 0M132 54q10 10 20 2" ${thin} opacity=".45"/></svg>`;
}

/** The window of a house at night. The light goes on and off without a meaning. */
export const SHUTTERS = `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="4" y="4" width="112" height="112" rx="10" fill="#1b1a3a" ${S}/><rect class="badnight-light" x="7" y="7" width="106" height="106" rx="8" fill="${SUN}"/><path d="M60 4v112M4 60h112" ${S}/></svg>`;

export const MOON = `<svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="196" fill="#ffe9a8" opacity=".16"/><circle cx="200" cy="200" r="172" fill="#ffe9a8"/><path d="M200 28a172 172 0 1 1-120 295A190 190 0 0 0 200 28z" fill="#f3d27c" opacity=".55"/><g fill="#e3bd62"><circle cx="126" cy="130" r="30"/><circle cx="270" cy="104" r="17"/><circle cx="292" cy="236" r="36"/><circle cx="160" cy="292" r="22"/><circle cx="96" cy="222" r="13"/><circle cx="222" cy="180" r="12"/></g></svg>`;

/** Crooked roofs in the dark, across the whole TV. */
export const SKYLINE = `<svg viewBox="0 0 1920 420" preserveAspectRatio="none" aria-hidden="true"><path d="M0 420V250q160-90 330-40t360-20 380 30 400-50 450 60v190z" fill="#221f4d"/>
  <g fill="#17153a"><path d="M0 420V300l60-70 70 76v114zM150 420V280l84-110 78 116v134zM330 420v-96l70-50 60 54v92zM700 420v-90l54-66 70 70v86zM1180 420V320l60-56 62 60v96zM1330 420V270l70-96 90 104v142zM1520 420v-90l60-60 70 66v84zM1690 420V290l80-104 90 110 60 40v84z"/><path d="M880 420V190l20-8V120l44-116 44 116v62l20 8v230z"/><path d="M1240 330V240h22v60zM250 200v-60h22v70zM1440 230v-60h22v80zM1790 220v-60h22v80z"/><path d="M940 4V-20M930-10h22" stroke="#17153a" stroke-width="7"/></g>
  <g fill="${SUN}">${[[60, 316], [222, 262], [250, 330], [394, 340], [748, 344], [1232, 340], [1388, 262], [1420, 330], [1576, 342], [1762, 286], [1800, 340]].map(([x, y], i) => `<path class="badnight-light" style="animation-delay:${-i * 1.7}s" d="M${x} ${y}h20v28h-20z"/>`).join('')}<circle cx="944" cy="150" r="17" fill="#ffe9a8"/></g><path d="M944 150v-11M944 150l8 4" stroke="${INK}" stroke-width="4"/></svg>`;
