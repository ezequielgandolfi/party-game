import type { DoodlePhone } from '../../games/doodle/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar, voteScreen, writeForm } from './common.ts';
import { easel } from './easel.ts';
import type { Screen } from './main.ts';

const data = (s: PhoneState) => s.view.data as DoodlePhone;

const draw: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const pad = easel(ctx, data(first).strokes);
  root.append(h('div.studio', {}, pad.spot,
    h('div.studio-side', {}, h('p.draw-this', {}, 'Draw ', h('b', {}, data(first).prompt!)), pad.tools,
      h('button.big', { onclick: () => ctx.act('finish') }, 'Done'))));
  document.body.classList.add('full');
  pad.fit();
  let finished = false;
  return (state) => {
    clock.set(state.view.timer);
    if (finished) return;
    if (data(state).finished) {
      finished = true;
      replace(root.querySelector('.studio')!, h('p.lead', {}, 'Lovely. I think. Waiting for the other artists.'));
    } else pad.update(data(state).strokes.length);
  };
};

const title: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const form = writeForm(ctx, { action: 'lie', label: 'Your fake title', send: 'Send my title', maxlength: 40, suggest: 'Norbert, write one for me' });
  root.append(h('p.fact', {}, 'Give the drawing on the TV a title that sounds real.'), form.el);
  return (state) => {
    clock.set(state.view.timer);
    form.sent(data(state).submitted, 'Your title:', 'Now act natural.');
  };
};

const artist: Screen = (root, first) => {
  root.append(h('p.lead', {}, 'The TV shows your work:'), h('div.answer', {}, data(first).prompt!),
    h('p.lead', {}, 'Say nothing. You get points when they recognise it.'));
};

export const doodleScreens: Record<string, Screen> = {
  'doodle:intro': introScreen,
  'doodle:draw': draw,
  'doodle:title': title,
  'doodle:artist': artist,
  'doodle:vote': voteScreen('Which title is the real one?'),
  'doodle:reveal': message('Look at the TV!'),
  'doodle:scores': scoresScreen('Nothing this round. True art is misunderstood.'),
  'doodle:final': finalScreen('Nothing this round. True art is misunderstood.'),
};
