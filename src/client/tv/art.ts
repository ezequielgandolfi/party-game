export const NORBERT = `<svg viewBox="0 0 240 260" aria-hidden="true">
  <g fill="#000" opacity=".22" transform="translate(7 9)"><rect x="30" y="52" width="180" height="136" rx="26"/><rect x="66" y="190" width="108" height="70" rx="12"/></g>
  <rect x="66" y="186" width="108" height="80" rx="12" fill="#6c8097"/>
  <circle cx="98" cy="222" r="9" fill="#f2553d"/><circle cx="124" cy="222" r="9" fill="#ffc63a"/><rect x="142" y="214" width="20" height="16" rx="3" fill="#1d1a2f"/>
  <g class="nb-head">
    <g class="nb-antenna"><path d="M120 54 128 16" stroke="#6c8097" stroke-width="8" stroke-linecap="round"/><circle cx="129" cy="14" r="12" fill="#f2553d"/></g>
    <rect x="16" y="98" width="20" height="44" rx="6" fill="#6c8097"/><rect x="204" y="98" width="20" height="44" rx="6" fill="#6c8097"/>
    <rect x="30" y="50" width="180" height="136" rx="26" fill="#a3b6c9"/>
    <circle cx="84" cy="108" r="30" fill="#fff"/><circle cx="156" cy="108" r="30" fill="#fff"/>
    <g class="nb-pupils"><circle cx="86" cy="118" r="11" fill="#1d1a2f"/><circle cx="158" cy="118" r="11" fill="#1d1a2f"/></g>
    <g class="nb-lids" fill="#8297ab"><path d="M52 74h64v32H52z"/><path d="M124 74h64v32h-64z"/></g>
    <path d="M56 70l56 8M184 70l-56 8" stroke="#4d6075" stroke-width="9" stroke-linecap="round"/>
    <rect x="78" y="150" width="84" height="22" rx="6" fill="#1d1a2f"/>
    <g class="nb-mouth" fill="#ffc63a"><rect x="86" y="159" width="10" height="5"/><rect x="101" y="159" width="10" height="5"/><rect x="116" y="159" width="10" height="5"/><rect x="131" y="159" width="10" height="5"/><rect x="146" y="159" width="8" height="5"/></g>
  </g>
</svg>`;

export const PIANO = `<svg viewBox="0 0 320 220" aria-hidden="true">
  <path d="M20 90c0-60 60-80 120-70 50 8 50 40 100 42 40 2 60 14 60 40v40H20z" fill="#1d1a2f"/>
  <path d="M36 88c4-42 52-58 100-50 40 6 46 36 96 40 30 2 50 6 52 20z" fill="#3a3560"/>
  <rect x="14" y="122" width="292" height="34" rx="6" fill="#fff6e0"/>
  ${Array.from({ length: 13 }, (_, i) => `<rect x="${28 + i * 21}" y="122" width="11" height="20" fill="#1d1a2f"/>`).join('')}
  <path d="M34 156h20l-4 60H40zM266 156h20l-6 60h-10zM150 156h20l-5 60h-10z" fill="#1d1a2f"/>
</svg>`;

export const HILLS = `<svg viewBox="0 0 1920 420" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 160C200 60 380 190 620 130s420-120 700 0 400 20 600-60v350H0z" opacity=".14"/>
  <path d="M0 270c260-120 460 40 760-30s520-60 740 10 300-20 420-50v220H0z" opacity=".2"/>
</svg>`;

const window_ = (x: number) => `<circle cx="${x}" cy="230" r="66" fill="#c9d6e2"/><circle cx="${x}" cy="230" r="54" fill="#23265e"/>`;

export const SHIP_WINDOWS = [330, 490, 650, 810];

export const SHIP = `<svg viewBox="0 0 1100 460" aria-hidden="true">
  <g class="flame"><path d="M150 170 10 230l140 60z" fill="#ffc63a"/><path d="M150 195 70 230l80 36z" fill="#f2553d"/></g>
  <path d="M230 120 130 20h140l120 90zM230 340 130 440h140l120-90z" fill="#c93a4e"/>
  <rect x="136" y="160" width="60" height="140" rx="12" fill="#6c8097"/>
  <path d="M180 130c120-60 600-70 760 20 70 40 120 60 120 80s-50 40-120 80c-160 90-640 80-760 20-24-60-24-140 0-200z" fill="#fff6e0"/>
  <path d="M180 270c200 50 620 60 860-10-20 18-56 32-100 50-160 90-640 80-760 20-8-20-8-40 0-60z" fill="#e2cfa4"/>
  <path d="M916 138c80 36 144 70 144 92s-64 56-144 92c18-60 18-124 0-184z" fill="#f2553d"/>
  ${SHIP_WINDOWS.map(window_).join('')}
  <g class="wound w1"><path d="M230 170l40-14 6 30-30 16z" fill="#1d1a2f"/></g>
  <g class="wound w2"><path d="M560 128l26-8 14 20-20 14-24-6z" fill="#1d1a2f"/><path d="M556 118l50 44M604 116l-48 50" stroke="#ffc63a" stroke-width="12"/></g>
  <g class="wound w3"><path d="M880 270l36 6-4 40-40-8z" fill="#1d1a2f"/></g>
  <g class="wound w4"><path d="M396 318l54 6-8 40-50-10z" fill="#1d1a2f"/><path d="M388 312l66 56" stroke="#5cb8ff" stroke-width="14"/></g>
  <g class="wound w5"><path d="M716 112l40 6-8 34-38-6zM250 300l30 10-8 24-30-6z" fill="#1d1a2f"/></g>
</svg>`;

export const PLANET = `<svg viewBox="0 0 300 300" aria-hidden="true">
  <circle cx="150" cy="150" r="104" fill="#3fc7a0"/><path d="M60 110c40-30 70 10 110-8s50-40 60-20 30 60 10 80-60-10-90 10-50 40-70 20-40-60-20-82z" fill="#a8d84a"/>
  <path d="M20 176c40 50 200 10 262-62" fill="none" stroke="#ffc63a" stroke-width="16" stroke-linecap="round"/>
</svg>`;

export const ROCK = `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M30 14l46-6 32 28 4 44-34 32-46-2L8 76l2-38z" fill="#8a7a94"/><circle cx="46" cy="46" r="12" fill="#62546c"/><circle cx="78" cy="74" r="9" fill="#62546c"/><circle cx="44" cy="84" r="6" fill="#62546c"/></svg>`;
