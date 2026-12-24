import { totalOf } from '../../games/house/cards.ts';
import { CATCH_BONUS, CHEATS, CLAIMS, STAKES, TOLD, type Claim, type HousePhone } from '../../games/house/view.ts';
import { h, replace } from '../lib/dom.ts';
import { chipArt, fanArt, STAKE_COLORS } from '../lib/house.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './house.css';

const RISK: Record<number, string> = { 10: 'Careful', 20: 'Normal', 50: 'Silly' };

const table: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const title = h('h2');
  const chips = h('b');
  const fan = h('div.house-fan');
  const does = h('div.house-do');
  const body = h('div.house-body', {}, h('div.house-head', {}, title, h('div.house-purse', {}, h('i', { html: chipArt('#ffc63a') }), chips)), fan, does);
  root.append(body);
  const fit = fitScreen(root, '.house-body, .house-do, .house-do button');
  let shown = '';
  return (state) => {
    const d = state.view.data as HousePhone;
    const { me } = d;
    const total = totalOf(me.cards);
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer && !d.done ? '' : 'hidden';
    chips.textContent = String(me.chips);
    const key = [d.hand, d.stage, me.cards.join(), d.done, d.claim, me.stake].join('|');
    if (key === shown) return;
    shown = key;
    body.classList.toggle('house-asks', d.stage === 'call' && !d.claim);
    fan.innerHTML = me.cards.length ? fanArt(me.cards) : '';
    const lead = (text: string) => h('p', {}, text);
    if (d.stage === 'stake') {
      title.textContent = d.done ? `${me.stake} chips on the table` : 'How many chips?';
      if (d.done) replace(does, lead('Wait for the others.'));
      else replace(does, ...STAKES.map((n) => h('button.house-bet', { disabled: n > me.chips, onclick: () => ctx.act('stake', n) }, h('i', { html: chipArt(STAKE_COLORS[n]) }), h('b', {}, String(n)), h('span', {}, RISK[n]))));
    } else if (d.stage === 'play') {
      title.textContent = total > 21 ? `${total}. Too much!` : total === 21 ? '21!' : `You have ${total}`;
      if (d.done) replace(does, lead('Watch the TV. Norbert is next.'));
      else replace(does, h('button.house-more', { onclick: () => ctx.act('hit') }, 'Another card'), h('button', { onclick: () => ctx.act('stand') }, 'Enough'));
    } else if (d.stage === 'turn') {
      title.textContent = `You have ${total}`;
      replace(does, lead('Watch his hand on the TV, and every card he takes.'));
    } else if (d.stage === 'call') {
      title.textContent = d.claim ? 'You said' : 'Did he cheat?';
      if (d.claim) replace(does, h('p.house-said', {}, CLAIMS[d.claim]));
      else replace(does, h('div.house-claims', {}, ...([...CHEATS, 'nothing'] as Claim[]).map((c) => h('button', { class: c === 'nothing' ? 'house-honest' : '', onclick: () => ctx.act('claim', c) }, CLAIMS[c]))));
    } else {
      const gained = me.gained ?? 0;
      title.textContent = gained < 0 ? `${-gained} chips lost` : gained ? `${gained} chips won` : 'Nothing won, nothing lost';
      replace(does, lead(`${TOLD[d.truth!]}.`), lead(me.outcome === 'caught' ? `You saw it: your stake and ${CATCH_BONUS} more.` : d.truth !== 'nothing' && d.claim ? 'You did not see that.' : ''));
    }
    fit();
  };
};

export const houseScreens: Record<string, Screen> = {
  'house:intro': introScreen,
  'house:table': table,
  'house:final': recordScreen('Your pockets are empty'),
};
