/** Looks to the right. The parts have classes, so the TV can move the head and the legs. */
export const SHEEP = `<svg viewBox="0 0 120 100" aria-hidden="true">
  <ellipse cx="58" cy="92" rx="42" ry="7" fill="#1d1a2f" opacity=".25"/>
  <g fill="#1d1a2f"><rect class="sheep-leg" x="34" y="68" width="9" height="24" rx="4"/><rect class="sheep-leg" x="66" y="68" width="9" height="24" rx="4"/></g>
  <path d="M24 74C8 72 6 54 16 48 10 32 26 22 38 26 44 12 66 12 72 24c16-4 28 10 22 24 10 10 2 28-14 26-10 10-26 8-30 2-6 8-22 6-26-2z" fill="#fff6e0"/>
  <g class="sheep-head"><path d="M84 34c14-4 28 6 28 20 0 10-8 14-16 12-10-2-16-12-16-20 0-6 0-10 4-12z" fill="#1d1a2f"/>
  <path d="M84 38c-8-4-14 0-14 6 6 4 12 2 14-2z" fill="#1d1a2f"/><circle cx="98" cy="48" r="5" fill="#fff"/><circle cx="100" cy="48" r="2.5" fill="#1d1a2f"/></g>
</svg>`;

export const DOG = `<svg viewBox="0 0 150 100" aria-hidden="true">
  <ellipse cx="72" cy="93" rx="52" ry="6" fill="#1d1a2f" opacity=".25"/>
  <path d="M20 46Q2 34 8 16q10 16 24 18z" fill="#a0622d"/>
  <path d="M34 66 14 90h12l22-20zM88 68l22 22h12L104 62z" fill="#7a4720"/>
  <path d="M22 40q40-14 82-6l6 26q-40 22-84 10z" fill="#a0622d"/>
  <path d="M96 40q0-24 22-24l10 8 16 6q0 16-20 18l-12 12z" fill="#a0622d"/><path d="M104 18q-14 4-12 26 12-2 16-20z" fill="#5f3513"/>
  <circle cx="122" cy="26" r="3.5" fill="#1d1a2f"/><circle cx="143" cy="31" r="5" fill="#1d1a2f"/><path d="M126 44q8 0 8 12-8 2-10-10z" fill="#f2553d"/>
</svg>`;

const flower = (x: number, y: number) => `<path d="M${x} ${y}v24" stroke="#1d5c2c" stroke-width="5"/><circle cx="${x}" cy="${y}" r="13" fill="#f2553d"/><circle cx="${x}" cy="${y}" r="5" fill="#ffc63a"/>`;

/** What stands at each place, on a square of 200. */
export const PLACE_ART: Record<string, string> = {
  flowers: [[50, 60], [96, 44], [146, 64], [72, 104], [122, 106]].map(([x, y]) => flower(x, y)).join(''),
  hay: `<rect x="34" y="50" width="132" height="84" rx="12" fill="#ffc63a"/><path d="M34 78h132M34 106h132" stroke="#b97e08" stroke-width="6"/><path d="M70 50v84M130 50v84" stroke="#a0622d" stroke-width="8"/>`,
  gate: `<path d="M22 30h16v110H22zM162 30h16v110h-16z" fill="#7a4720"/><path d="M38 48h124v14H38zM38 78h124v14H38zM38 108h124v14H38z" fill="#a0622d"/><path d="M42 118 158 52" stroke="#a0622d" stroke-width="12"/>`,
  scarecrow: `<path d="M94 60h12v90H94z" fill="#7a4720"/><path d="M30 74h140v14H30z" fill="#7a4720"/><path d="M62 66h76l-8 58H70z" fill="#5cb8ff"/><circle cx="100" cy="44" r="24" fill="#ffd98a"/>
    <path d="M64 32h72L118 4H82z" fill="#f2553d"/><circle cx="92" cy="44" r="4" fill="#1d1a2f"/><circle cx="109" cy="44" r="4" fill="#1d1a2f"/><path d="M90 56h20" stroke="#1d1a2f" stroke-width="4"/>`,
  tree: `<path d="M88 90h26v60H88z" fill="#7a4720"/><path d="M36 92c-30-24 0-62 26-52C72 4 130 4 140 42c34-8 48 34 22 52-20 18-104 18-126-2z" fill="#1f6b34"/><circle cx="74" cy="64" r="8" fill="#f2553d"/><circle cx="126" cy="74" r="8" fill="#f2553d"/>`,
  trough: `<path d="M24 74h152l-16 50H40z" fill="#7a4720"/><path d="M34 74q66-34 132 0z" fill="#ffc63a"/><path d="M52 122v20M148 122v20" stroke="#5f3513" stroke-width="12"/>`,
  pond: `<path d="M20 100c-8-44 44-66 90-58s82 28 70 62-60 48-100 42-54-14-60-46z" fill="#2f7fd6"/><path d="M52 90q14-10 28 0t28 0M92 118q14-10 28 0t28 0" fill="none" stroke="#fff6e0" stroke-width="5" stroke-linecap="round" opacity=".6"/>`,
};
