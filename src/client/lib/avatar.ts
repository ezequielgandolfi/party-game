import type { PublicPlayer } from '../../shared/protocol.ts';
import { h } from './dom.ts';

export type Mood = 'idle' | 'happy' | 'sad' | 'panic';

interface Look {
  color: string;
  dark: string;
  body: string;
  extra: string;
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
];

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
    <g class="critter"><g fill="${look.dark}">${look.extra}</g><path d="${look.body}" fill="${look.color}"/>${eyes}${MOUTHS}</g>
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
