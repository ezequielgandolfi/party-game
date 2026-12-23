import { h } from './dom.ts';
import './cards.css';

export interface CardFace {
  title: string;
  /** SVG. */
  art?: string;
  /** Shown big in a corner. */
  value?: string | number;
  text?: string;
  /** Colour of the band with the title. */
  tone?: string;
}

/** A playing card, 5em wide and 7em high, so `font-size` decides how big it is. Without a face, it shows its back. */
export const card = (face?: CardFace, cls = '') =>
  face
    ? h('div', { class: `card ${cls}`, style: face.tone && `--tone:${face.tone}` },
      face.value !== undefined && h('div.card-value.display', {}, String(face.value)),
      face.art && h('div.card-art', { html: face.art }),
      h('div.card-title', { class: `card-title ${face.title.length > 16 ? 'long' : ''}` }, face.title),
      face.text && h('div.card-text', {}, face.text))
    : h('div', { class: `card back ${cls}` }, h('i'));
