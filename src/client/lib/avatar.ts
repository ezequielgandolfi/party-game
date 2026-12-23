import type { PublicPlayer } from '../../shared/protocol.ts';
import { h } from './dom.ts';

export type Mood = 'idle' | 'happy' | 'sad' | 'panic';

interface Look {
  color: string;
  dark: string;
  body: string;
  /** Behind the body, such as a tail. */
  extra: string;
  /** In front of the body, and behind the face. */
  front?: string;
  eyes: [x: number, y: number, r: number][];
}

const LOOKS: Look[] = [
  {
    color: '#f2553d', dark: '#a92c1c',
    body: 'M100 28c48-2 78 34 76 82s-26 88-78 88-76-38-74-88 30-80 76-82z',
    extra: '<path d="M62 44 44 8l40 24zM138 44l20-36-42 24z"/>',
    eyes: [[76, 92, 24], [126, 96, 19]],
  },
  {
    color: '#3fc7a0', dark: '#1d7f63',
    body: 'M66 24h68c18 0 26 12 26 30v116c0 20-10 30-28 30H68c-18 0-28-10-28-30V54c0-18 8-30 26-30z',
    extra: '<path d="M96 26 88 2l12 8 8-10 2 26z"/>',
    eyes: [[100, 88, 34]],
  },
  {
    color: '#ffc63a', dark: '#b97e08',
    body: 'M100 20c16 0 20 26 36 32s36-2 42 12-12 28-12 44 18 30 10 46-32 6-46 16-14 30-30 30-18-20-32-30-38-2-44-16 10-28 10-46-18-28-10-44 28-6 42-12 18-32 34-32z',
    extra: '',
    eyes: [[80, 100, 20], [122, 98, 23]],
  },
  {
    color: '#5cb8ff', dark: '#1f6fb0',
    body: 'M100 22c42 0 66 32 66 74v98l-22-18-22 20-22-20-22 20-22-20-22 18V96c0-42 24-74 66-74z',
    extra: '',
    eyes: [[78, 92, 21], [124, 92, 21]],
  },
  {
    color: '#ff8fb8', dark: '#b8447a',
    body: 'M100 16c30 0 40 28 44 58s36 46 32 82-38 42-76 42-72-6-76-42 28-52 32-82 14-58 44-58z',
    extra: '<path d="M98 18c-20-22-2-26 2-8 6-20 24-10 2 8z"/>',
    eyes: [[86, 80, 17], [118, 78, 20]],
  },
  {
    color: '#9b6bf2', dark: '#5a30ad',
    body: 'M54 42h96c18 0 28 10 26 28l-10 104c-2 16-10 24-26 24H62c-16 0-24-8-26-24L26 70c-2-18 10-28 28-28z',
    extra: '<path d="M60 44V14h10v30zM132 44V22h10v22z"/><circle cx="65" cy="12" r="10"/><circle cx="137" cy="20" r="10"/>',
    eyes: [[62, 96, 17], [100, 88, 21], [140, 98, 16]],
  },
  {
    color: '#ff9a3c', dark: '#b05a0a',
    body: 'M100 22c10 0 18 12 28 30l52 110c10 22 0 36-22 36H42c-22 0-32-14-22-36L72 52c10-18 18-30 28-30z',
    extra: '',
    eyes: [[84, 112, 21], [122, 116, 18]],
  },
  {
    color: '#a8d84a', dark: '#5f8a12',
    body: 'M58 76c-24-12-14-48 14-44 12-22 50-22 60 0 30-4 38 34 14 46 34 20 36 120-46 120S22 98 58 76z',
    extra: '',
    eyes: [[80, 74, 22], [124, 70, 25]],
  },
  {
    color: '#f5e6c8', dark: '#a08a5c',
    body: 'M100 20c44 0 74 48 74 100s-30 78-74 78-74-26-74-78 30-100 74-100z',
    extra: '<path d="M58 40c-26 8-34 40-24 70 16-10 26-38 24-70zM142 40c26 8 34 40 24 70-16-10-26-38-24-70z"/>',
    eyes: [[78, 98, 19], [122, 98, 19]],
  },
  {
    color: '#28c3d6', dark: '#0f7685',
    body: 'M36 90c0-40 28-62 64-62s64 22 64 62c0 24 22 30 18 52-4 20-24 10-32 22s-6 34-22 34-12-22-28-22-12 22-28 22-14-20-22-34-28-2-32-22c-4-22 18-28 18-52z',
    extra: '',
    eyes: [[74, 88, 18], [126, 88, 27]],
  },
  {
    color: '#8d95a8', dark: '#5b6277',
    body: 'M46 14l36 28q18-5 36 0l36-28q12 40 10 66 14 24 14 56c0 46-34 68-78 68s-78-22-78-68q0-32 14-56-2-26 10-66z',
    extra: '<path d="M170 172c30 4 34-30 16-42 34 8 30 66-18 66z"/>',
    front: '<path d="M54 30l22 18-20 14zM146 30l-22 18 20 14z" fill="#ffb3cd"/><path d="M92 122h16l-8 10z" fill="#ff8fb8"/><path d="M30 118l28 6M28 138l30-2M170 118l-28 6M172 138l-30-2" stroke="#5b6277" stroke-width="4" stroke-linecap="round"/>',
    eyes: [[74, 94, 20], [126, 94, 20]],
  },
  {
    color: '#fff6e0', dark: '#d0b98c',
    body: 'M66 76C44 44 38 4 58 2s32 34 34 62h16c2-28 14-64 34-62s14 42-8 74c26 14 40 38 40 68 0 40-30 60-74 60s-74-20-74-60c0-30 14-54 40-68z',
    extra: '<circle cx="176" cy="176" r="20"/>',
    front: '<path d="M60 14c10 8 18 28 20 48-14-12-22-34-20-48zM140 14c-10 8-18 28-20 48 14-12 22-34 20-48z" fill="#ff8fb8"/><circle cx="46" cy="136" r="12" fill="#ffb3cd"/><circle cx="154" cy="136" r="12" fill="#ffb3cd"/>',
    eyes: [[76, 106, 19], [124, 106, 19]],
  },
  {
    color: '#56b944', dark: '#2f7a22',
    body: 'M34 66c-8-30 22-50 46-32q20-6 40 0c24-18 54 2 46 32 18 20 24 46 24 72 0 44-40 66-90 66s-90-22-90-66c0-26 6-52 24-72z',
    extra: '<ellipse cx="38" cy="198" rx="32" ry="10"/><ellipse cx="162" cy="198" rx="32" ry="10"/>',
    front: '<path d="M44 168q56 40 112 0-10 34-56 34t-56-34z" fill="#c9ee9a"/><circle cx="40" cy="122" r="9" fill="#2f7a22"/><circle cx="160" cy="116" r="7" fill="#2f7a22"/><circle cx="148" cy="134" r="5" fill="#2f7a22"/>',
    eyes: [[62, 62, 25], [138, 62, 25]],
  },
  {
    color: '#2d3a66', dark: '#1a2242',
    body: 'M100 14c46 0 70 34 72 80s4 110-72 110-74-64-72-110 26-80 72-80z',
    extra: '<path d="M32 96C6 116 2 150 10 170c16-6 26-20 30-36zM168 96c26 20 30 54 22 74-16-6-26-20-30-36z"/><path d="M58 196h34v14H50zM108 196h34l8 14h-42z" fill="#ff9a3c"/>',
    front: '<path d="M100 66c14-18 52-12 52 22 0 24-6 34-4 62 2 32-20 48-48 48s-50-16-48-48c2-28-4-38-4-62 0-34 38-40 52-22z" fill="#fff6e0"/><path d="M86 114h28l-14 18z" fill="#ff9a3c"/>',
    eyes: [[76, 90, 18], [124, 90, 18]],
  },
  {
    color: '#e8d6b0', dark: '#b39a68',
    body: 'M58 74h84c6 34 18 60 18 92 0 26-22 38-60 38s-60-12-60-38c0-32 12-58 18-92z',
    extra: '',
    front: '<path d="M8 82C8 34 50 4 100 4s92 30 92 78c0 16-184 16-184 0z" fill="#d9343f"/><circle cx="58" cy="42" r="15" fill="#fff6e0"/><circle cx="110" cy="28" r="12" fill="#fff6e0"/><circle cx="154" cy="56" r="14" fill="#fff6e0"/><circle cx="102" cy="68" r="9" fill="#fff6e0"/>',
    eyes: [[76, 118, 19], [124, 116, 22]],
  },
  {
    color: '#3d9b57', dark: '#1f6335',
    body: 'M100 10c34 0 52 26 52 62v14c0 10 10 8 10-2V68c0-20 30-20 30 0v30c0 26-14 36-40 38v54c0 10-6 14-16 14H64c-10 0-16-4-16-14v-34C20 154 8 142 8 118V92c0-20 30-20 30 0v14c0 10 10 12 10 2V72c0-36 18-62 52-62z',
    extra: '',
    front: '<path d="M74 24v26M100 18v24M126 24v26M66 178v16M134 178v16M22 98v18M178 76v18" stroke="#1f6335" stroke-width="5" stroke-linecap="round"/><path d="M100 14c-20-2-22-16-8-14 0-14 18-14 16 0 14-2 12 12-8 14z" fill="#ff8fb8"/>',
    eyes: [[78, 96, 20], [122, 92, 18]],
  },
  {
    color: '#5f86a8', dark: '#38566f',
    body: 'M100 6c22 30 74 58 74 120 0 50-28 78-74 78s-74-28-74-78C26 64 78 36 100 6z',
    extra: '<path d="M30 118C8 130 0 156 6 178c18-4 30-16 36-34zM170 118c22 12 30 38 24 60-18-4-30-16-36-34z"/>',
    front: '<path d="M36 148c30-24 98-24 128 0-6 36-28 54-64 54s-58-18-64-54z" fill="#fff6e0"/><path d="M44 110v18M54 108v18M156 110v18M146 108v18" stroke="#38566f" stroke-width="5" stroke-linecap="round"/>',
    eyes: [[76, 94, 17], [124, 94, 17]],
  },
  {
    color: '#f0b429', dark: '#a87408',
    body: 'M100 54c44 0 68 32 68 78s-24 72-68 72-68-26-68-72 24-78 68-78z',
    extra: '<path d="M100 66C80 50 50 48 34 24c24-2 38 8 48 16C78 22 86 8 100 0c14 8 22 22 18 40 10-8 24-18 48-16-16 24-46 26-66 42z" fill="#3d9b57"/>',
    front: '<path d="M44 92l28-26M36 132l24-24M36 168l24-24M58 194l22-20M156 92l-28-26M164 132l-24-24M164 168l-24-24M142 194l-22-20" stroke="#c98d10" stroke-width="5" stroke-linecap="round"/>',
    eyes: [[78, 112, 20], [122, 112, 20]],
  },
  {
    color: '#d99a55', dark: '#94602a',
    body: 'M100 22c54 0 92 38 92 92s-38 90-92 90S8 168 8 114s38-92 92-92z',
    extra: '',
    front: '<path d="M100 28c50 0 84 34 84 82 0 22-14 14-20 28s-14 6-22 18-22 2-34 12-24-4-36-2-14-14-26-18-8-16-18-22-12-8-12-16c0-48 34-82 84-82z" fill="#ff8fb8"/><path d="M50 62l10 8M84 42l4 12M128 44l-8 10M156 76l-12 2M30 104l12 2M164 116l-10-6M100 66l10 2" stroke-width="7" stroke-linecap="round" stroke="#fff6e0"/>',
    eyes: [[74, 104, 21], [126, 104, 18]],
  },
  {
    color: '#a0683c', dark: '#653b1b',
    body: 'M32 18q26 16 68 16t68-16q-4 26 2 48 8 30 8 60c0 50-30 78-78 78s-78-28-78-78q0-30 8-60 6-22 2-48z',
    extra: '<path d="M70 196h20v14H64zM110 196h20l6 14h-26z" fill="#ff9a3c"/>',
    front: '<circle cx="66" cy="88" r="36" fill="#e2b98a"/><circle cx="134" cy="88" r="36" fill="#e2b98a"/><path d="M90 104h20l-10 22z" fill="#ffc63a"/><path d="M40 146q8 12 16 0M36 166q8 12 16 0M144 146q8 12 16 0M148 166q8 12 16 0M66 188q8 10 16 0M118 188q8 10 16 0" fill="none" stroke="#653b1b" stroke-width="5" stroke-linecap="round"/>',
    eyes: [[68, 88, 25], [132, 88, 25]],
  },
  {
    color: '#eaf6ff', dark: '#9dbdd2',
    body: 'M100 40c34 0 56 22 56 52 0 14-4 22-10 30 18 10 28 24 28 42 0 28-26 40-74 40s-74-12-74-40c0-18 10-32 28-42-6-8-10-16-10-30 0-30 22-52 56-52z',
    extra: '<path d="M28 142L2 112M14 126l-12 4M172 142l26-30M186 126l12 4" stroke="#7a4b22" stroke-width="7" stroke-linecap="round"/>',
    front: '<path d="M66 2h68v36H66z" fill="#1d1a2f"/><path d="M66 26h68v12H66z" fill="#f2553d"/><rect x="44" y="36" width="112" height="12" rx="6" fill="#1d1a2f"/><path d="M98 104l40 12-40 6z" fill="#ff9a3c"/><circle cx="100" cy="190" r="6" fill="#1d1a2f"/>',
    eyes: [[78, 86, 16], [122, 86, 16]],
  },
  {
    color: '#4fae9b', dark: '#e0663a',
    body: 'M100 24c44 0 66 26 66 60 0 12-2 20-6 28 10 16 14 32 14 48 0 30-26 44-74 44s-74-14-74-44c0-16 4-32 14-48-4-8-6-16-6-28 0-34 22-60 66-60z',
    extra: '<path d="M100 0l18 30H82zM52 14l24 22-32 18zM148 14l-24 22 32 18zM20 62l28 6-18 26zM180 62l-28 6 18 26zM8 112l32 0-12 30zM192 112l-32 0 12 30z"/>',
    front: '<path d="M58 178q42 34 84 0 0 22-42 22t-42-22z" fill="#c8ecd9"/><circle cx="90" cy="122" r="4" fill="#1d5c50"/><circle cx="110" cy="122" r="4" fill="#1d5c50"/>',
    eyes: [[74, 86, 20], [126, 86, 23]],
  },
  {
    color: '#ffd23f', dark: '#1d1a2f',
    body: 'M100 34c46 0 74 34 74 86s-28 84-74 84-74-32-74-84 28-86 74-86z',
    extra: '<path d="M78 40C70 20 60 14 48 12M122 40c8-20 18-26 30-28" fill="none" stroke="#1d1a2f" stroke-width="7" stroke-linecap="round"/><circle cx="46" cy="12" r="9"/><circle cx="154" cy="12" r="9"/><path d="M34 110C4 100-10 64 10 52s44 14 46 44zM166 110c30-10 44-46 24-58s-44 14-46 44z" fill="#cfeaff"/>',
    front: '<path d="M40 64q60-18 120 0-6-12-14-18-46-12-92 0-8 6-14 18zM32 170q68 18 136 0-6 12-14 20-54 12-108 0-8-8-14-20z" fill="#1d1a2f"/>',
    eyes: [[74, 100, 21], [126, 100, 21]],
  },
  {
    color: '#c2417c', dark: '#1d1a2f',
    body: 'M100 34c46 0 70 30 70 70 0 22-8 34-4 52 4 14 24 14 22 28s-26 14-36 0c-4 22-30 22-34 2-4 20-32 20-36 0-4 20-30 20-34-2-10 14-34 14-36 0s18-14 22-28c4-18-4-30-4-52 0-40 24-70 70-70z',
    extra: '',
    front: '<path d="M74 0h56v38H74z" fill="#1d1a2f"/><path d="M74 24h56v10H74z" fill="#ffc63a"/><rect x="54" y="34" width="96" height="11" rx="5" fill="#1d1a2f"/><circle cx="46" cy="128" r="6" fill="#8b2453"/><circle cx="154" cy="124" r="7" fill="#8b2453"/><circle cx="142" cy="138" r="4" fill="#8b2453"/>',
    eyes: [[76, 96, 23], [124, 98, 19]],
  },
];

/** For the test that checks `LOOK_COUNT`. */
export const drawn = LOOKS.length;

const MOUTHS = `
  <path class="m m-idle" d="M80 146q20 12 40 0" fill="none" stroke="#1d1a2f" stroke-width="7" stroke-linecap="round"/>
  <path class="m m-happy" d="M70 138h60c0 24-12 38-30 38s-30-14-30-38z" fill="#1d1a2f"/>
  <path class="m m-sad" d="M76 160q24-26 48 0" fill="none" stroke="#1d1a2f" stroke-width="7" stroke-linecap="round"/>
  <path class="m m-panic" d="M72 158l10-14 10 14 9-14 9 14 10-14 9 14" fill="none" stroke="#1d1a2f" stroke-width="7"
    stroke-linecap="round" stroke-linejoin="round"/>`;

export function avatarSvg(index: number): string {
  const look = LOOKS[index % LOOKS.length];
  const eyes = look.eyes
    .map(
      ([x, y, r]) => `<g class="eye" style="transform-origin:${x}px ${y}px">
        <circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>
        <circle class="pupil" cx="${x}" cy="${y}" r="${r * 0.45}" fill="#1d1a2f"/></g>`,
    )
    .join('');
  return `<svg viewBox="0 0 200 210" aria-hidden="true">
    <g fill="#000" opacity=".22" transform="translate(6 8)">${look.extra}<path d="${look.body}"/></g>
    <g class="critter"><g fill="${look.dark}">${look.extra}</g><path d="${look.body}" fill="${look.color}"/>${look.front ?? ''}${eyes}${MOUTHS}</g>
  </svg>`;
}

export function avatar(player: Pick<PublicPlayer, 'look'>, mood: Mood = 'idle'): HTMLElement {
  const el = h('div.avatar', { html: avatarSvg(player.look), style: `--delay:${-(player.look * 0.37) % 3}s` });
  setMood(el, mood);
  return el;
}

export const setMood = (el: HTMLElement, mood: Mood) => {
  if (el.dataset.mood !== mood) el.dataset.mood = mood;
};
