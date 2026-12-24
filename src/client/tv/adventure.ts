import type { AdventureTv } from '../../games/adventure/view.ts';
import { backArt, COIN, figureArt, itemArt } from '../lib/adventure.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { HEART } from '../lib/cellar.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './adventure.css';

const icon = (html: string, className = '') => h(`i${className}`, { html });
const signed = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);

const story: Scene = (root, first) => {
  const d = first.view.data as AdventureTv;
  root.append(h('div.adventure-back', { html: backArt(d.setting) }));
  if (d.stage === 'end') {
    root.append(h('div.adventure-end.display', {}, d.alive ? 'You are alive!' : 'The end. For you.', h('p', {}, d.alive ? `And you have ${d.coins} ${d.coins === 1 ? 'coin' : 'coins'}` : 'It was a short story')));
    return () => {};
  }
  if (d.stage === 'opening') {
    root.append(h('div.adventure-opening', {}, h('div.adventure-head', {}, h('h2.display', {}, d.title)), h('div.adventure-text', {}, d.text)));
    return () => {};
  }
  const clock = first.view.timer && timerBadge(root);
  const bag = h('div.adventure-bag');
  const text = h('div.adventure-text');
  const options = h('div.adventure-options');
  const party = d.party.map((id) => ({ id, face: avatar(byId(first, id)) }));
  root.append(
    h('div.adventure-head', {}, h('div.round-tag', {}, `Chapter ${d.step} of ${d.steps}`), h('h2.display', {}, d.title)), bag, text, options,
    h('div.adventure-figures', { html: d.art.map(figureArt).join('') }),
    h('div.adventure-party', { 'data-count': party.length > 5 ? 'many' : 'few' }, ...party.map((x) => x.face)));
  let effect: HTMLElement | undefined;
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as AdventureTv;
    const over = now.stage === 'outcome';
    replace(bag, ...Array.from({ length: Math.max(3, now.hearts) }, (_, i) => icon(HEART, i < now.hearts ? '' : '.adventure-gone')),
      icon(COIN, '.adventure-coin'), h('b.display', {}, String(now.coins)), ...now.items.map((item) => icon(itemArt(item))));
    text.textContent = now.text;
    replace(options, ...now.options.map((o, i) => h(`div.adventure-option${o.needs ? '.adventure-golden' : ''}${i === now.chosen ? '.adventure-chosen' : ''}`, {},
      o.needs && icon(itemArt(o.needs)), h('span', {}, o.label), h('div.adventure-votes', {}, ...(now.votes?.[i] ?? []).map((id) => avatar(byId(state, id)))))));
    options.classList.toggle('adventure-over', over);
    const bad = (now.effect?.h ?? 0) < 0;
    party.forEach(({ id, face }) => {
      face.classList.toggle('adventure-ready', !over && now.voted.includes(id));
      face.classList.toggle('away', !byId(state, id).connected);
      setMood(face, !over ? 'idle' : bad ? 'panic' : now.effect?.h || (now.effect?.c ?? 0) > 0 || now.effect?.i ? 'happy' : 'idle');
    });
    if (!over || effect) return;
    root.querySelector('.timer')?.remove();
    const { h: hearts, c: coins, i: item } = now.effect!;
    effect = h('div.adventure-effect', {}, ...(hearts ? [h('b.display', {}, signed(hearts)), icon(HEART)] : []), ...(coins ? [h('b.display', {}, signed(coins)), icon(COIN)] : []),
      ...(item ? [h('b.display', {}, '+'), icon(itemArt(item))] : []));
    root.append(effect);
  };
};

export const adventureScenes: Record<string, Scene> = {
  'adventure:intro': introScene('Norbert\'s Terrible Adventure', [
    ['Listen', 'Norbert tells you what happens.'],
    ['Vote', 'The most votes decide what you all do.'],
    ['Survive', 'You share all hearts, so be careful.'],
  ]),
  'adventure:story': story,
  'adventure:final': recordScene('The book is closed'),
};
