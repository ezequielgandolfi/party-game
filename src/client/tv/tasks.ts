import './tasks.css';
import type { PhotoView, TasksTv } from '../../games/tasks/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene, roundTag, scoresScene } from './common.ts';
import { byId, confetti, statusRow, timerBadge, voteCount, type Scene } from './scenes.ts';

const data = (s: TvState) => s.view.data as TasksTv;
const image = (state: TvState, photo: PhotoView) => h('img', { src: `/photo/${state.room}/${photo.id}`, alt: '' });

const shoot: Scene = (root, first) => {
  const d = data(first);
  const status = statusRow(first);
  const hint = h('div.prompt');
  root.append(roundTag(`Task ${d.round} of ${d.rounds}`, d.multiplier), h('div.question', {}, d.task), hint, status.row);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    hint.textContent = data(state).late ? 'Time is up! The last photos are on their way.' : 'Take a photo with your phone. The last one counts.';
    status.update(state, data(state).done);
  };
};

const show: Scene = (root, first) => {
  let shown: string | undefined;
  return (state) => {
    const { photos, showing, task } = data(state);
    const photo = photos[showing];
    const key = photo?.id ?? 'none';
    if (key === shown) return;
    shown = key;
    if (photo) {
      replace(root, h('div.tasks-wall', { style: `--turn:${showing % 2 ? 1.5 : -1.5}deg` }, h('div.tasks-print', {}, image(first, photo))),
        h('div.tasks-label', {}, h('div.round-tag', {}, `Photo ${showing + 1} of ${photos.length}`), h('div.tasks-task', {}, task)));
    } else replace(root, h('div.tasks-label', {}, h('div.tasks-task', {}, task)), h('h2.tasks-none.display', {}, 'No photos'));
  };
};

const medal = (kind: string, count: number) => count > 0 && h(`span.tasks-medal.${kind}`, {}, String(count));

/** All the photos next to each other. */
function wall(state: TvState) {
  const { photos } = data(state);
  const captions = new Map(photos.map((p) => [p.id, h('div.tasks-caption')]));
  const cells = new Map(photos.map((p) => [p.id, h('div.tasks-cell', {}, h('div.tasks-thumb', {}, image(state, p)), captions.get(p.id)!)]));
  const columns = photos.length <= 5 ? Math.max(3, photos.length) : Math.ceil(photos.length / 2);
  const el = h('div.tasks-grid', { class: `tasks-grid ${photos.length > 5 ? 'two-rows' : ''}`, style: `--n:${columns}` }, ...cells.values());
  return { el, captions, cells };
}

const vote: Scene = (root, first) => {
  const count = voteCount();
  root.append(h('div.question.small', {}, data(first).task), wall(first).el, h('div.tasks-foot', {}, count.el));
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    count.set(data(state).done.length, state.players.length);
  };
};

const reveal: Scene = (root, first) => {
  const { el, captions, cells } = wall(first);
  root.append(h('div.question.small', {}, data(first).task), el);
  let shown = false;
  return (state) => {
    const { photos } = data(state);
    if (shown || !photos[0]?.author) return;
    shown = true;
    for (const p of photos) {
      const author = byId(state, p.author!);
      cells.get(p.id)!.classList.toggle('best', p.best);
      replace(captions.get(p.id)!, avatar(author, p.points ? 'happy' : 'sad'),
        h('div', {}, h('div.nick', {}, author.nick),
          h('div.tasks-won', {}, medal('gold', p.gold), medal('silver', p.silver), p.points > 0 && h('b.display', {}, `+${p.points}`))));
    }
    if (photos.some((p) => p.best)) confetti(root, 40);
  };
};

export const tasksScenes: Record<string, Scene> = {
  'tasks:intro': introScene('Silly Tasks', [
    ['Listen', 'Norbert gives everybody the same silly task.'],
    ['Shoot', 'Take a photo with your phone before the time is up.'],
    ['Judge', 'Give a gold and a silver medal to the others.'],
  ]),
  'tasks:shoot': shoot,
  'tasks:show': show,
  'tasks:vote': vote,
  'tasks:reveal': reveal,
  'tasks:scores': scoresScene('Medal table'),
  'tasks:final': finalScene,
};
