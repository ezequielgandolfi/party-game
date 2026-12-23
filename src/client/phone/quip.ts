import type { QuipPhone } from '../../games/quip/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { SOLO, STRANGER } from '../lib/quip.ts';
import { ballotScreen } from './ballot.ts';
import { finalScreen, introScreen, scoresScreen, timeBar, writeForm } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './quip.css';

const data = (s: PhoneState) => s.view.data as QuipPhone;
const lead = (text: string) => h('p.lead', {}, text);
const promptText = (text: string) => h('p.quip-prompt', {}, text.replace('____', '______'));

const write: Screen = (root, first, ctx) => {
  const { prompt, number, of, maxlength } = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  const form = writeForm(ctx, {
    action: 'write', label: 'Something funny', send: 'Send', maxlength, suggest: 'Norbert, help! (half points)',
  });
  root.append(h('div.quip-write', {}, of > 1 && h('p.quip-step', {}, `Prompt ${number} of ${of}`), promptText(prompt!.text),
    prompt!.letters && h('div.quip-tiles', {}, ...[...prompt!.letters].map((l) => h('b', {}, l))), form.el));
  fitScreen(root, '.quip-write');
  return (state) => clock.set(state.view.timer);
};

const sent: Screen = (root, first) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  root.append(h('div.quip-sent', {}, h('h2', {}, 'Sent. Now look innocent.'), ...data(first).written.map((w) =>
    h('div.quip-note', {}, h('small', {}, w.prompt.replace('____', '...')), w.text,
      w.borrowed && h('em', {}, 'by Norbert, for half the points')))));
  fitScreen(root, '.quip-sent');
  return (state) => clock.set(state.view.timer);
};

const show: Screen = (root, first) => {
  const d = data(first);
  const own = d.kind === 'duel' && d.mine;
  root.append(lead(own ? 'Your answer is on the stage! Tell nobody.' : 'Look at the stage.'),
    h('div.quip-art', { html: own ? STRANGER : SOLO }));
};

const vote: Screen = (root, first, ctx) => {
  const d = data(first);
  // With many answers, they need the room, and the TV shows it too.
  if (d.medals && d.options!.length <= 4) root.append(promptText(d.prompt!.text));
  const title = d.medals === 2 ? 'Gold for the funniest. Then silver' : 'Which one is the funniest?';
  return ballotScreen(title, 'They are voting on your answer. Do not smile.')(root, first, ctx);
};

const result: Screen = (root, first) => {
  const { points, won, kind } = data(first);
  if (points === undefined) root.append(lead('Look at the stage. Some clapping would be nice.'));
  else {
    const lost = kind === 'duel' ? 'The other one won' : 'Too clever for them';
    const text = won ? 'They liked yours best!' : points ? 'Somebody liked it' : lost;
    root.append(h('div.score', {}, h('p', {}, text), h('div.display', {}, `+${points}`)));
  }
};

export const quipScreens: Record<string, Screen> = {
  'quip:intro': introScreen,
  'quip:write': write,
  'quip:sent': sent,
  'quip:show': show,
  'quip:vote': vote,
  'quip:result': result,
  'quip:scores': scoresScreen('Nobody laughed. Yet.'),
  'quip:final': finalScreen('A serious person, clearly.'),
};
