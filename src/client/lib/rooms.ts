import type { MonsterId } from '../../games/rooms/view.ts';

export const COIN = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="21" cy="22" r="17" fill="#b97e08"/><circle cx="19" cy="19" r="17" fill="#ffc63a"/>
  <path d="M19 9l3 7 7 .6-5.4 4.8 1.7 7.2L19 24.7l-6.300 3.900 1.700-7.200L9 16.600l7-.6z" fill="#b97e08"/></svg>`;

const TREASURES = [
  // A chest
  `<path d="M34 92h132v66H34z" fill="#7a4720"/><path d="M34 92q0-44 34-44h64q34 0 34 44z" fill="#a0622d"/><path d="M44 92q8-22 28-14t28-8 28 8 28 14z" fill="#ffc63a"/>
   <path d="M34 90h132v12H34zM52 48h12v110H52zM136 48h12v110h-12z" fill="#ffc63a"/><rect x="86" y="88" width="28" height="34" rx="6" fill="#ffc63a"/><circle cx="100" cy="104" r="6" fill="#1d1a2f"/>`,
  // A crown
  `<path d="M36 60l34 34 30-54 30 54 34-34-10 90H46z" fill="#ffc63a"/><path d="M46 134h108v22H46z" fill="#b97e08"/><circle cx="36" cy="56" r="10" fill="#f2553d"/><circle cx="100" cy="36" r="11" fill="#5cb8ff"/>
   <circle cx="164" cy="56" r="10" fill="#f2553d"/><circle cx="100" cy="112" r="11" fill="#3fc7a0"/><circle cx="68" cy="116" r="7" fill="#ff8fb8"/><circle cx="132" cy="116" r="7" fill="#ff8fb8"/>`,
  // A vase full of coins
  `<circle cx="78" cy="50" r="14" fill="#ffc63a"/><circle cx="102" cy="42" r="15" fill="#ffd98a"/><circle cx="124" cy="52" r="14" fill="#ffc63a"/><path d="M64 56h72l-10 22c34 18 34 60 6 84H68c-28-24-28-66 6-84z" fill="#5cb8ff"/>
   <path d="M50 112h100v14H50z" fill="#fff6e0"/><path d="M58 90l10 10 10-10 10 10 12-10 12 10 10-10 10 10 10-10" fill="none" stroke="#1f6fb0" stroke-width="6"/>`,
  // A golden cup
  `<path d="M60 40h80q4 62-40 66-44-4-40-66z" fill="#ffc63a"/><path d="M60 52H38q0 36 34 38M140 52h22q0 36-34 38" fill="none" stroke="#b97e08" stroke-width="10"/><path d="M92 104h16v32H92z" fill="#b97e08"/>
   <path d="M66 134h68v24H66z" fill="#7a4720"/><path d="M100 52l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff6e0"/>`,
];
export const treasure = (value: number) => `<svg viewBox="0 0 200 180" aria-hidden="true">${TREASURES[value % TREASURES.length]}</svg>`;

const BODIES: Record<MonsterId, string> = {
  ghost: `<path d="M36 176V88c0-44 28-70 64-70s64 26 64 70v88l-21-18-22 18-21-18-21 18-22-18z" fill="#dfe9ff"/><path d="M36 108q-26-2-24-30 14 8 28 8zM164 108q26-2 24-30-14 8-28 8z" fill="#dfe9ff"/>
    <ellipse cx="78" cy="78" rx="13" ry="18" fill="#1d1a2f"/><ellipse cx="124" cy="78" rx="13" ry="18" fill="#1d1a2f"/><circle cx="82" cy="72" r="4" fill="#fff"/><circle cx="128" cy="72" r="4" fill="#fff"/><ellipse cx="101" cy="122" rx="18" ry="22" fill="#1d1a2f"/>`,
  mummy: `<path d="M52 176V72c0-34 20-54 48-54s48 20 48 54v104z" fill="#e8d7ae"/><path d="M52 84 8 74v20l44 14zM148 84l44-10v20l-44 14z" fill="#e8d7ae"/>
    <path d="M54 50q46 16 92-2M52 108q48-14 96 4M52 132q48 14 96-4M52 156q48-14 96 4M66 28q34 14 70 4M16 76l4 22M184 76l-4 22" fill="none" stroke="#a08a5c" stroke-width="6"/>
    <path d="M52 62q48 12 96 0v30q-48 12-96 0z" fill="#1d1a2f"/><circle cx="80" cy="81" r="10" fill="#ffc63a"/><circle cx="122" cy="81" r="10" fill="#ffc63a"/><circle cx="80" cy="81" r="4" fill="#1d1a2f"/><circle cx="122" cy="81" r="4" fill="#1d1a2f"/><path d="M148 154q30 6 22 22" fill="none" stroke="#e8d7ae" stroke-width="10"/>`,
  spider: `<path d="M100 0v40" stroke="#dfe9ff" stroke-width="4"/><path d="M58 84Q20 50 10 92M54 102Q10 86 6 132M56 122Q20 122 18 166M142 84q38-34 48 8M146 102q44-16 48 30M144 122q36 0 38 44" fill="none" stroke="#17131f" stroke-width="10" stroke-linecap="round"/>
    <circle cx="100" cy="92" r="58" fill="#6b2d8f"/><path d="M70 46q30 18 60 0M50 66q50 26 100 0" fill="none" stroke="#9b6bf2" stroke-width="7"/><circle cx="76" cy="90" r="17" fill="#fff"/><circle cx="122" cy="88" r="20" fill="#fff"/><circle cx="100" cy="66" r="9" fill="#fff"/>
    <circle cx="79" cy="93" r="7" fill="#f2553d"/><circle cx="119" cy="92" r="8" fill="#f2553d"/><circle cx="100" cy="68" r="4" fill="#f2553d"/><path d="M74 120q26 18 52 0l-8 22-10-12-8 12-8-12-10 12z" fill="#fff6e0"/>`,
  skeleton: `<path d="M94 116h12v60H94z" fill="#fff6e0"/><path d="M58 134q42-14 84 0M62 152q38-12 76 0M68 170q32-10 64 0" fill="none" stroke="#fff6e0" stroke-width="9" stroke-linecap="round"/><path d="M58 134 22 100l-6-24M142 134l36-34 6-24" fill="none" stroke="#fff6e0" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M48 62c0-32 22-50 52-50s52 18 52 50c0 18-8 26-16 32v22H64V94c-8-6-16-14-16-32z" fill="#fff6e0"/><circle cx="78" cy="62" r="16" fill="#1d1a2f"/><circle cx="122" cy="62" r="16" fill="#1d1a2f"/><circle cx="78" cy="62" r="5" fill="#3fc7a0"/><circle cx="122" cy="62" r="5" fill="#3fc7a0"/>
    <path d="M100 76l8 14H92z" fill="#1d1a2f"/><path d="M66 102h68M78 96v18M90 96v18M102 96v18M114 96v18M124 96v18" stroke="#1d1a2f" stroke-width="4"/>`,
  pumpkin: `<path d="M94 38q-4-26 18-34l8 12q-12 6-10 22z" fill="#3d7a3a"/><ellipse cx="60" cy="102" rx="46" ry="62" fill="#d9691a"/><ellipse cx="140" cy="102" rx="46" ry="62" fill="#d9691a"/><ellipse cx="100" cy="102" rx="46" ry="68" fill="#ff8a2a"/>
    <path d="M50 92l20-28 20 28zM110 92l20-28 20 28zM92 108l8-14 8 14z" fill="#1d1a2f"/><circle cx="70" cy="83" r="5" fill="#ffc63a"/><circle cx="130" cy="83" r="5" fill="#ffc63a"/>
    <path d="M42 116l16 8 10-8 14 12 18-10 18 10 14-12 10 8 16-8q-10 42-58 42t-58-42z" fill="#1d1a2f"/><path d="M62 134q38 22 76 0-10 18-38 18t-38-18z" fill="#ffc63a"/>`,
};
export const monster = (id: MonsterId) => `<svg viewBox="0 0 200 180" aria-hidden="true">${BODIES[id]}</svg>`;
export const MONSTER_NAMES: Record<MonsterId, string> = {
  ghost: 'The ghost', mummy: 'The mummy', spider: 'The spider', skeleton: 'The skeleton', pumpkin: 'The pumpkin',
};
