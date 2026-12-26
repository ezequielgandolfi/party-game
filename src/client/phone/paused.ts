import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { freeze, real } from '../lib/freeze.ts';
import type { PhoneContext } from './main.ts';

export const PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2h4v16H4zM12 2h4v16h-4z" fill="currentColor"/></svg>';

/** Asks once more, because it's next to buttons that people tap all the time. */
export function endButton(tag: string, ctx: PhoneContext) {
  let armed = false;
  const button = h(tag, {
    onclick: () => {
      if (armed) ctx.act('room:end');
      armed = true;
      button.textContent = 'Sure?';
      real.setTimeout(() => { armed = false; button.textContent = 'End game'; }, 2500);
    },
  }, 'End game');
  return button;
}

/** Covers the game while it's paused. Only the lead player can go on or end it. */
export function pauseCover(ctx: PhoneContext) {
  const status = h('p.lead');
  const controls = h('div', {}, h('button.big', { onclick: () => ctx.act('room:resume') }, 'Resume'), endButton('button.quiet', ctx));
  const root = h('div.pause-cover', { hidden: true }, h('div', {}, h('h1.display', {}, 'Paused'), status, controls));
  return {
    root,
    update(state?: PhoneState) {
      const on = Boolean(state?.paused);
      if (on && root.hidden) (document.activeElement as HTMLElement | null)?.blur();
      freeze(on);
      root.hidden = !on;
      if (!on) return;
      const vip = state!.players.find((p) => p.vip)?.name ?? 'Somebody';
      controls.hidden = !state!.me.vip;
      status.textContent = state!.me.vip ? 'Everybody waits for you.' : `${vip} can resume the game.`;
    },
  };
}
