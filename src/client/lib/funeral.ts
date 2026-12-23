import { READY, type Art, type FamilyId } from '../../games/funeral/view.ts';
import { h } from './dom.ts';
import './funeral.css';

const INK = '#1d1a2f';
const BONE = '#efe6d2';
const PALE = '#d9dfd0';
const GOLD = '#d9a441';
const RED = '#a8402f';

/** The colour of the wallpaper behind each family, and a lighter one for their name. */
export const TONES: Record<FamilyId, [dark: string, light: string]> = {
  mortlake: ['#5b4675', '#c9b3e6'],
  bogsworth: ['#47653f', '#b9d79a'],
  fangley: ['#8a3f3a', '#f3a88c'],
  quill: ['#3a5c85', '#a5cdf2'],
  hollow: ['#3f6b70', '#a9dfdf'],
};

interface Face {
  y: number;
  /** Between the eyes. */
  gap?: number;
  r?: number;
  /** Without one, there is a beak in its place. */
  mouth?: number;
  width?: number;
  brow?: string;
}

const line = (d: string, width = 2.2, stroke = INK) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d: string, fill: string, width = 2) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"/>`;
const oval = (x: number, y: number, rx: number, ry: number, fill: string, width = 2) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`;
const hatch = (x: number, y: number, count: number, length = 9) => line(Array.from({ length: count }, (_, i) => `M${x + i * 4} ${y}l-3 ${length}`).join(''), 1);

/** Big tired eyes, and eyebrows and a mouth for each mood. */
function face({ y, gap = 22, r = 6.5, mouth, width = 7, brow = INK }: Face) {
  const x = 50;
  const [a, b] = [x - gap / 2, x + gap / 2];
  const both = (draw: (cx: number, side: number) => string) => draw(a, -1) + draw(b, 1);
  const up = y - r - 4;
  const brows = {
    glad: both((c) => line(`M${c - 6} ${up}q6-6 12 0`, 2.4, brow)),
    idle: both((c) => line(`M${c - 6} ${up}h12`, 2.4, brow)),
    sad: both((c, s) => line(`M${c - s * 6} ${up - 4}L${c + s * 6} ${up + 3}`, 2.4, brow)),
  };
  const lips = (draw: (at: number) => string) => (mouth === undefined ? '' : line(draw(mouth), 2.4));
  const tear = `<path class="fp-tear" d="M${b + 2} ${y + r + 2}c4 6 3 9 0 9s-4-3 0-9z" fill="#8fd0ff" stroke="${INK}" stroke-width="1"/>`;
  return `<g class="fp-open">${both((c) => `<circle cx="${c}" cy="${y + 1}" r="${r * 1.5}" fill="#3b2f52" opacity=".28"/><circle cx="${c}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="1.6"/><circle class="fp-pupil" cx="${c}" cy="${y + 0.6}" r="${r * 0.36}" fill="${INK}"/>`)}</g>
    <g class="fp-shut">${both((c) => line(`M${c - r} ${y}q${r} ${r} ${r * 2} 0M${c - r * 0.6} ${y + r * 0.7}l-1.5 3M${c + r * 0.6} ${y + r * 0.7}l1.5 3`, 2))}${lips((m) => `M${x - width} ${m}h${width * 2}`)}</g>
    <g class="fp-glad">${brows.glad}${lips((m) => `M${x - width} ${m - 2}q${width} ${width * 1.2} ${width * 2} 0`)}</g>
    <g class="fp-idle">${brows.idle}${lips((m) => `M${x - width} ${m}h${width * 2}`)}</g>
    <g class="fp-sad">${brows.sad}${lips((m) => `M${x - width} ${m + 3}q${width} ${-width * 1.2} ${width * 2} 0`)}${tear}</g>`;
}

const coat = (fill: string, collar = BONE) => shape('M8 124c2-24 16-31 32-33h20c16 2 30 9 32 33z', fill) + shape('M40 90l10 16 10-16-3 26H43z', collar, 1.6);
const neck = (skin: string) => shape('M42 74h16v20l-8 7-8-7z', skin);

const PEOPLE: Record<FamilyId, string[]> = {
  mortlake: [
    `${coat('#2e2940')}${shape('M35 84l15 14 15-14 5 12-20 14-20-14z', '#fff')}${shape('M26 46c0-28 48-28 48 0 1 24-8 42-24 42S25 70 26 46z', BONE)}
      ${shape('M26 42c-10 4-10 32 2 40 6 0 7-6 4-12-3-8-2-18-6-28zM74 42c10 4 10 32-2 40-6 0-7-6-4-12 3-8 2-18 6-28z', '#cfcad8')}${line('M42 26q8-5 16 0M44 31q6-3 12 0', 1.2)}
      ${face({ y: 48, mouth: 79, width: 6, brow: '#77718a' })}${line('M50 52l-4 13h7')}${shape('M50 70c-8-5-18 0-22-5 2 11 16 11 22 7 6 4 20 4 22-7-4 5-14 0-22 5z', '#cfcad8')}${oval(50, 108, 4, 4, RED, 1.4)}`,
    `${shape('M30 50C18 20 30 2 50 2s32 18 20 48c-2 8-38 8-40 0z', '#38304d')}${line('M36 40C30 22 38 10 50 8M46 38C44 24 48 16 54 10M58 40c6-12 4-22 0-28', 1.3, '#8a7daa')}
      ${coat('#6d3657', '#6d3657')}${shape('M43 74h14v28H43z', BONE)}${shape('M31 50c0-18 38-18 38 0 0 18-8 34-19 34S31 68 31 50z', BONE)}${face({ y: 53, gap: 20, mouth: 76, width: 5 })}${line('M50 57l-3 9h5')}
      ${[34, 40, 46, 54, 60, 66].map((x, i) => oval(x, 98 + [0, 4, 6, 6, 4, 0][i], 3.4, 3.4, '#fff', 1.2)).join('')}${shape('M50 16l-6 3-10-4 4 8 8 1 4 5 4-5 8-1 4-8-10 4z', GOLD, 1)}`,
    `${coat('#354a3f')}${shape('M43 78h14v18H43z', PALE)}${shape('M33 44c0-24 34-24 34 0 0 26-6 44-17 44S33 70 33 44z', PALE)}${shape('M31 46c-3-26 12-28 19-28-2 8-10 12-15 14-1 6-2 10-4 14zM69 46c3-26-12-28-19-28 2 8 10 12 15 14 1 6 2 10 4 14z', '#5a3a28')}
      ${face({ y: 50, gap: 18, r: 5.6, mouth: 78, width: 5 })}${line('M50 54l-4 14h7')}<circle cx="59" cy="50" r="10" fill="none" stroke="${GOLD}" stroke-width="2.6"/>${line('M69 52q6 24-4 44', 1.4, GOLD)}
      ${shape('M50 98l-15-8v18zM50 98l15-8v18z', '#8e4fa3')}${oval(50, 98, 4, 5, '#8e4fa3')}`,
    `${shape('M14 124c0-24 14-34 36-34s36 10 36 34z', '#d9b98c')}${Array.from({ length: 9 }, (_, i) => oval(18 + i * 8, 96 + [0, 4, 7, 8, 9, 8, 7, 4, 0][i], 7, 9, '#fff', 1.4)).join('')}
      ${shape('M20 56c0-30 60-30 60 0 0 26-12 38-30 38S20 82 20 56z', '#e3c598')}${shape('M22 40c-12 2-14 20-6 30 8-4 12-14 12-26zM78 40c12 2 14 20 6 30-8-4-12-14-12-26z', '#3d3038')}${oval(50, 75, 17, 14, '#8a7466')}
      ${face({ y: 54, gap: 28, r: 8, mouth: 81, width: 6, brow: '#7a5c3a' })}${oval(50, 69, 6, 4, INK)}${line('M44 40q6-5 12 0M42 34q8-5 16 0', 1.5)}${shape('M36 32l-3-18 9 9 8-13 8 13 9-9-3 18z', GOLD)}${oval(50, 26, 3, 3, RED, 1)}`,
  ],
  bogsworth: [
    `${coat('#28455c', '#28455c')}${oval(36, 112, 3, 3, GOLD, 1.2)}${oval(64, 112, 3, 3, GOLD, 1.2)}${shape('M26 46c0-22 48-22 48 0v18H26z', '#dcae8a')}
      ${shape('M24 56c-6 30 8 50 26 50s32-20 26-50c-6 10-14 10-26 10S30 66 24 56z', '#aaad98')}${line('M34 76q2 14 8 22M50 84v18M66 76q-2 14-8 22', 1.3)}${shape('M58 88c8-5 14-4 18 0 3-3 6-4 8-3-2 3-2 6 0 9-3 0-6-1-8-3-4 4-10 4-18-3z', '#f08a5d', 1.4)}
      ${face({ y: 49, mouth: 74, width: 5, brow: '#5f624f' })}${shape('M46 56c0-3 8-3 8 0 4 8-12 8-8 0z', '#d08a6a', 1.6)}${shape('M20 34c-4-18 60-18 60 0-6-3-54-3-60 0z', '#f1ead8')}${shape('M22 34c10-4 46-4 56 0l4 6c-14-6-50-6-64 0z', INK)}
      ${line('M50 18v11M45 25q5 6 10 0M46 21h8', 2, GOLD)}${line('M43 76L22 82', 3.4, '#5a3a28')}${shape('M14 76h10v11c-4 3-10 1-10-3z', '#5a3a28')}`,
    `${coat('#7a7f3a')}${line('M20 60C14 40 12 24 16 8M82 60c6-20 8-34 4-50', 2.4, '#8fae5a')}${shape('M13 6h6v16h-6zM83 8h6v16h-6z', '#6b4526', 1.4)}${shape('M24 58c-6-14 0-28 12-32h28c12 4 18 18 12 32-4 18-48 18-52 0z', '#4a2f22')}${neck('#c98f6b')}${shape('M27 54c0-24 46-24 46 0 0 20-9 32-23 32S27 74 27 54z', '#c98f6b')}
      ${shape('M8 36c4-8 20-8 24-10 2-18 34-18 36 0 4 2 20 2 24 10-14 6-70 6-84 0z', '#d8b765')}${line('M32 27q18 6 36 0', 4, '#5d7a34')}
      ${face({ y: 57, mouth: 77, width: 7 })}<g fill="none" stroke="${INK}" stroke-width="2"><circle cx="39" cy="57" r="10"/><circle cx="61" cy="57" r="10"/><path d="M49 56q1-2 2 0"/></g>${line('M50 62l-3 6h5')}
      ${shape('M62 22c2-8 12-8 12 0 4 2 2 6-2 6s-10 0-10-6z', '#7fb35a', 1.4)}${oval(66, 17, 2, 2, '#fff', 1)}`,
    `${coat('#5b6b52', '#5b6b52')}${shape('M42 62h16v40H42z', '#e6cfae')}${line('M44 86h12M44 92h12', 1.1)}${shape('M34 40c0-18 32-18 32 0 0 22-6 38-16 38S34 62 34 40z', '#e6cfae')}
      ${face({ y: 44, gap: 17, r: 5.6, mouth: 71, width: 5 })}${shape('M50 47c5 3 6 9 0 10-6-1-5-7 0-10z', '#e09a7a', 1.6)}${shape('M50 60c-6-3-16 2-18 18 7-4 13-8 18-13 5 5 11 9 18 13-2-16-12-21-18-18z', '#7a5634')}
      ${shape('M22 31c10-6 12-20 28-20s18 14 28 20c-14 5-42 5-56 0z', '#8b9a5a')}${line('M34 26q16 5 32 0', 1.6)}${line('M70 20c10 0 12 10 6 12s-6-6-2-6', 1.8)}${shape('M28 18c-8-4-12 4-6 7l8 0z', '#5cb8ff', 1.3)}${line('M90 124V58c0-16-4-30-10-40', 2.4, '#c79a6b')}`,
    `${shape('M6 124c0-26 18-36 44-36s44 10 44 36z', '#5f8a45')}${shape('M14 66c0-14 14-22 36-22s36 8 36 22c0 18-16 28-36 28S14 84 14 66z', '#8fc266')}${oval(30, 42, 15, 15, '#8fc266')}${oval(70, 42, 15, 15, '#8fc266')}
      ${face({ y: 42, gap: 40, r: 10, mouth: 74, width: 20, brow: '#2f4a22' })}${oval(46, 60, 1.5, 1.5, INK, 1)}${oval(54, 60, 1.5, 1.5, INK, 1)}${[[22, 64], [79, 66], [26, 82], [74, 83]].map(([x, y]) => oval(x, y, 3, 2.4, '#5f8a45', 1)).join('')}
      ${shape('M50 102l-17-9v18zM50 102l17-9v18z', RED)}${oval(50, 102, 4.5, 5, RED)}`,
  ],
  fangley: [
    `${coat('#c2473a', '#fff')}${line('M22 100l10 22M78 100l-10 22', 3, GOLD)}${neck('#e3b996')}${shape('M28 48c0-22 44-22 44 0 0 24-8 40-22 40S28 72 28 48z', '#e3b996')}${shape('M27 50c-2-10 0-16 4-18l3 14zM73 50c2-10 0-16-4-18l-3 14z', INK)}
      ${face({ y: 50, mouth: 80, width: 5 })}${line('M50 54l-3 10h6')}${line('M50 70c-10-4-14 6-22 3-7-3-4-12 2-9M50 70c10-4 14 6 22 3 7-3 4-12-2-9', 3.4)}
      ${shape('M31 30L28 2h44l-3 28z', '#c2473a')}${shape('M30 22h40l-1 8H31z', GOLD)}${shape('M18 32c6-5 58-5 64 0-10 6-54 6-64 0z', '#c2473a')}`,
    `${shape('M22 90C10 50 20 14 50 14s40 36 28 76z', '#3a2233')}${coat('#2f6b66', '#2f6b66')}${shape('M29 48c0-20 42-20 42 0v16H29z', '#d8a07c')}${shape('M28 56c-4 26 8 46 22 54 14-8 26-28 22-54-6 8-12 8-22 8s-16 0-22-8z', '#8a5078')}${line('M38 80q2 10 8 18M50 82v20M62 80q-2 10-8 18', 1.3, '#d6abc6')}
      ${face({ y: 47, mouth: 73, width: 5 })}${line('M50 51l-3 8h6')}${line('M36 32q14-10 28 0', 1.4, '#b98aa8')}<g>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="72" cy="17" rx="5" ry="7" fill="#f2719a" stroke="${INK}" stroke-width="1.2" transform="rotate(${a} 72 25)"/>`).join('')}${oval(72, 25, 4, 4, GOLD, 1.2)}</g>
      <g fill="none" stroke="${GOLD}" stroke-width="3"><circle cx="24" cy="68" r="6"/><circle cx="76" cy="68" r="6"/></g>`,
    `${shape('M0 124c0-32 14-42 30-46h40c16 4 30 14 30 46z', '#a9714c')}${shape('M18 124c0-20 4-34 12-44l12 16h16l12-16c8 10 12 24 12 44z', BONE)}${line('M24 106h52M22 116h56', 5, RED)}${shape('M34 68h32v18c-8 8-24 8-32 0z', '#a9714c')}
      ${shape('M33 46c0-24 34-24 34 0 0 20-4 34-17 34S33 66 33 46z', '#a9714c')}${oval(31, 52, 4, 6, '#a9714c')}${oval(69, 52, 4, 6, '#a9714c')}${face({ y: 48, gap: 18, r: 5.6, mouth: 73, width: 6 })}${shape('M46 54h8l1 6h-10z', '#8f5b3a', 1.4)}
      ${shape('M50 65c-3-4-10-3-13 1 4 1 9 3 13 1 4 2 9 0 13-1-3-4-10-5-13-1z', INK, 1)}${line('M42 30q4-4 8-4', 2, '#e0b592')}`,
    `${coat('#e0b23c')}${Array.from({ length: 8 }, (_, i) => oval(22 + i * 8, 94 + [0, 3, 5, 6, 6, 5, 3, 0][i], 7, 7, i % 2 ? '#fff' : '#5cb8ff', 1.3)).join('')}${oval(20, 48, 13, 15, '#e07a2f')}${oval(80, 48, 13, 15, '#e07a2f')}
      ${shape('M25 54c0-28 50-28 50 0 0 24-10 36-25 36S25 78 25 54z', '#fbf7ee')}${shape('M39 40l-4 13 4 12 4-12zM61 40l-4 13 4 12 4-12z', '#8fc3e8', 1)}${shape('M34 77c4-8 28-8 32 0 0 10-32 10-32 0z', '#f0907c', 1.6)}
      ${face({ y: 53, mouth: 78, width: 9 })}${oval(50, 64, 6.5, 6.5, '#e0402c')}${shape('M42 26l2-18h14l2 18z', '#4b7a3f')}${shape('M36 27c4-4 26-4 30 0-6 4-24 4-30 0z', '#4b7a3f')}${line('M58 10q8-8 6-9', 1.6)}${oval(65, 5, 3, 3, '#ff8fb8', 1.2)}`,
  ],
  quill: [
    `${coat('#6b5a3e')}${shape('M22 58C4 58 6 36 18 36 10 20 28 10 36 18 42 4 60 4 64 18c10-8 26 2 18 18 14 0 14 22-4 22z', '#f2f0ea')}${neck('#f0d2b4')}${shape('M28 50c0-22 44-22 44 0 0 24-8 38-22 38S28 74 28 50z', '#f0d2b4')}
      ${face({ y: 54, mouth: 79, width: 5, brow: '#a5a29a' })}<g fill="none" stroke="${INK}" stroke-width="2.4"><circle cx="38" cy="54" r="11"/><circle cx="62" cy="54" r="11"/><path d="M48 52q2-2 4 0M27 52l-3-2M73 52l3-2"/></g>${shape('M50 60c4 4 5 9 0 10-5-1-4-6 0-10z', '#e3a889', 1.4)}
      ${shape('M50 100l-13-7v15zM50 100l13-7v15z', '#3a9aa8')}`,
    `${coat('#f2f0ea', '#7b9ab5')}${line('M36 4l28 18M64 2L38 24', 3.6, GOLD)}${oval(50, 13, 15, 12, '#8c4f2a')}${shape('M27 54C22 22 38 18 50 18s28 4 23 36z', '#8c4f2a')}${neck('#a9714c')}
      ${shape('M31 52c2-14 12-18 19-18s17 4 19 18c0 20-7 34-19 34S31 72 31 52z', '#a9714c')}${face({ y: 54, gap: 19, r: 6, mouth: 77, width: 5 })}${line('M50 58l-3 9h5')}
      ${line('M32 92c0 18 8 22 14 22M68 92c0 10-6 16-12 18', 2.8, '#41506b')}${oval(51, 114, 6, 6, '#b9c4d0')}${oval(29, 68, 2.5, 3.5, '#5cb8ff', 1)}${oval(71, 68, 2.5, 3.5, '#5cb8ff', 1)}`,
    `${coat('#49597a', '#49597a')}${shape('M28 48c0-20 44-20 44 0v20H28z', '#ecc9ae')}${shape('M26 56c-4 20-2 44 6 66h36c8-22 10-46 6-66-6 8-14 10-24 10s-18-2-24-10z', '#e8e6e0')}${line('M36 80q0 20 6 38M50 86v34M64 80q0 20-6 38', 1.2)}
      ${face({ y: 52, mouth: 76, width: 5, brow: '#b9b5aa' })}${shape('M50 56c5 4 6 9 0 10-6-1-5-6 0-10z', '#dd9c80', 1.4)}${shape('M26 38C26 14 44 6 62 8c16 2 26 12 26 34-6-8-10-14-18-16 2 4 3 8 4 12z', '#7f9fd0')}${line('M34 22l8 12M48 13l8 22', 1.3)}${shape('M24 34h52v7H24z', '#fff')}${oval(88, 46, 6, 6, '#fff')}`,
    `${shape('M10 124V98h80v26z', '#8a98a5')}${oval(20, 108, 3, 3, GOLD, 1.2)}${oval(80, 108, 3, 3, GOLD, 1.2)}${shape('M42 84h16v16H42z', '#6d7a87')}${shape('M26 32c0-6 6-10 24-10s24 4 24 10v46c0 6-6 10-24 10s-24-4-24-10z', '#b9c6d2')}
      ${line('M27 34c8 4 38 4 46 0', 1.6)}${oval(23, 56, 4, 8, '#6d7a87')}${oval(77, 56, 4, 8, '#6d7a87')}${line('M50 22V10', 2.6)}${oval(50, 8, 5, 5, RED)}${face({ y: 53, gap: 23, r: 7.5, mouth: 78, width: 9 })}<path d="M46 63h8l-4 7z" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/>
      ${[[31, 82], [69, 82]].map(([x, y]) => oval(x, y, 1.8, 1.8, '#5a6671', 1)).join('')}${shape('M50 106l-13-7v14zM50 106l13-7v14z', INK)}${line('M66 66l5 4-3 6', 1.3)}`,
  ],
  hollow: [
    `<g opacity=".92">${shape('M20 126C16 60 22 20 50 20s34 40 30 106l-10-8-10 8-10-8-10 8-10-8z', '#e3f4f2')}</g>${line('M28 74q-2 20-2 34M72 74q2 20 2 34', 1.2, '#7fb0b0')}${face({ y: 52, gap: 24, r: 7.5, mouth: 82, width: 6 })}
      ${shape('M50 69c-7-5-16 0-20-4 2 10 14 10 20 6 6 4 18 4 20-6-4 4-13-1-20 4z', '#6a8f92')}${shape('M34 26l2-20h28l2 20z', INK)}${line('M24 27c8 4 44 4 52 0', 4)}${shape('M50 98l-15-8v16zM50 98l15-8v16z', '#8e4fa3')}${oval(50, 98, 4, 4.6, '#8e4fa3')}`,
    `${coat('#23202f', '#23202f')}${shape('M43 74h14v22H43z', PALE)}<path d="M14 120C8 60 18 14 50 14s42 46 36 106z" fill="#2a2740" stroke="${INK}" stroke-width="2"/>${shape('M30 52c0-22 40-22 40 0 0 20-8 34-20 34S30 72 30 52z', PALE)}${shape('M29 54c-4-26 8-32 21-32s25 6 21 32c-6-12-12-16-21-16s-15 4-21 16z', '#8a8498')}
      ${face({ y: 55, gap: 20, r: 6.2, mouth: 77, width: 5 })}${line('M50 59l-3 8h5')}<g stroke="${INK}" stroke-width=".9" opacity=".5"><path d="M30 44l38 38M30 58l26 26M36 36l34 34M46 34l24 24M70 44L32 82M70 58L44 84M64 36L30 70M54 34L30 58" fill="none"/></g>
      ${[36, 50, 64].map((x) => oval(x, x === 50 ? 14 : 19, 6, 6, '#b0486e', 1.2)).join('')}`,
    `${shape('M2 124C4 92 8 78 22 62l12 28h32l12-28c14 16 18 30 20 62z', RED)}${shape('M16 124c2-22 14-30 24-33h20c10 3 22 11 24 33z', INK)}${shape('M41 90l9 12 9-12-2 24H43z', '#fff', 1.4)}${neck('#dfe3ea')}${shape('M31 50l-8-10 1 18 7 4zM69 50l8-10-1 18-7 4z', '#dfe3ea')}${shape('M31 46c0-22 38-22 38 0 0 24-7 42-19 42S31 70 31 46z', '#dfe3ea')}
      ${shape('M30 50c-4-28 8-34 20-34s24 6 20 34c-2-8-4-12-8-16-4 0-8 2-12 8-4-6-8-8-12-8-4 4-6 8-8 16z', '#262038')}${face({ y: 54, gap: 19, r: 6, mouth: 76, width: 6 })}${line('M50 58l-3 9h5')}
      <path d="M45 77l2 6 2-6zM51 77l2 6 2-6z" fill="#fff" stroke="${INK}" stroke-width="1"/>`,
    `${shape('M14 124c0-22 8-34 22-42h28c14 8 22 20 22 42z', '#26243a')}${line('M26 104q4 8 2 18M38 98q4 12 2 24M62 98q-4 12-2 24M74 104q-4 8-2 18', 1.4, '#6c6a94')}${shape('M22 52c0-26 56-26 56 0 0 24-12 38-28 38S22 76 22 52z', '#3a3658')}
      ${face({ y: 50, gap: 26, r: 9, brow: '#a9a6da' })}${shape('M40 61c4-5 16-5 20 0l-10 26z', GOLD)}${line('M44 67q6 4 12 0', 1.5)}${shape('M38 28l2-24h20l2 24z', INK)}${line('M31 29c8 3 30 3 38 0', 4)}${line('M40 22h20', 4, '#b0486e')}
      ${shape('M36 94l14 6 14-6-3 13-11-5-11 5z', '#fff', 1.4)}`,
  ],
};

/** What is behind them: striped wallpaper with ink lines in the corners. */
const behind = (id: FamilyId) => `<rect width="100" height="124" fill="${TONES[id][0]}"/>${[5, 25, 45, 65, 85].map((x) => `<rect x="${x}" width="9" height="124" fill="${TONES[id][1]}" opacity=".13"/>`).join('')}${hatch(6, 4, 7)}${hatch(72, 4, 7)}${hatch(6, 17, 4)}${hatch(84, 17, 4)}`;

export type PortraitMood = 'glad' | 'idle' | 'sad' | 'gone';
export const moodName = (mood: number, gone: boolean): PortraitMood => (gone ? 'gone' : mood <= READY ? 'sad' : mood > 0 ? 'glad' : 'idle');

export function portrait(id: string, mood: PortraitMood) {
  const [family, n] = id.split('-') as [FamilyId, string];
  return h('div.portrait', { 'data-look': mood, html: `<svg viewBox="0 0 100 124" aria-hidden="true">${behind(family)}${PEOPLE[family][Number(n)]}<path class="fp-ribbon" d="M66 0h20l14 17v20z" fill="${INK}"/></svg>` });
}

const ARTS: Record<Art, string> = {
  animal: `${line('M44 84v11M56 83v12M40 95h8M52 95h8', 3, '#f08a2f')}${shape('M20 72c0-18 18-26 36-22 4-14 2-26 8-32 8-6 20 0 20 10l-8 4c2 22 2 50-26 52-18 1-30-2-30-12z', '#fff')}${shape('M84 26l13 4-13 5z', '#f08a2f')}${oval(75, 24, 2.4, 2.4, INK, 1)}${line('M34 66q12 8 24-2', 2.4)}`,
  food: `${shape('M10 52h80c0 24-16 36-40 36S10 76 10 52z', '#d9654f')}${oval(50, 52, 40, 9, '#f3d79a')}${oval(38, 52, 7, 3.4, '#7fae58', 1.4)}${oval(62, 53, 7, 3.4, '#fff', 1.4)}${line('M34 36q-6-8 0-14t0-14M52 36q-6-8 0-14t0-14M70 36q-6-8 0-14t0-14', 3, '#9a93ad')}`,
  weather: `${line('M26 66l-5 12M80 66l-5 12M66 84l-3 8', 3.4, '#5cb8ff')}${shape('M24 56c-18-2-16-26 2-26 4-20 36-22 42-2 22-4 26 28 6 28z', '#cfd8e6')}${shape('M52 50L38 74h12l-6 22 24-30H54l8-16z', '#ffc63a')}`,
  love: `${shape('M50 88C10 58 10 22 34 20c10 0 14 8 16 14 2-6 6-14 16-14 24 2 24 38-16 68z', '#e0506f')}${line('M50 34l-8 14 14 8-10 14', 3.4)}${line('M24 40q0-8 7-10', 3, '#fff')}`,
  money: `${shape('M38 30h24c22 18 28 58-12 58S16 48 38 30z', '#8b9a5a')}${shape('M36 14c8 6 20 6 28 0l-4 16H40z', '#8b9a5a')}${line('M36 31h28', 5, GOLD)}<circle cx="50" cy="62" r="14" fill="${GOLD}" stroke="${INK}" stroke-width="2.4"/>${line('M50 53v18M55 57q-10-5-10 1t10 5-10 6', 2.4)}`,
  house: `${shape('M64 30V10h10v26z', '#a8402f')}${shape('M22 90V46h52v44z', '#8f7fb0')}${shape('M14 48L46 14l38 34z', '#4b3f66')}${shape('M42 90V66h14v24z', INK)}${shape('M28 54h10v12H28zM60 54h10v12H60z', '#ffc63a')}${line('M33 54v12M65 54v12', 1.6)}`,
  travel: `${line('M50 64V10', 4, '#6b4526')}${shape('M54 14c18 10 26 26 28 42H54z', '#fff')}${shape('M46 22C32 32 24 44 22 56h24z', '#f3d79a')}${shape('M14 64h72c-4 18-14 24-36 24S18 82 14 64z', '#a8402f')}${line('M6 92q8-7 16 0t16 0 16 0 16 0 16 0', 3.4, '#5cb8ff')}`,
  work: `${line('M36 36V24h28v12', 4)}${shape('M12 36h76v48H12z', '#8a5a33')}${line('M12 56h76', 3)}${shape('M43 50h14v13H43z', GOLD)}${line('M20 44v32M80 44v32', 1.6)}`,
  letter: `${shape('M10 26h80v54H10z', BONE)}${line('M10 26l40 32 40-32M10 80l30-30M90 80L60 50', 2.6)}<circle cx="50" cy="60" r="11" fill="${RED}" stroke="${INK}" stroke-width="2"/>${line('M45 60h10M50 55v10', 2.2, BONE)}`,
  music: `${line('M36 74V22l44-8v52', 5)}${line('M36 34l44-8', 8)}${oval(26, 76, 12, 9, '#5cb8ff')}${oval(70, 68, 12, 9, '#ff8fb8')}`,
  health: `${shape('M36 34h28c20 10 22 54-14 54S16 44 36 34z', '#7fd0a0')}${shape('M38 18h24v18H38z', BONE)}${shape('M36 10h28v11H36z', '#8a5a33')}${shape('M32 52h36v24H32z', '#fff')}${line('M50 56v16M42 64h16', 4.5, RED)}`,
  party: `${line('M34 58V38M50 58V34M66 58V38', 5, '#5cb8ff')}${shape('M20 60h60v28H20z', '#ff8fb8')}${shape('M20 60c6 10 12 10 15 0 5 12 11 12 15 0 5 12 11 12 15 0 4 10 9 10 15 0z', '#fff')}${[[34, 26], [50, 22], [66, 26]].map(([x, y]) => shape(`M${x} ${y - 9}c8 9 6 16 0 16s-8-7 0-16z`, '#ffc63a', 1.6)).join('')}${line('M12 89h76', 4)}`,
  object: `${shape('M26 66l4-46h40l4 46z', '#5a5078')}${shape('M8 68c10-9 74-9 84 0-12 12-72 12-84 0z', '#5a5078')}${shape('M27 54h46l1 11H26z', '#e0506f')}${shape('M64 56c4-22 12-34 22-38 0 16-6 28-16 38z', '#7fd0a0')}${line('M68 54q6-18 14-28', 1.6)}`,
  ghost: `${shape('M20 90c-2-44 4-76 30-76s32 32 30 76l-10-8-10 8-10-8-10 8-10-8z', '#e3f4f2')}${oval(40, 42, 5, 7, INK, 1)}${oval(60, 42, 5, 7, INK, 1)}${oval(50, 60, 6, 8, INK, 1)}`,
  twist: `${line('M22 40a30 30 0 0 1 54-6M78 60a30 30 0 0 1-54 6', 9, '#8e4fa3')}${shape('M82 14v28H56z', '#8e4fa3')}${shape('M18 86V58h26z', '#8e4fa3')}`,
  forget: `${oval(50, 60, 32, 29, '#f0d2b4', 2.6)}${oval(62, 27, 12, 12, '#e88f7a', 2.4)}${line('M34 54l9 9M43 54l-9 9M58 54l9 9M67 54l-9 9M42 78q8-7 16 0', 3.4)}${shape('M20 14l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1zM86 8l2 5 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1z', '#ffc63a', 1.6)}`,
  will: `${shape('M24 14h46c8 0 8 12 0 12v54H30c-10 0-10-12 0-12V26c-8 0-12-12-6-12z', BONE)}${line('M38 36h24M38 46h24M38 56h14', 3)}${shape('M58 58l24-38c6 0 10 4 8 10L66 64l-10 4z', '#7fd0a0')}`,
};

export const eventArt = (art: Art) => h('i.event-art', { html: `<svg viewBox="0 0 100 100" aria-hidden="true">${ARTS[art]}</svg>` });

/** Marks whoever is sad enough for an ending. */
export const COFFIN = `<svg viewBox="0 0 60 100" aria-hidden="true"><path d="M20 4h20l16 26-12 66H16L4 30z" fill="#8a5a33" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M30 24v42M18 38h24" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"/></svg>`;
export const coffinIcon = () => h('i.coffin-icon', { html: COFFIN });
