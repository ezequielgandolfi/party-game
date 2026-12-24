import { ROOMS, type LockedTv } from '../../games/lockedin/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replay, replace } from '../lib/dom.ts';
import { TINTS } from '../lib/heist.ts';
import { doorArt, furnitureArt, itemArt, padlock, wallArt } from '../lib/lockedin.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './lockedin.css';

const room: Scene = (root, first) => {
  const d = first.view.data as LockedTv;
  const clock = first.view.timer && timerBadge(root);
  const seat = (id: string) => first.players.findIndex((p) => p.id === id);
  const columns = Math.ceil(d.spots.length / 2);
  const spots = d.spots.map((s) => {
    const owner = h('i.lockedin-owner');
    const lock = h('i.lockedin-lock');
    return { owner, lock, el: h('div.lockedin-spot', {}, h('div.lockedin-thing', { html: furnitureArt(s) }), lock, h('div.lockedin-name', { style: s.name.length > 8 ? 'font-size:23px' : '' }, owner, s.name)) };
  });
  const door = h('div.lockedin-door', { html: doorArt(false) });
  const bag = h('div.lockedin-bag');
  const news = h('div.lockedin-news');
  const over = h('div.lockedin-over.display');
  const crew = d.scores.map((s) => {
    const face = avatar(byId(first, s.id));
    const score = h('b');
    return { face, score, el: h('div.lockedin-person', { style: `--tint:${TINTS[seat(s.id)]}` }, face, score) };
  });
  root.append(h('div.lockedin-wall', { style: `background:${d.wall}` }, h('div.lockedin-things', { html: wallArt(d) }),
    h('div.lockedin-spots', { style: `--columns:${columns}` }, ...spots.map((s) => s.el))),
  h('div.lockedin-side', {}, h('div.lockedin-title', {}, h('b', {}, d.name), h('span', {}, `Room ${d.round} of ${ROOMS}`)), door,
    h('div.lockedin-bagged', {}, h('b', {}, d.scores.length > 1 ? 'Shared bag' : 'Your bag'), bag), news, h('div.lockedin-crew', {}, ...crew.map((c) => c.el))), over);

  let told = 0;
  let packed = '';
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as LockedTv;
    now.spots.forEach((s, i) => {
      const { owner, lock, el } = spots[i];
      const p = byId(state, s.owner);
      if (owner.dataset.id !== p.id) replace(owner, avatar(p));
      owner.dataset.id = p.id;
      owner.style.setProperty('--tint', TINTS[seat(p.id)]);
      if (el.dataset.state !== s.state) lock.innerHTML = s.state === 'code' || s.state === 'locked' ? padlock(s.state === 'code') : '';
      el.dataset.state = s.state;
    });
    const items = now.bag.join();
    if (items !== packed) replace(bag, ...now.bag.map((item) => h('i', { html: itemArt[item] })));
    packed = items;
    if (now.event && now.event.n > told) {
      told = now.event.n;
      replace(news, avatar(byId(state, now.event.id)), h('span', {}, now.event.text));
      news.classList.toggle('lockedin-bad', !now.event.good);
      replay(news, 'lockedin-fresh');
      if (now.event.spot !== undefined) replay(spots[now.event.spot]?.el ?? door, now.event.good ? 'lockedin-hop' : 'lockedin-shake');
    }
    now.scores.forEach((s, i) => {
      crew[i].score.textContent = String(s.score);
      crew[i].el.classList.toggle('away', !byId(state, s.id).connected);
      setMood(crew[i].face, now.stage === 'out' ? 'happy' : now.stage === 'late' ? 'sad' : 'idle');
    });
    if (now.stage !== 'search' && !over.textContent) {
      root.querySelector('.timer')?.remove();
      door.innerHTML = doorArt(true);
      over.textContent = now.stage === 'out' ? 'Out!' : 'Time is up';
      if (now.stage === 'out') over.append(h('small', {}, `+${now.points}`));
    }
  };
};

export const lockedinScenes: Record<string, Scene> = {
  'lockedin:intro': introScene('Locked In With Norbert', [
    ['Search', 'Everybody has other furniture on the phone. All things go in one bag.'],
    ['Tell', 'Only you can read the notes you find. Read them to the others.'],
    ['Escape', 'Combine things, open locks, and find the code of the door.'],
  ]),
  'lockedin:room': room,
  'lockedin:final': recordScene('You may go home now'),
};
