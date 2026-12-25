import type { OfferPhone } from '../../games/offer/view.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { boxArt } from '../lib/offer.ts';
import { introScreen, recordScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './offer.css';

const show: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const title = h('h2.offer-title');
  const body = h('div.offer-body');
  root.append(title, body);
  const fit = fitScreen(root, '.offer-title, .offer-body, .offer-body button, .offer-ask');
  let shown = '';
  return (state) => {
    const d = state.view.data as OfferPhone;
    const { me } = d;
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer && !me.done ? '' : 'hidden';
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    const mine = me.box === undefined ? '' : `box ${me.box + 1}`;
    const choosing = (d.stage === 'choose' || d.stage === 'open') && !me.done;
    if (choosing) {
      const left = d.picks - d.picked.length;
      title.textContent = d.stage === 'choose' ? 'Choose the box that you keep' : `Open ${left} ${left === 1 ? 'box' : 'boxes'}${me.deal === undefined ? `. You keep ${mine}` : ''}`;
      replace(body, h('div.offer-grid', {}, ...d.boxes.map((b, i) => {
        const owner = state.players.find((p) => p.id === b.owner);
        return h('button', { class: `offer-pick ${d.picked.includes(i) ? 'offer-chosen' : ''}`, disabled: b.value !== undefined || !!owner || d.picked.includes(i), 'aria-label': `Box ${i + 1}`, onclick: () => ctx.act('box', i) },
          b.value !== undefined ? h('b', {}, String(b.value)) : h('i', { html: boxArt(i) }), b.value === undefined && owner && avatar(owner));
      })));
    } else if (d.stage === 'offer' && d.answer === undefined && me.deal === undefined) {
      title.textContent = `Norbert wants ${mine}`;
      replace(body, h('div.offer-ask', {}, h('p', {}, 'He pays'), h('div.offer-sum.display', {}, String(d.offer)),
        d.average !== undefined && h('p', {}, `The closed boxes are worth ${d.average} on average.`)),
      h('div.offer-buttons', {}, h('button.offer-yes', { onclick: () => ctx.act('answer', true) }, 'Take the money'), h('button', { onclick: () => ctx.act('answer', false) }, 'Keep the box')));
    } else {
      const text = d.stage === 'end' ? `This show gave you ${me.won ?? 0}`
        : me.deal !== undefined ? `You sold ${mine} for ${me.deal}` : d.stage === 'offer' ? (d.answer ? 'You take the money' : 'You keep the box') : `You keep ${mine}`;
      title.textContent = text;
      const own = me.box === undefined ? undefined : d.boxes[me.box];
      replace(body, h('div.offer-ask', {}, me.box !== undefined && h('i.offer-own', { html: boxArt(me.box, own!.value !== undefined) }),
        own?.value !== undefined ? h('p', {}, `${own.thing}, worth ${own.value}`) : h('p', {}, state.players.length > 1 && ['offer', 'choose', 'open'].includes(d.stage) ? 'Wait for the others.' : 'Look at the TV.')));
    }
    fit();
  };
};

export const offerScreens: Record<string, Screen> = {
  'offer:intro': introScreen,
  'offer:show': show,
  'offer:final': recordScreen('Your box was empty'),
};
