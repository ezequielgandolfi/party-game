import { h } from '../lib/dom.ts';
import './map.css';

export interface MapPlace {
  id: string | number;
  /** The centre, in the units of the map. */
  x: number;
  y: number;
  label?: string;
}

interface MapOptions {
  width: number;
  height: number;
  /** SVG that fills the map: its viewBox is `0 0 width height`. */
  art: string;
  places: MapPlace[];
  /** Diameter of what can be tapped, in the units of the map. It should be at least 44 real pixels. */
  size: number;
  onPick(id: MapPlace['id']): void;
}

/**
 * A map to choose a place on. It takes all the space that is left and keeps its proportions. In a `full` scene its
 * parent has to be a column. `set` says which places can be tapped, which one is chosen, and what to mark.
 */
export function mapPicker({ width, height, art, places, size, onPick }: MapOptions) {
  const spots = places.map((p) => ({ id: p.id, el: h('button.mapp-spot', {
    style: `left:${(100 * p.x) / width}%;top:${(100 * p.y) / height}%;width:${(100 * size) / width}%;height:${(100 * size) / height}%`,
    'aria-label': p.label ?? String(p.id), onclick: () => onPick(p.id),
  }, h('i')) as HTMLButtonElement }));
  const sheet = h('div.mapp-sheet', {}, h('div.mapp-art', { html: art }), ...spots.map((s) => s.el));
  const el = h('div.mapp', {}, sheet);

  function resize() {
    if (!el.isConnected) return;
    const scale = Math.min(el.clientWidth / width, el.clientHeight / height);
    sheet.style.width = `${Math.floor(width * scale)}px`;
    sheet.style.height = `${Math.floor(height * scale)}px`;
  }
  const watch = () => (el.isConnected ? resize() : removeEventListener('resize', watch));
  addEventListener('resize', watch);
  requestAnimationFrame(resize);

  return {
    el,
    /** Call it when something above or below the map changes its height. */
    resize,
    /** `marks` adds a class to places, such as `{ kitchen: 'locked' }`. */
    set({ can, picked, marks = {} }: { can: MapPlace['id'][]; picked?: MapPlace['id']; marks?: Record<string, string> }) {
      for (const { id, el: spot } of spots) {
        spot.disabled = !can.includes(id);
        spot.className = `mapp-spot ${can.includes(id) ? 'can' : ''} ${id === picked ? 'picked' : ''} ${marks[id] ?? ''}`;
      }
      resize();
    },
  };
}
