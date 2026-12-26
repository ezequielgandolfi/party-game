import type { TvState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { freeze } from '../lib/freeze.ts';
import { NORBERT } from './art.ts';
import { hold } from './audio.ts';

export function pauseCover() {
  const status = h('p');
  const root = h('div.pause-cover', { hidden: true }, h('div.norbert-asleep', { html: NORBERT }), h('h1.display', {}, 'Paused'), status);
  return {
    root,
    render(state: TvState) {
      root.hidden = !state.paused;
      freeze(state.paused);
      hold(state.paused);
      if (state.paused) replace(status, h('b', {}, state.players.find((p) => p.vip)?.name ?? 'The lead player'), ' can resume the game on the phone');
    },
  };
}
