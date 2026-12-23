import type { TvState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';

/** Opening the host page with ?dev adds a bar above the game with virtual players and shortcuts to any result. */
export const devMode = new URLSearchParams(location.search).has('dev');

export function devBar(send: (action: string, player?: string) => void) {
  const phone = h('a', { target: '_blank' }, 'Open a phone');
  const buttons = h('span');
  const who = h('select', { 'aria-label': 'Player' }) as HTMLSelectElement;
  const forPlayer = h('span');
  const shouts = h('p');
  const root = h('div.dev-bar', {}, h('b', {}, 'Dev mode'), phone, buttons, who, forPlayer, shouts);
  let shown = '';
  return {
    root,
    render({ dev, room, players }: TvState) {
      if (!dev) return;
      shouts.textContent = dev.shouts.join('  |  ');
      const key = JSON.stringify([room, dev.actions, players.map((p) => p.id)]);
      if (key === shown) return;
      shown = key;
      phone.setAttribute('href', `/${room}`);
      const button = (a: (typeof dev.actions)[number]) =>
        h('button', { onclick: () => send(a.id, a.player ? who.value : undefined) }, a.label);
      const chosen = who.value;
      replace(who, ...players.map((p) => h('option', { value: p.id }, p.name)));
      if (players.some((p) => p.id === chosen)) who.value = chosen;
      const perPlayer = dev.actions.filter((a) => a.player);
      who.hidden = !perPlayer.length;
      replace(buttons, ...dev.actions.filter((a) => !a.player).map(button));
      replace(forPlayer, ...perPlayer.map(button));
    },
  };
}
