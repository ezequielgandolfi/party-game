import { h } from '../lib/dom.ts';
import type { Screen } from './main.ts';

/** Before the first round. The lead player starts the game, reads the rules on the TV, or goes back to the lobby. */
export const opening: Screen = (root, first, ctx) => {
  const game = first.games.find((g) => g.id === first.game);
  const status = h('p.lead');
  const ready = h('button.big', { onclick: () => ctx.act('room:ready') });
  const up = h('button.remote-key', { 'aria-label': 'Scroll the rules up', onclick: () => ctx.act('room:scroll', -1) }, '\u25b2');
  const down = h('button.remote-key', { 'aria-label': 'Scroll the rules down', onclick: () => ctx.act('room:scroll', 1) }, '\u25bc');
  const keys = h('div.remote-keys', {}, up, down);
  let open = false;
  const rules = h('button.remote-rules', { onclick: () => ctx.act('room:rules', !open) });
  const back = h('button.quiet', { onclick: () => ctx.act('room:end') }, 'Back to the lobby');
  const controls = h('div.opening', {}, ready, keys, rules, back);
  root.append(h('h1.display.opening-name', {}, game?.name ?? 'The next game'), status, controls);
  return (state) => {
    const talking = state.opening === 'explaining';
    const vip = state.players.find((p) => p.vip)?.name ?? 'Somebody';
    open = state.rules;
    controls.hidden = !state.me.vip;
    controls.classList.toggle('reading', open);
    status.textContent = talking ? 'Look at the TV. Norbert is explaining.' : state.me.vip ? 'Is everybody ready?' : `${vip} starts the game when everybody is ready.`;
    ready.textContent = talking ? 'Skip and start' : 'We are ready!';
    keys.hidden = !open;
    rules.textContent = open ? 'Close the rules' : 'Show the rules on the TV';
  };
};
