import { HELP_NAMES, PRIZES, SAFE_STEPS, type DisappointPhone, type HelpResult } from '../../games/disappoint/view.ts';
import { HELP_ART } from '../lib/disappoint.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './disappoint.css';

const quiz: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const title = h('h2');
  const options = h('div.disappoint-options');
  const result = h('div.disappoint-result');
  const helps = h('div.disappoint-helps');
  const stop = h('button.disappoint-stop', { onclick: () => ctx.act('stop') });
  root.append(h('div.disappoint-body', {}, title, options, result, helps, stop));
  const fit = fitScreen(root, '.disappoint-body, .disappoint-options button, .disappoint-result');
  let shown = '';
  const told = (r: HelpResult, d: DisappointPhone) => {
    if (r.kind === 'half') return h('p', {}, 'Half of the work is done: one wrong answer is gone. The other half is on a break.');
    if (r.kind === 'friend') return h('p', {}, `${r.who} says: ${d.options[r.option]}. ${r.sure} percent sure.`);
    return h('p', {}, `The audience knows. ${r.bread} percent of them shouted: bread!`);
  };
  return (state) => {
    const d = state.view.data as DisappointPhone;
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer && d.choice === undefined ? '' : 'hidden';
    const key = JSON.stringify([d.stage, d.ladder, d.step, d.choice, d.helps, d.results.length, d.right]);
    if (key === shown) return;
    shown = key;
    const climbing = d.state === 'climbing';
    const open = d.stage === 'ask' && d.choice === undefined;
    const struck = d.results.flatMap((r) => (r.kind === 'half' ? r.struck : []));
    const poll = d.results.find((r) => r.kind === 'audience');
    const safe = Math.max(0, ...SAFE_STEPS.filter((s) => s <= d.climbed));
    title.textContent = d.stage === 'end' ? `Ladder ${d.ladder + 1}: ${d.prize} points`
      : d.stage === 'answer' ? { climbing: `Right! You have ${d.prize}.`, stopped: `You keep ${d.prize}.`, fallen: `You fell to ${d.prize}.`, top: 'You are at the top!' }[d.state]
        : climbing ? `For ${PRIZES[d.step]}. If you are wrong: ${safe ? PRIZES[safe - 1] : 0}.` : `You have ${d.prize}. Right answers give 10.`;
    options.style.display = d.stage === 'end' ? 'none' : '';
    replace(options, ...d.options.map((text, i) => !d.hidden.includes(i) && h('button', {
      class: `${d.choice === i ? 'disappoint-mine' : ''} ${struck.includes(i) ? 'disappoint-struck' : ''} ${d.right === i ? 'disappoint-right' : ''}`,
      disabled: !open || struck.includes(i), onclick: () => ctx.act('answer', i),
    }, h('span', {}, text), poll && poll.kind === 'audience' && h('small', {}, `${poll.shares[i]}%`))));
    const last = d.results[d.results.length - 1];
    if (d.choice === -1 && d.stage === 'ask') replace(result, h('p', {}, 'You stop here. Wise, or cowardly.'));
    else if (d.stage === 'end') replace(result, h('p', {}, d.ladder ? 'Look at the TV.' : 'There is one more ladder.'));
    else replace(result, last && d.stage === 'ask' && told(last, d));
    result.style.display = result.children.length ? '' : 'none';
    helps.style.display = open && climbing && d.helps.length ? '' : 'none';
    replace(helps, ...d.helps.map((k) => h('button', { onclick: () => ctx.act('help', k) }, h('i', { html: HELP_ART[k] }), h('span', {}, HELP_NAMES[k]))));
    stop.style.display = open && climbing && d.climbed ? '' : 'none';
    stop.textContent = `Stop, and keep ${d.prize}`;
    fit();
  };
};

export const disappointScreens: Record<string, Screen> = {
  'disappoint:intro': introScreen,
  'disappoint:quiz': quiz,
  'disappoint:final': recordScreen('Norbert expected nothing, and got it'),
};
