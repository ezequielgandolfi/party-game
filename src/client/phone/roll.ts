import { NORBERT, type RollPhone } from '../../games/roll/view.ts';
import { h, replace } from '../lib/dom.ts';
import { ladderBars } from '../lib/roll.ts';
import { tumblingDie } from '../lib/tumble.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import './roll.css';

const list = (ladders: number[]) => (ladders[0] === ladders[1] ? `${ladders[0] + 2}, twice` : ladders.map((l) => l + 2).join(' and '));

const climb: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const title = h('h2');
  const bars = h('div.roll-bars');
  const dice = [0, 1, 2, 3].map(() => tumblingDie());
  const choices = h('div.roll-do');
  root.append(h('div.roll-body', {}, title, bars, h('div.roll-dice', {}, ...dice.map((x) => x.el)), choices));
  let rolls = -1;
  let shown = '';
  return (state) => {
    const d = state.view.data as RollPhone;
    const me = d.seats.find((s) => s.id === state.me.id)!;
    bar.style.visibility = d.mine && state.view.timer ? '' : 'hidden';
    clock.set(state.view.timer);
    if (d.rolls !== rolls) {
      dice.forEach((x, i) => (d.stage === 'roll' && rolls >= 0 ? void x.roll(d.dice[i] - 1, 800 + i * 120) : x.set(d.dice[i] - 1)));
      rolls = d.rolls;
    }
    const climbing = d.mine && d.stage !== 'fall';
    bars.innerHTML = ladderBars(me.safe, new Map(climbing ? d.now : []), d.owners, me.id, d.mine && d.stage === 'choose' ? d.choices.flat() : []);
    title.textContent = d.mine ? { roll: 'Rolling...', choose: 'Which ladders?', decide: 'One more roll?', fall: 'You fell', safe: 'You are safe', won: 'You did it!' }[d.stage] : d.who === NORBERT ? 'Norbert is climbing' : 'Look at the TV';
    const key = `${d.rolls} ${d.stage} ${d.mine}`;
    if (key === shown) return;
    shown = key;
    const many = d.mine && d.stage === 'choose' && d.choices.length > 2;
    choices.classList.toggle('roll-many', many);
    if (d.mine && d.stage === 'choose') replace(choices, ...d.choices.map((c, i) => h('button', { onclick: () => ctx.act('pick', i) }, many ? list(c) : `Climb ${list(c)}`)));
    else if (d.mine && d.stage === 'decide') replace(choices, h('button.roll-again', { onclick: () => ctx.act('roll') }, 'Roll again'), h('button', { onclick: () => ctx.act('stop') }, 'Stop here'));
    else replace(choices, h('p', {}, `You have ${me.ladders} of ${d.goal} ladders`));
  };
};

export const rollScreens: Record<string, Screen> = {
  'roll:intro': introScreen,
  'roll:climb': climb,
  'roll:final': recordScreen('Mind the last step'),
};
