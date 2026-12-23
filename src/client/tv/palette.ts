export const INK = '#1d1a2f';
export const PAPER = '#fff6e0';
export const TOMATO = '#f2553d';
export const SUN = '#ffc63a';
export const MINT = '#3fc7a0';
export const SKY = '#5cb8ff';
export const PINK = '#ff8fb8';

/** Another drawing, placed inside a poster. */
export const inset = (svg: string, x: number, y: number, width: number, height: number) =>
  svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${height}" `);
