import { type HuntId, type PlaceId, type TrickId } from '../../games/smell/content.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const SUN = '#ffc63a';
const TOMATO = '#f2553d';
const MINT = '#3fc7a0';
const eye = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${PAPER}"/><circle class="smell-pupil" cx="${x}" cy="${y}" r="${r * 0.45}" fill="${INK}"/>`;

/** The creature: mostly nose. */
export const CREATURE = `<svg viewBox="0 0 260 240" aria-hidden="true">
  <path d="M62 196l-14 32h38l4-28zM110 206l-8 30h38l2-30zM156 206l6 30h36l-10-34zM196 192l18 32h30l-20-40z" fill="#4d3585"/>
  <path d="M76 54C60 34 52 16 60 4M182 52c18-18 26-34 20-46M126 40c-4-18 2-30 14-36" fill="none" stroke="#4d3585" stroke-width="9" stroke-linecap="round"/>
  <circle cx="60" cy="6" r="9" fill="#a8d84a"/><circle cx="202" cy="8" r="9" fill="#a8d84a"/><circle cx="142" cy="6" r="7" fill="#a8d84a"/>
  <path d="M130 34c70 0 116 54 116 112 0 46-46 68-116 68S14 192 14 146C14 88 60 34 130 34z" fill="#7a57c4"/>
  <path d="M130 154c56 0 96 6 108 20-14 28-54 40-108 40s-94-12-108-40c12-14 52-20 108-20z" fill="#9c7be0"/>
  <path d="M36 104l14 10M30 126l16 6M222 100l-14 12M230 124l-16 8M96 48l6 12M160 46l-6 12" stroke="#4d3585" stroke-width="6" stroke-linecap="round"/>
  <g class="smell-eyes">${eye(82, 74, 15)}${eye(128, 62, 19)}${eye(176, 74, 15)}</g>
  <path d="M62 170q68 38 136 0-6 36-68 36t-68-36z" fill="${INK}"/><path d="M76 176l10 20 12-14zM118 187l10 18 12-18zM168 182l10 15 10-22z" fill="${PAPER}"/><path d="M108 200q20-12 44 0-20 12-44 0z" fill="${TOMATO}"/>
  <g class="smell-nose"><path d="M130 84c46 0 74 20 74 46s-30 40-74 40-74-14-74-40 28-46 74-46z" fill="#ff8fb8"/><path d="M78 110q14-16 40-16" fill="none" stroke="#ffc4da" stroke-width="9" stroke-linecap="round"/>
  <ellipse cx="102" cy="136" rx="20" ry="17" fill="#8b2453"/><ellipse cx="158" cy="136" rx="20" ry="17" fill="#8b2453"/><path d="M96 150l-4 12M108 151l0 13M152 151l-2 13M166 149l5 12" stroke="#5c1637" stroke-width="4" stroke-linecap="round"/></g></svg>`;

const ART: Record<PlaceId, string> = {
  wreck: `<path d="M10 138q90-26 182 0v12H10z" fill="#2b2440"/><g transform="rotate(-16 100 90)"><path d="M34 118C30 70 70 26 156 30c10 40-10 88-60 96z" fill="#c3cedb"/><path d="M34 118C30 70 70 26 156 30c-50 14-92 44-98 92z" fill="#8d9bb0"/><path d="M156 30c-8-2-20-1-32 1 4 16 14 28 30 34 3-12 4-24 2-35z" fill="${TOMATO}"/>
    <circle cx="100" cy="74" r="17" fill="${INK}"/><circle cx="100" cy="74" r="11" fill="${SUN}" class="smell-glow"/><path d="M52 126l-34 16 6-40 16-14zM96 126l6 26-34-18z" fill="${TOMATO}"/><path d="M60 100l18 6-6 12 16 4" fill="none" stroke="${INK}" stroke-width="5"/></g>
    <g class="smell-smoke" fill="#6b6480"><circle cx="40" cy="58" r="11"/><circle cx="28" cy="36" r="14"/><circle cx="42" cy="14" r="10"/></g><path d="M172 132V84M158 94l14-12 14 12" stroke="${PAPER}" stroke-width="5" fill="none"/><circle cx="172" cy="78" r="7" fill="${TOMATO}" class="smell-glow"/>`,
  jungle: `<path d="M8 142q92-20 184 0v8H8z" fill="#15402f"/><path d="M44 142q8-50-4-80M104 142q-6-60 6-104M160 142q-8-40 2-66" fill="none" stroke="#6d3f5a" stroke-width="11" stroke-linecap="round"/>
    <path d="M40 66C16 34 2 46-2 66c18-8 30-6 42 0zM40 66C40 30 66 24 80 40c-20 2-30 10-40 26zM40 66C20 72 10 88 14 102c8-16 16-26 26-36zM40 66c22-2 36 10 36 26-10-12-22-20-36-26z" fill="#2f9b6a"/>
    <path d="M110 40C84 8 64 16 58 38c20-8 36-6 52 2zM110 40C112 2 142-4 158 14c-22 2-36 10-48 26zM110 40c-22 8-32 26-28 42 8-18 16-30 28-42zM110 40c26-2 42 14 40 32-12-14-24-24-40-32z" fill="#3fc77e"/>
    <path d="M162 78c-14-24-30-20-36-4 14-4 26-2 36 4zM162 78c4-26 26-30 38-16-16 0-28 6-38 16zM162 78c16 2 28 14 24 28-6-12-14-20-24-28z" fill="#2f9b6a"/>
    <path d="M60 142q-6-34 18-34t18 34z" fill="${INK}"/><g class="smell-blink"><circle cx="71" cy="124" r="5" fill="${SUN}"/><circle cx="85" cy="124" r="5" fill="${SUN}"/></g><path d="M122 142c0-20 10-24 14-24s14 4 14 24z" fill="#ff8fb8"/><circle cx="136" cy="116" r="8" fill="${TOMATO}"/>`,
  cave: `<path d="M4 146C6 90 34 88 50 52c12-26 34-38 58-28 30-6 48 20 54 44 26 14 30 50 34 78z" fill="#5a5276"/><path d="M4 146C6 90 34 88 50 52c6-14 16-24 28-28-6 40-34 60-34 122z" fill="#746b94"/><path d="M58 146c-4-52 14-76 44-76s46 26 44 76z" fill="#120e20"/>
    <path d="M70 90l8 18 8-24zM96 74l8 22 8-22zM122 82l6 20 8-14z" fill="#746b94"/><g fill="${PAPER}" font-family="Chango"><text x="140" y="58" font-size="20" class="smell-zed">z</text><text x="156" y="38" font-size="28" class="smell-zed">z</text><text x="174" y="16" font-size="16" class="smell-zed">z</text></g>
    <path d="M90 100q12 8 24 0l-4 22q-8 6-16 0z" fill="#8a6fb0"/><path d="M92 106q-20 0-22 20 12-6 24 0zM112 106q20 0 22 20-12-6-24 0z" fill="#6b5390"/><path d="M96 114h5M105 114h5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  lab: `<path d="M8 142q92-14 184 0v8H8z" fill="#2b2440"/><path d="M28 142V74h112v68z" fill="#8fb3b8"/><path d="M28 74C30 38 56 22 84 22s54 16 56 52z" fill="#5b8790"/><path d="M84 22c-8 10-14 26-14 52h28c0-26-6-42-14-52z" fill="#8fd3c4" opacity=".7"/>
    <path d="M44 90h26v22H44zM98 90h26v22H98z" fill="${INK}"/><path d="M46 96l22 12M100 92l20 18" stroke="${SUN}" stroke-width="5"/><path d="M72 142v-34h24v34z" fill="#3f5d66"/><path d="M96 134l8 8H72z" fill="#8fb3b8"/>
    <path d="M158 142l-14-1 18-36V88h14v17l16 36z" fill="#d9f2e6"/><path d="M151 131l8-14h20l8 24h-40z" fill="#a8ff5a" class="smell-glow"/><circle cx="168" cy="76" r="5" fill="#a8ff5a"/><circle cx="176" cy="62" r="7" fill="#a8ff5a"/><path d="M84 22V4M76 4h16" stroke="#8d9bb0" stroke-width="4"/>`,
  nest: `<path d="M10 142q90-16 180 0v8H10z" fill="#2b2440"/><ellipse cx="66" cy="80" rx="25" ry="33" fill="#c9eda0" transform="rotate(-12 66 80)"/><ellipse cx="134" cy="80" rx="25" ry="33" fill="#c9eda0" transform="rotate(12 134 80)"/><ellipse cx="100" cy="68" rx="29" ry="38" fill="#e4ffbe"/>
    <g fill="#8a57c4"><circle cx="58" cy="70" r="6"/><circle cx="72" cy="84" r="5"/><circle cx="142" cy="72" r="6"/><circle cx="130" cy="58" r="4"/><circle cx="112" cy="44" r="6"/><circle cx="86" cy="54" r="5"/></g><path d="M80 74l10-8 8 10 10-10 12 10" fill="none" stroke="${INK}" stroke-width="4"/>${eye(94, 62, 6)}${eye(108, 60, 6)}
    <path d="M14 92q86 34 172 0-6 52-86 52T14 92z" fill="#8a5a35"/><path d="M8 100l60 22M40 134l66-24M192 98l-56 26M160 136l-66-22M22 118l40 20M178 118l-46 20" stroke="#5f3b1f" stroke-width="7" stroke-linecap="round"/><path d="M166 92l18-40M178 54l12-6-4 14z" stroke="#c3cedb" stroke-width="7" stroke-linecap="round"/>`,
  beach: `<path d="M4 150V96q50-24 100-8t92-4v66z" fill="#d9b982"/><path d="M4 100V72q50-14 100-4t92-6v26q-44 16-92 2T4 100z" fill="#2a7f94"/><path d="M4 98q50-22 100-8t92-6" fill="none" stroke="${PAPER}" stroke-width="6" stroke-linecap="round"/>
    <path d="M36 122q0-46 0-62M60 118q-2-46 6-66M84 118q0-38 12-56" fill="none" stroke="${PAPER}" stroke-width="9" stroke-linecap="round"/><path d="M20 126q40-14 84-6" fill="none" stroke="${PAPER}" stroke-width="10" stroke-linecap="round"/>
    <g transform="rotate(8 146 116)"><path d="M116 98h62v40h-62z" fill="${TOMATO}"/><path d="M116 112h62" stroke="#a92c1c" stroke-width="5"/><path d="M136 98V88h22v10" fill="none" stroke="#a92c1c" stroke-width="6"/><circle cx="130" cy="126" r="6" fill="${SUN}"/></g><path d="M96 140l8-6 8 6-3 8H99z" fill="#ff8fb8"/>`,
  river: `<path d="M4 150V60h192v90z" fill="#24604a"/><path d="M70 54q60 14 10 40t30 56h72q-60-30-20-52t-30-44z" fill="#4fc3dd"/><path d="M96 64q34 14 4 34M118 112q-10 14 14 30M128 70q20 10 0 24" fill="none" stroke="#c9f4ff" stroke-width="5" stroke-linecap="round"/>
    <g fill="#e9fbff" class="smell-float"><circle cx="110" cy="96" r="11"/><circle cx="126" cy="90" r="8"/><circle cx="96" cy="88" r="7"/><circle cx="118" cy="80" r="6"/></g><g transform="translate(150 118)"><path d="M-14 4q14-22 30 0-14 14-30 0z" fill="${SUN}"/><path d="M14-6l12-2-8 8z" fill="${TOMATO}"/><circle cx="8" cy="-4" r="3" fill="${INK}"/></g>
    <path d="M24 130V84M34 132V92M178 88V52M188 90V60" stroke="#6fae3a" stroke-width="5" stroke-linecap="round"/><path d="M24 90V74M34 98V82M178 60V42M188 66V50" stroke="#7a4b22" stroke-width="10" stroke-linecap="round"/>
    <g fill="none" stroke="${PAPER}" stroke-width="4" stroke-linecap="round" opacity=".8" class="smell-smoke"><path d="M84 46q-8-12 0-22t0-20"/><path d="M106 42q-8-12 0-22t0-18"/></g>`,
  swamp: `<ellipse cx="100" cy="124" rx="94" ry="26" fill="#4a5f1f"/><ellipse cx="100" cy="120" rx="80" ry="19" fill="#7d9630"/><g fill="#a8c23a"><circle cx="60" cy="116" r="9"/><circle cx="78" cy="122" r="6"/><circle cx="140" cy="118" r="11"/></g>
    <path d="M36 114c4-40-10-54-20-70M34 82q-14-2-22-14M34 72q14-6 20-22" fill="none" stroke="#5a4534" stroke-width="9" stroke-linecap="round"/><path d="M170 116c-6-36 6-60 18-76M174 80q-16-4-22-20" fill="none" stroke="#5a4534" stroke-width="8" stroke-linecap="round"/>
    <path d="M84 118c-6-26 6-34 20-34s26 8 20 34z" fill="#5f8a2a"/>${eye(94, 84, 9)}${eye(114, 84, 9)}<path d="M90 104q14 9 28 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <g fill="none" stroke="#c6e04a" stroke-width="5" stroke-linecap="round" class="smell-smoke"><path d="M64 88q-10-12 0-24t0-22"/><path d="M142 90q-10-12 0-24t0-22"/><path d="M104 60q-8-10 0-20t0-18"/></g>`,
  meadow: `<path d="M4 150V112q96-28 192 0v38z" fill="#2f7a5a"/>${([[36, 62, '#ff8fb8'], [80, 42, '#c9a4ff'], [124, 66, '#ff8fb8'], [164, 46, '#9adcf5']] as const).map(([x, y, c]) => `<path d="M${x} 134V${y}" stroke="#6fbf6a" stroke-width="6"/><path d="M${x} ${y + 52}q-16-4-20-16 16 0 20 16z" fill="#6fbf6a"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 15}" rx="9" ry="14" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="9" fill="${SUN}"/>`).join('')}
    <g fill="none" stroke="#e9fbff" stroke-width="4" class="smell-float"><circle cx="58" cy="22" r="11"/><circle cx="108" cy="18" r="8"/><circle cx="146" cy="14" r="12"/><circle cx="18" cy="26" r="7"/><circle cx="104" cy="98" r="10"/></g><rect x="60" y="116" width="42" height="22" rx="9" fill="#ffd9ea"/><path d="M70 127h22" stroke="#ff8fb8" stroke-width="4" stroke-linecap="round"/>`,
  shop: `<path d="M8 142q92-14 184 0v8H8z" fill="#2b2440"/><path d="M30 142V64h140v78z" fill="#c98a9b"/><path d="M20 64l14-30h132l14 30z" fill="${PAPER}"/><path d="M20 64l14-30h22l-8 30zM76 64l4-30h22v30zM130 64l-4-30h22l8 30z" fill="${TOMATO}"/><path d="M20 64q14 18 28 0 14 18 28 0 14 18 27 0 14 18 27 0 14 18 27 0 14 18 23 0" fill="${PAPER}"/>
    <path d="M42 86h64v40H42z" fill="#2a1f3f"/><path d="M112 84h36v58h-36z" fill="#6b3f5a"/><circle cx="140" cy="114" r="4" fill="${SUN}"/><path d="M56 126q-4-22 12-22t12 22z" fill="#7a57c4"/><ellipse cx="68" cy="114" rx="8" ry="5" fill="#ff8fb8"/><path d="M88 126v-18h12v18z" fill="${MINT}"/><path d="M100 112q8 0 0 10" fill="none" stroke="${MINT}" stroke-width="3"/>
    <g transform="rotate(-7 100 18)"><path d="M58 6h84v24H58z" fill="${SUN}"/><text x="100" y="25" font-family="Chango" font-size="19" text-anchor="middle" fill="${INK}">GIFTS</text></g>`,
};

export const placeArt = (id: PlaceId) => `<svg viewBox="-4 -8 208 160" aria-hidden="true">${ART[id]}</svg>`;

/** The planet, without its places: rocks in the north and swamps in the south. The camp is in the middle. */
export const PLANET = `<svg viewBox="0 0 1210 640" aria-hidden="true"><defs>
    <linearGradient id="smell-n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2150"/><stop offset="1" stop-color="#54407a"/></linearGradient>
    <linearGradient id="smell-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c6a5a"/><stop offset="1" stop-color="#143c3a"/></linearGradient></defs>
  <rect width="1210" height="640" rx="30" fill="url(#smell-n)"/><g fill="#6b5796"><path d="M0 340V130L70 60l60 70 70-80 100 120 80-90 90 110 100-130 80 100 80-70 100 110 90-120 90 90 90-80 110 120v170z" opacity=".45"/><path d="M0 340V220l110-60 120 70 130-80 150 90 140-70 160 80 130-90 140 70 130-50v160z" opacity=".5"/></g>
  <g fill="${PAPER}"><circle cx="58" cy="34" r="3"/><circle cx="246" cy="22" r="4"/><circle cx="480" cy="26" r="3"/><circle cx="722" cy="18" r="4"/><circle cx="968" cy="24" r="3"/><circle cx="1168" cy="60" r="4"/></g>
  <path d="M0 326q160-40 330-14t340-6 330 8 210-14v310q0 30-30 30H30q-30 0-30-30z" fill="url(#smell-s)"/><path d="M0 326q160-40 330-14t340-6 330 8 210-14v26q-90 16-210 14t-330-8-340 6T0 352z" fill="#3f8a72"/>
  <g fill="none" stroke="#1d5550" stroke-width="10" stroke-linecap="round" opacity=".7"><path d="M40 610q60-20 120 0M430 616q60-16 110 0M800 612q50-18 100 0M1060 606q50-14 90 0"/></g>
  <g fill="#8fd35a" opacity=".5"><circle cx="300" cy="400" r="5"/><circle cx="560" cy="430" r="4"/><circle cx="812" cy="402" r="5"/><circle cx="1010" cy="436" r="4"/><circle cx="70" cy="410" r="4"/></g></svg>`;

export const CAMP = `<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M20 78l78-14M22 64l76 14" stroke="#7a4b22" stroke-width="12" stroke-linecap="round"/><g class="smell-fire"><path d="M60 4q38 34 20 64-20 14-40 0-16-30 20-64z" fill="#ff9a3c"/><path d="M60 32q18 18 10 34-10 8-20 0-8-16 10-34z" fill="${SUN}"/></g></svg>`;
export const DROOL = `<svg viewBox="0 0 160 60" aria-hidden="true"><path d="M12 34c-10-20 24-26 40-20 14-16 44-14 54 0 26-8 52 6 42 22s-34 20-58 14c-20 12-64 8-78-16z" fill="#b8f04a" opacity=".9"/><path d="M34 26q14-8 28-4M96 22q12-4 22 2" fill="none" stroke="#efffc4" stroke-width="6" stroke-linecap="round"/><circle cx="120" cy="38" r="7" fill="#efffc4"/><circle cx="66" cy="42" r="5" fill="#efffc4"/></svg>`;
export const HEART = `<svg viewBox="0 0 40 38" aria-hidden="true"><path d="M20 35C4 24 1 15 4 8 8 0 17 2 20 9 23 2 32 0 36 8c3 7 0 16-16 27z" fill="${TOMATO}"/></svg>`;
export const STINK_ICON = `<svg viewBox="0 0 40 38" aria-hidden="true"><path d="M10 34q-9-8 0-15T10 4M21 34q-9-8 0-15t0-15M32 34q-9-8 0-15t0-15" fill="none" stroke="#c6f04a" stroke-width="6" stroke-linecap="round"/></svg>`;
export const RESCUE_SHIP = `<svg viewBox="0 0 160 100" aria-hidden="true"><path class="smell-fire" d="M30 38L0 50l30 14z" fill="${SUN}"/><path d="M28 24h70q44 4 58 28-14 24-58 26H28z" fill="${PAPER}"/><path d="M28 24L10 4h36l22 20zM28 78L10 98h36l22-20z" fill="${TOMATO}"/><path d="M106 34q30 4 38 18h-38z" fill="#5cb8ff"/><circle cx="48" cy="50" r="10" fill="#5cb8ff"/><circle cx="78" cy="50" r="10" fill="#5cb8ff"/></svg>`;
export const DINNER = `<svg viewBox="0 0 120 100" aria-hidden="true"><path d="M14 8v26q0 10 8 12v46M6 8v22M22 8v22M106 92V8q-16 12-14 44h14" fill="none" stroke="#c3cedb" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="60" cy="62" rx="34" ry="30" fill="${PAPER}"/><ellipse cx="60" cy="62" rx="22" ry="19" fill="#cfd8e6"/></svg>`;

const icon = (art: string) => `<svg viewBox="0 0 60 60" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round">${art}</g></svg>`;
const line = (d: string, color = INK, width = 5) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const TRICK_ART: Record<TrickId, string> = {
  soap: `<rect x="8" y="26" width="44" height="24" rx="10" fill="#ff8fb8"/>${line('M18 38h24', PAPER)}<circle cx="16" cy="16" r="6" fill="#5cb8ff"/><circle cx="32" cy="11" r="8" fill="#9adcf5"/><circle cx="46" cy="18" r="5" fill="#5cb8ff"/>`,
  fan: `<circle cx="30" cy="25" r="21" fill="#9adcf5"/><path d="M30 25q-14-16 0-19 14 3 0 19 16-10 18 4-4 12-18-4 0 18-14 14-8-10 14-14z" fill="#1f6fb0"/><path d="M27 46h6v8h12v4H15v-4h12z" fill="${INK}"/>`,
  bar: `<path d="M8 22q0-12 14-10l26 6q10 4 6 16l-6 12q-4 8-14 6L14 46Q6 42 8 34z" fill="#c98a4b"/><path d="M54 24a10 10 0 1 1-12-10z" fill="${PAPER}"/><g fill="#6b3f22"><circle cx="20" cy="24" r="4"/><circle cx="34" cy="34" r="4"/><circle cx="20" cy="38" r="3"/></g>`,
  pack: `<path d="M14 54V26q0-16 16-16t16 16v28z" fill="#3f8a72"/><path d="M20 34h20v14H20z" fill="${SUN}"/>${line('M23 10q0-7 7-7t7 7M20 40h20')}`,
  thoughts: `${line('M12 46V28q0-14 16-14h16', TOMATO, 8)}<path d="M40 2l16 12-16 12z" fill="${TOMATO}"/><circle cx="12" cy="52" r="6" fill="${INK}"/>`,
  sandwich: `<path d="M6 26Q8 8 30 8t24 18z" fill="#d99a55"/><path d="M4 28h52l-6 8H10z" fill="#6fae3a"/><path d="M6 34h48v7H6z" fill="#ff8fb8"/><path d="M6 42h48q0 10-8 10H14q-8 0-8-10z" fill="#d99a55"/>`,
  dead: `<path d="M12 54V24Q12 6 30 6t18 18v30z" fill="#8d9bb0"/>${line('M20 22l7 7M27 22l-7 7M34 22l7 7M41 22l-7 7M22 42q8-7 16 0')}`,
  shield: `<path d="M30 4l22 8q2 32-22 44Q6 44 8 12z" fill="#5cb8ff"/><circle cx="22" cy="24" r="4" fill="${INK}"/><circle cx="38" cy="24" r="4" fill="${INK}"/>${line('M20 34q10 10 20 0')}`,
  flare: `<path d="M8 40l24-18 8 10-20 16z" fill="${TOMATO}"/><path d="M8 40l10 14 6-6-6-10z" fill="${INK}"/><path d="M46 2l3 9 9-2-6 8 7 6-10 1 0 9-7-6-7 5 3-9-8-4 9-3z" fill="${SUN}"/>`,
  map: `<path d="M4 14l17-6 18 6 17-6v38l-17 6-18-6-17 6z" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>${line('M12 38q8-14 16-8t12-10', '#3fc7a0', 4)}${line('M42 14l8 8M50 14l-8 8', TOMATO, 5)}`,
  radio: `<circle cx="20" cy="30" r="17" fill="${MINT}"/><circle cx="42" cy="30" r="17" fill="${SUN}"/>${line('M14 30l5 6 8-13M36 30l5 6 8-13')}`,
  tape: `<circle cx="28" cy="28" r="24" fill="#c3cedb"/><circle cx="28" cy="28" r="10" fill="#6b7283"/><path d="M28 52h28v-10H42z" fill="#c3cedb"/><path d="M56 42l-4 3 4 3-4 4h4z" fill="${PAPER}"/>`,
};
const mouth = (more: string) => `<path d="M4 20q26-20 52 0 2 34-26 34T4 20z" fill="#7a57c4"/>${more}`;
const HUNT_ART: Record<HuntId, string> = {
  roar: `${mouth(`<ellipse cx="30" cy="34" rx="18" ry="15" fill="${INK}"/><path d="M16 26l5 9 5-10zM34 25l5 10 5-9z" fill="${PAPER}"/><ellipse cx="30" cy="43" rx="9" ry="5" fill="${TOMATO}"/>`)}`,
  burp: `<path d="M14 44C2 44 2 28 14 28c0-14 18-18 24-6 14-2 20 18 6 22z" fill="#a8d84a"/>${line('M20 36h2M32 32h2M26 40h10', '#5f8a12')}<circle cx="46" cy="52" r="4" fill="#a8d84a"/>`,
  tongue: `<path d="M4 8h34v14H4z" fill="${INK}"/><path d="M14 16h16q2 20 14 22t10 12q-4 8-14 4Q16 48 14 16z" fill="${TOMATO}"/><path d="M8 8l4 8 4-8zM28 8l4 8 4-8z" fill="${PAPER}"/>${line('M22 22q2 18 16 24', '#a92c1c', 3)}`,
  nose: `<ellipse cx="30" cy="32" rx="26" ry="20" fill="#ff8fb8"/><ellipse cx="20" cy="36" rx="7" ry="6" fill="#8b2453"/><ellipse cx="40" cy="36" rx="7" ry="6" fill="#8b2453"/>${line('M14 8q-6 4 0 8M30 4q-6 4 0 8M46 8q-6 4 0 8', '#a8d84a', 4)}`,
  cable: `${line('M4 14q14 0 14 14t8 4', INK, 7)}${line('M56 46q-14 0-14-14t-8-4', INK, 7)}<path d="M28 6l-4 14 8-2-4 14 14-18-8 2 4-10z" fill="${SUN}"/>`,
  fog: `${line('M8 18q10-10 22 0t22 0M8 32q10-10 22 0t22 0M8 46q10-10 22 0t22 0', '#5f8a12', 7)}`,
  fingers: `<path d="M14 54Q6 40 10 30l8 6V14q0-6 5-6t5 6v14l3-18q1-5 6-4t4 7l-3 16 7-10q4-4 7-1t1 8l-8 28z" fill="#7a57c4"/><path d="M12 24l4-8 4 6zM19 8l5-7 4 7zM33 6l6-5 3 7zM47 18l7-3 0 8z" fill="${PAPER}"/>`,
  feast: `${line('M12 6v16q0 6 4 8v24M6 6v14M18 6v14M48 54V6q-10 8-8 28h8', '#6b7283', 5)}<circle cx="29" cy="34" r="9" fill="${TOMATO}"/>`,
  mud: `<path d="M8 6q30-6 44 14 6 22-14 34-14 2-12-12 2-10-8-12Q4 26 8 6z" fill="${TOMATO}"/>${line('M20 16q18 2 20 26', '#a92c1c', 4)}<path d="M50 40q8 8 0 14-8-6 0-14z" fill="#5cb8ff"/>`,
  chewing: `${mouth(`<path d="M12 26h36v18H12z" fill="${INK}"/><path d="M12 26h36l-4 8-5-8-5 8-5-8-5 8-5-8-4 8zM12 44h36l-4-8-5 8-5-8-5 8-5-8-5 8-4-8z" fill="${PAPER}"/>`)}`,
  sulk: `${mouth(`<circle cx="20" cy="26" r="5" fill="${PAPER}"/><circle cx="40" cy="26" r="5" fill="${PAPER}"/>${line('M13 17l12 5M47 17l-12 5M20 44q10-10 20 0')}`)}`,
  howl: `<circle cx="44" cy="15" r="12" fill="${SUN}"/><path d="M6 56q-2-22 12-28L28 6l6 12-6 12q6 12 2 26z" fill="#7a57c4"/>${line('M25 20h2')}<path d="M16 36q8 6 0 12-7-6 0-12z" fill="#5cb8ff"/>`,
};
export const trickArt = (id: TrickId) => icon(TRICK_ART[id]);
export const huntArt = (id: HuntId) => icon(HUNT_ART[id]);

const CARD = `<svg viewBox="0 0 40 38" aria-hidden="true"><rect x="8" y="3" width="24" height="32" rx="5" fill="${PAPER}"/><path d="M20 10l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z" fill="#7a57c4"/></svg>`;
export const bag = (n: number) => h('span.smell-stink.smell-bag', { 'aria-label': `${n} trick cards` }, h('i', { html: CARD }), String(n));
export const hearts = (n: number, of: number) => h('span.smell-hearts', { 'aria-label': `${n} hearts` }, ...Array.from({ length: of }, (_, i) => h('i', { class: i < n ? '' : 'smell-gone', html: HEART })));
export const stink = (n: number) => h('span', { class: `smell-stink ${n ? '' : 'smell-clean'}`, 'aria-label': `Smell ${n}` }, h('i', { html: STINK_ICON }), String(n));
