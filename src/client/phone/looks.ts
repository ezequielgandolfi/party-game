import { avatar, setMood } from '../lib/avatar.ts';
import { LOOK_COUNT } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';

/** All avatars as buttons. `update` marks the chosen one and those that other players have. */
export function lookPicker(choose: (look: number) => void) {
  const buttons = Array.from({ length: LOOK_COUNT }, (_, look) =>
    h('button.look', { type: 'button', 'aria-label': `Avatar ${look + 1}`, onclick: () => choose(look) }, avatar({ look })) as HTMLButtonElement);
  let chosen = -1;
  return {
    el: h('div.looks', {}, ...buttons),
    update(mine: number, taken: number[] = []) {
      buttons.forEach((b, look) => {
        b.disabled = taken.includes(look);
        b.classList.toggle('mine', look === mine);
        b.setAttribute('aria-pressed', String(look === mine));
        setMood(b.firstChild as HTMLElement, look === mine ? 'happy' : 'idle');
      });
      if (mine === chosen) return;
      chosen = mine;
      const strip = buttons[mine].parentElement!;
      strip.scrollLeft = buttons[mine].offsetLeft - (strip.clientWidth - buttons[mine].offsetWidth) / 2;
    },
  };
}
