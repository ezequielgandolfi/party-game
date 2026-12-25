import type { TvState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { RULES } from './rules.ts';
import { stream } from './scenes.ts';
import './rules.css';

const STEP = 260;

const section = (title: string, lines: string[] = []) =>
  lines.length > 0 && h('section', {}, h('h3.display', {}, title), h('ul', {}, ...lines.map((line) => h('li', {}, line))));

/** The rules of a game, on top of the lobby or its introduction. The lead player's phone scrolls and closes it. */
export function rulesWindow() {
  const name = h('h2.display');
  const origin = h('p.rules-origin');
  const text = h('div.rules-text');
  const view = h('div.rules-view', {}, text);
  const thumb = h('div.rules-thumb');
  const help = h('p.rules-help');
  const sheet = h('div.rules-sheet', {}, name, origin, view, h('div.rules-bar', {}, thumb), help);
  const el = h('div.rulebook', {}, sheet);
  let shown = '';
  let at = 0;

  const scroll = (to: number) => {
    const total = text.offsetHeight;
    const room = view.offsetHeight;
    const end = Math.max(0, total - room);
    at = Math.min(end, Math.max(0, to));
    text.style.transform = `translateY(${-at}px)`;
    sheet.classList.toggle('long', end > 0);
    sheet.classList.toggle('more', at < end);
    thumb.style.height = `${(100 * Math.min(room, total)) / total}%`;
    thumb.style.top = `${(100 * at) / total}%`;
  };
  stream.listener = (by: number) => scroll(at + by * STEP);

  return {
    el,
    update(state: TvState) {
      el.classList.toggle('open', state.rules);
      if (!state.rules) {
        shown = '';
        return;
      }
      const vip = state.players.find((p) => p.vip);
      replace(help, h('b', {}, vip?.name ?? 'Somebody'), ' scrolls and closes this with the phone');
      const id = state.game === 'lobby' ? state.pick : state.game;
      if (shown === id) return;
      shown = id;
      const { goal, play, win, know } = RULES[id];
      sheet.dataset.id = id;
      const game = state.games.find((g) => g.id === id)!;
      replace(name, game.name);
      replace(origin, `Inspired by ${game.inspiredBy}`);
      replace(text, h('p.rules-goal', {}, goal), section('How to play', play), section('Points and winning', win), section('Good to know', know));
      scroll(0);
    },
  };
}
