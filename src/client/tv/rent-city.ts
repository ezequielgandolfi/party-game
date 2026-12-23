/** The city of Monster Rent: what stands behind the monsters, and runs away from them. */
const INK = '#1d1a2f';
const LIT = '#ffd25a';

export const SKY = `<svg viewBox="0 0 1920 1080" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="rt-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1d52"/><stop offset=".42" stop-color="#8e3560"/><stop offset=".72" stop-color="#e0603a"/><stop offset="1" stop-color="#ffb04a"/></linearGradient></defs>
  <path d="M0 0h1920v1080H0z" fill="url(#rt-dusk)"/><circle cx="960" cy="640" r="250" fill="#ffc63a" opacity=".5"/><circle cx="960" cy="640" r="190" fill="#ffd97a" opacity=".75"/>
  <g fill="#fff6e0" opacity=".7"><circle cx="460" cy="60" r="4"/><circle cx="640" cy="140" r="3"/><circle cx="1300" cy="90" r="4"/><circle cx="1470" cy="190" r="3"/><circle cx="240" cy="120" r="3"/><circle cx="1680" cy="60" r="4"/><circle cx="90" cy="50" r="3"/></g>
  <g fill="#ffb7a0" opacity=".35"><path d="M430 330q30-40 80-26 40-34 90 0 50-10 66 26zM1290 260q24-34 66-22 38-30 80 2 44-8 58 20zM80 260q30-36 76-22 40-26 84 22z"/></g></svg>`;

const skyline = (tops: number[], width: number, fill: string) =>
  `<path d="M0 520${tops.map((y, i) => `L${i * width} ${y}H${(i + 1) * width}`).join('')}L${tops.length * width} 520z" fill="${fill}"/>`;
export const FAR = `<svg viewBox="0 0 1920 520" preserveAspectRatio="none" aria-hidden="true">
  ${skyline([260, 180, 230, 120, 200, 60, 150, 240, 90, 170, 220, 110, 190, 40, 160, 230, 130, 210, 170, 250], 96, '#8c3458')}
  ${skyline([330, 270, 380, 300, 240, 350, 290, 390, 260, 330, 280, 370, 250, 340, 300, 230, 360, 290, 330, 270, 380, 310, 260, 350], 80, '#64294f')}
  ${Array.from({ length: 70 }, (_, i) => `<rect x="${(i * 137) % 1900 + 8}" y="${400 + ((i * 53) % 100)}" width="9" height="12" fill="#ffb04a" opacity=".75"/>`).join('')}</svg>`;

interface Block { x: number; w: number; h: number; color: string; dark: string; top: 'flat' | 'spire' | 'dome' | 'tank' | 'sign' | 'clock' }
/** From the back to the front. */
export const BUILDINGS: Block[] = [
  { x: 500, w: 130, h: 400, color: '#5a4488', dark: '#463470', top: 'spire' },
  { x: 700, w: 140, h: 440, color: '#7c3d64', dark: '#64304f', top: 'clock' },
  { x: 900, w: 120, h: 480, color: '#4a4a86', dark: '#393a6e', top: 'spire' },
  { x: 1090, w: 140, h: 420, color: '#8a4a5a', dark: '#6f3a48', top: 'dome' },
  { x: 1290, w: 126, h: 400, color: '#4f5590', dark: '#3e4376', top: 'tank' },
  { x: 418, w: 124, h: 290, color: '#a04a4e', dark: '#823a3e', top: 'tank' },
  { x: 604, w: 116, h: 250, color: '#3f6188', dark: '#314d6e', top: 'sign' },
  { x: 800, w: 128, h: 300, color: '#6a4a94', dark: '#54397a', top: 'flat' },
  { x: 1004, w: 122, h: 270, color: '#a5563f', dark: '#874431', top: 'flat' },
  { x: 1196, w: 124, h: 260, color: '#466a7c', dark: '#365464', top: 'sign' },
  { x: 1386, w: 120, h: 300, color: '#8a3f6a', dark: '#6f3155', top: 'dome' },
];

const smoke = (x: number, y: number) => `<g class="rt-smoke" fill="#cbb7c9"><circle cx="${x}" cy="${y}" r="13"/><circle cx="${x + 12}" cy="${y - 20}" r="17"/><circle cx="${x - 2}" cy="${y - 44}" r="21"/></g>`;
const fire = (x: number, y: number) => `<g class="rt-fire"><path d="M${x} ${y - 46}q30 32 15 52-15 12-30 0-15-24 15-52z" fill="#ff8a2c"/><path d="M${x} ${y - 20}q13 14 6 24-6 6-12 0-7-12 6-24z" fill="#ffd25a"/></g>`;

/** Whole, then without its top, then a pile of bricks. */
export function building(i: number) {
  const { w, h, color, dark, top } = BUILDINGS[i];
  const across = w > 125 ? 4 : 3;
  const gap = (w - 24) / across;
  const panes = (from: number) => {
    const out: string[] = [];
    for (let row = 0, y = 26; y < h - 40; y += 34, row++) {
      if (y < from) continue;
      for (let c = 0; c < across; c++) {
        const on = (i * 7 + row * 13 + c * 29 + row * c * 5) % 10 < 6;
        out.push(`<rect x="${12 + c * gap + (gap - 17) / 2}" y="${y}" width="17" height="21" rx="2" fill="${on ? LIT : INK}" ${on ? '' : 'opacity=".55"'}/>`);
      }
    }
    return out.join('');
  };
  const roof = {
    flat: `<path d="M-5-8h${w + 10}v14H-5z" fill="${dark}"/>`,
    spire: `<path d="M${w * 0.2} 0L${w / 2}-78 ${w * 0.8} 0z" fill="${dark}"/><path d="M${w / 2}-74v-26" stroke="${dark}" stroke-width="6"/><circle class="rt-beacon" cx="${w / 2}" cy="-102" r="6" fill="#ff5a4a"/>`,
    dome: `<path d="M${w * 0.14} 2q0-54 ${w * 0.36}-54t${w * 0.36} 54z" fill="#3fae8c"/><path d="M${w / 2}-50v-20" stroke="#3fae8c" stroke-width="6"/><path d="M-4-4h${w + 8}v12H-4z" fill="${dark}"/>`,
    tank: `<path d="M${w * 0.28}-4l6-24M${w * 0.72}-4l-6-24" stroke="${INK}" stroke-width="6"/><path d="M${w * 0.24}-58h${w * 0.52}v34H${w * 0.24}z" fill="#8a5a3a"/><path d="M${w * 0.2}-58L${w / 2}-80l${w * 0.3} 22z" fill="#6e4329"/><path d="M-4-5h${w + 8}v12H-4z" fill="${dark}"/>`,
    sign: `<path d="M${w * 0.2} 0v-14M${w * 0.8} 0v-14" stroke="${INK}" stroke-width="6"/><rect x="6" y="-58" width="${w - 12}" height="46" rx="6" fill="#fff6e0"/><text x="${w / 2}" y="-24" font-family="Chango" font-size="30" fill="#f2553d" text-anchor="middle">${i % 2 ? 'FLATS' : 'TO LET'}</text><path d="M-4-4h${w + 8}v12H-4z" fill="${dark}"/>`,
    clock: `<path d="M${w * 0.18} 2v-60h${w * 0.64}V2z" fill="${dark}"/><path d="M${w * 0.1}-56L${w / 2}-100l${w * 0.4} 44z" fill="#3fae8c"/><circle cx="${w / 2}" cy="-28" r="21" fill="#fff6e0"/><path d="M${w / 2}-42v14l10 7" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  }[top].replace('font-size="30"', w < 120 || i % 2 === 0 ? 'font-size="20"' : 'font-size="26"');
  const wall = (path: string, from: number) => `<path d="${path}" fill="${color}"/>${panes(from)}<path d="M${w / 2 - 13} ${h}v-30h26v30z" fill="${INK}"/>`;
  const cut = h * 0.3;
  const low = h * 0.7;
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <g class="rt-s0">${wall(`M0 0h${w}v${h}H0z`, 0)}<path d="M${w - 12} 0h12v${h}h-12z" fill="${dark}"/>${roof}</g>
    <g class="rt-s1">${smoke(w * 0.7, cut - 10)}${wall(`M0 ${cut + 16}l${w * 0.16}-26 ${w * 0.12} 24 ${w * 0.2}-44 ${w * 0.14} 34 ${w * 0.18}-20 ${w * 0.2} 38V${h}H0z`, cut + 28)}${i % 3 ? '' : fire(w * 0.32, cut + 14)}
      <path d="M${w * 0.6} ${cut + 26}l-12 34 18 20-14 36M${w * 0.2} ${h - 60}l14-26-10-22" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>
    <g class="rt-s2">${smoke(w * 0.4, low - 6)}<path d="M4 ${h}V${low + 24}l${w * 0.14}-30 ${w * 0.1} 40 ${w * 0.18} 14 ${w * 0.16}-24 ${w * 0.12} 26 ${w * 0.16}-42 ${w * 0.1} 20V${h}z" fill="${dark}"/>${i % 2 ? fire(w * 0.74, low + 40) : ''}
      <path d="M-14 ${h}l12-26 24-8 14-18 26 10 18-14 26 16 22-6 16 22 12 24z" fill="${color}"/><path d="M8 ${h - 12}h20v-10H8zM${w * 0.46} ${h - 26}h20v-10h-20zM${w * 0.72} ${h - 8}h20v-10h-20z" fill="${LIT}" opacity=".6"/></g></svg>`;
}

const tree = (x: number) => `<path d="M${x - 5} 40h10v-34h-10z" fill="#5a3320"/><circle cx="${x}" cy="-6" r="24" fill="#2f6b4f"/><circle cx="${x - 15}" cy="6" r="15" fill="#2f6b4f"/><circle cx="${x + 15}" cy="6" r="15" fill="#3a8060"/>`;
const lamp = (x: number) => `<path d="M${x} 44v-86q0-14 16-14" fill="none" stroke="${INK}" stroke-width="7"/><circle cx="${x + 20}" cy="-50" r="26" fill="${LIT}" opacity=".25"/><circle cx="${x + 20}" cy="-50" r="10" fill="${LIT}"/>`;
const car = (x: number, y: number, fill: string) => `<g transform="translate(${x} ${y})"><path d="M20 20q8-26 26-26h32q18 0 28 26z" fill="#bfe3f2"/><path d="M60-6v26" stroke="${fill}" stroke-width="7"/><path d="M0 20h124q12 4 8 32H-2q-6-22 2-32z" fill="${fill}"/><circle cx="26" cy="52" r="14" fill="${INK}"/><circle cx="104" cy="52" r="14" fill="${INK}"/><circle cx="26" cy="52" r="6" fill="#a3b6c9"/><circle cx="104" cy="52" r="6" fill="#a3b6c9"/><path d="M122 28h12v8h-12z" fill="${LIT}"/></g>`;
export const STREET = `<svg viewBox="0 -70 1920 300" aria-hidden="true"><path d="M0 30h1920v36H0z" fill="#b9a3b0"/><path d="M0 62h1920v8H0z" fill="#8d7888"/><path d="M0 70h1920v160H0z" fill="#3a3350"/>
  ${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 155 + 20} 142h84v9h-84z" fill="#fff6e0" opacity=".6"/>`).join('')}${[446, 1476].map(tree).join('')}${[570, 1100, 1350].map(lamp).join('')}${car(620, 150, '#3fc7a0')}${car(1010, 90, '#ff8fb8')}</svg>`;

const person = (coat: string, hair: string, skin: string, more = '') => `<svg viewBox="0 0 60 84" aria-hidden="true"><g class="rt-legs">
  <path class="rt-leg" d="M26 58l-6 22" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path class="rt-leg two" d="M34 58l6 22" stroke="${INK}" stroke-width="7" stroke-linecap="round"/></g>
  <g class="rt-wave"><path d="M20 42L8 20M40 42l12-22" stroke="${coat}" stroke-width="7" stroke-linecap="round"/><circle cx="7" cy="17" r="4.5" fill="${skin}"/><circle cx="53" cy="17" r="4.5" fill="${skin}"/></g>
  <path d="M18 38h24l3 24H15z" fill="${coat}"/><circle cx="30" cy="24" r="14" fill="${skin}"/><path d="M16 22q0-15 14-15t14 15q-14-8-28 0z" fill="${hair}"/>
  <circle cx="25" cy="23" r="2.5" fill="${INK}"/><circle cx="35" cy="23" r="2.5" fill="${INK}"/><ellipse cx="30" cy="31" rx="4" ry="5" fill="${INK}"/>${more}</svg>`;
const DOG = `<svg viewBox="0 0 60 84" aria-hidden="true"><g class="rt-legs"><path class="rt-leg" d="M18 66v14M26 66v14" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><path class="rt-leg two" d="M40 66v14M46 66v14" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/></g>
  <path d="M12 52h38v18H12z" fill="#c98b45"/><path d="M12 54L2 42" stroke="#c98b45" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="46" r="12" fill="#c98b45"/><path d="M42 36l-4 16 8-4z" fill="#8a5a2b"/><circle cx="52" cy="44" r="2.5" fill="${INK}"/><circle cx="61" cy="47" r="3" fill="${INK}"/></svg>`;
export const CITIZENS = [
  person('#f2553d', '#5a3516', '#f0b088'), person('#5cb8ff', '#e5a51f', '#ffd9bf'), DOG, person('#3fc7a0', INK, '#8a5a3a', '<path d="M12 10h36l-6-10H18z" fill="#ffc63a"/>'),
  person('#ffc63a', '#a5283c', '#ffd9bf'), person('#ff8fb8', '#dfe8f5', '#f0b088'), person('#9b6bf2', INK, '#c98b5a', '<path d="M22 38h16l-8 14z" fill="#fff"/>'),
];
