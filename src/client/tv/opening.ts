import type { TvState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { rulesWindow } from './rules-window.ts';

/** On top of any introduction: who starts the game once Norbert has explained it, and the rules if somebody asks. */
export function opening(root: HTMLElement) {
  const prompt = h('div.opening');
  const rules = rulesWindow();
  root.append(prompt, rules.el);
  return (state: TvState) => {
    const vip = state.players.find((p) => p.vip);
    replace(prompt, 'Everybody ready? ', h('b', {}, vip?.name ?? 'Somebody'), ' starts the game on the phone');
    prompt.classList.toggle('show', state.opening === 'ready' && !state.rules);
    rules.update(state);
  };
}
