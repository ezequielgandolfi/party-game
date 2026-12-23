import type { AccusationTv } from '../../games/common/view.ts';
import type { PublicPlayer } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { sfx } from './audio.ts';
import './accuse.css';

const BEAT_MS = 420;
/** How long it takes to show all the votes, for the server to wait. */
export const votesMs = (votes: number) => 500 + votes * BEAT_MS;

/**
 * The suspects with a place for the votes against them. Before `shown` it only marks who has voted. After that, the votes
 * land one by one, and then the ids in `guilty` stand out. Needs a parent of about 1700x560.
 */
export function accuseBoard(players: PublicPlayer[], { nobody = 'Nobody' } = {}) {
  const el = h('div.accuse-board');
  const face = (id: string) => avatar(players.find((p) => p.id === id)!);
  let key = '';
  let seen = false;
  let started = false;

  return {
    el,
    set(d: AccusationTv, guilty: string[] = []) {
      const now = JSON.stringify([d, guilty]);
      if (now === key) return;
      key = now;
      const animate = started && d.shown && !seen;
      started = true;
      seen = d.shown;
      const columns = [...d.suspects, ...(d.nobody ? [{ id: 'nobody', by: d.nobody }] : [])];
      let i = 0;
      const total = columns.reduce((sum, c) => sum + c.by.length, 0);
      el.dataset.size = columns.length > 7 ? 'small' : columns.length > 5 ? 'medium' : 'large';
      replace(el, ...columns.map(({ id, by }) => h('div.accuse-seat', { class: `accuse-seat ${guilty.includes(id) ? 'guilty' : ''}`, style: `--late:${animate ? total * BEAT_MS : 0}ms` },
        h('div.accuse-votes', {}, ...by.map((v) => {
          const late = animate ? i++ * BEAT_MS : 0;
          if (animate) setTimeout(() => el.isConnected && sfx('stamp'), late);
          return h('i', { style: `animation-delay:${late}ms` }, face(v));
        })),
        id === 'nobody' ? h('div.accuse-nobody.display', {}, '?') : face(id),
        h('b', {}, id === 'nobody' ? nobody : players.find((p) => p.id === id)!.name),
        h('small', { class: d.shown || id === 'nobody' ? 'hide' : '' }, d.voted.includes(id) ? 'Ready' : d.waiting.includes(id) ? 'Thinking' : ''))));
    },
  };
}
