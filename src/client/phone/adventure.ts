import type { AdventurePhone } from '../../games/adventure/view.ts';
import { itemArt } from '../lib/adventure.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './adventure.css';

const story: Screen = (root, first, ctx) => {
  const d = first.view.data as AdventurePhone;
  if (d.stage === 'opening') return introScreen(root, first, ctx);
  document.body.classList.add('full');
  const clock = first.view.timer && timeBar(root);
  const title = h('h2');
  const rest = h('div.adventure-options');
  root.append(h('div.adventure-body', {}, title, rest));
  fitScreen(root, '.adventure-body, .adventure-options');
  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as AdventurePhone;
    const voted = now.vote !== undefined;
    if (now.stage === 'vote') {
      title.textContent = voted ? 'Look at the TV' : 'What do you do?';
      replace(rest, ...now.options.map((o, i) => h(`button${o.needs ? '.adventure-golden' : ''}${now.vote === i ? '.adventure-mine' : ''}`, {
        disabled: voted, onclick: () => ctx.act('vote', i),
      }, o.needs && h('i', { html: itemArt(o.needs) }), h('span', {}, o.label))));
      return;
    }
    rest.className = 'adventure-result';
    title.textContent = !voted ? 'You said nothing' : now.gained ? (now.vote === now.chosen ? 'Good idea' : 'You knew better') : now.vote === now.chosen ? 'That was your idea' : 'Nobody listened to you';
    replace(rest, h('div.adventure-gain.display', {}, now.gained ? `+${now.gained}` : ''), h('p', {}, 'Look at the TV'));
  };
};

export const adventureScreens: Record<string, Screen> = {
  'adventure:intro': introScreen,
  'adventure:story': story,
  'adventure:final': recordScreen('Norbert made half of it up'),
};
