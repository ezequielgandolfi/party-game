import type { BluffPhone } from '../../games/bluff/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar, voteScreen, writeForm } from './common.ts';
import type { Screen } from './main.ts';

const data = (s: PhoneState) => s.view.data as BluffPhone;

const question = (state: PhoneState) => h('p.fact', {}, data(state).text.replace('____', '______'));

const lie: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const form = writeForm(ctx, { action: 'lie', label: 'Your fake answer', send: 'Send my lie', maxlength: 40, suggest: 'Norbert, write one for me' });
  root.append(question(first), form.el);
  return (state) => {
    clock.set(state.view.timer);
    form.sent(data(state).submitted, 'Your lie:', 'Now act natural.');
  };
};

export const bluffScreens: Record<string, Screen> = {
  'bluff:intro': introScreen,
  'bluff:lie': lie,
  'bluff:vote': voteScreen('Which one is true?', question),
  'bluff:reveal': message('Look at the TV!'),
  'bluff:scores': scoresScreen('Nothing this round. Lie better!'),
  'bluff:final': finalScreen('Nothing this round. Lie better!'),
};
