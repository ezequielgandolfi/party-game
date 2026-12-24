import { ROYALS, suitOf, TORCHES } from '../../games/overthrow/fight.ts';
import type { BlowView, OverthrowTv } from '../../games/overthrow/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { epithetOf, POWERS, royalArt, royalName, suitArt, SUIT_NAMES, TORCH } from '../lib/overthrow.ts';
import { cardArt } from '../lib/solitaire.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './overthrow.css';

function effectsOf({ damage, suits, sum, drawn, healed, fell }: BlowView) {
  const texts = [`${damage} damage`];
  if (suits.includes(0) && !fell) texts.push(`attack −${sum}`);
  if (healed) texts.push(`${healed} ${healed === 1 ? 'card' : 'cards'} back`);
  if (drawn) texts.push(`${drawn} new ${drawn === 1 ? 'card' : 'cards'}`);
  return texts;
}

const fight: Scene = (root, first) => {
  const d = first.view.data as OverthrowTv;
  const clock = timerBadge(root);
  const badge = root.querySelector<HTMLElement>('.timer')!;
  const tag = h('div.round-tag');
  const torches = Array.from({ length: TORCHES }, () => h('i', { html: TORCH }));
  const deck = h('b.display');
  const discard = h('b.display');
  const powers = SUIT_NAMES.map((name, suit) => h('p.overthrow-power', {}, h('span', { html: suitArt(suit) }), h('span', {}, `${name}: ${POWERS[suit]}`)));
  const name = h('div.overthrow-name.display');
  const epithet = h('p.overthrow-epithet');
  const portrait = h('div.overthrow-royal');
  const fill = h('i');
  const health = h('b.display');
  const attack = h('div.overthrow-attack');
  const played = h('div.overthrow-played');
  const task = h('p.overthrow-task');
  const banner = h('div.overthrow-banner.display');
  const seats = d.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const cards = h('small');
    const score = h('b.display');
    return { face, cards, score, el: h('div.overthrow-seat', {}, face, h('span', {}, p.nick, cards), score) };
  });
  root.append(
    h('div.overthrow-left', {}, tag, h('div.overthrow-torches', {}, ...torches),
      h('div.overthrow-piles', {}, h('p', {}, deck, 'in the deck'), h('p', {}, discard, 'thrown away')), ...powers),
    h('div.overthrow-throne', {}, name, epithet, portrait, h('div.overthrow-health', {}, h('div', {}, fill), health), attack),
    played, h('div.overthrow-right', {}, ...seats.map((s) => s.el), task), banner);

  let shown: number | undefined;
  let hits = (d.blow?.n ?? 0) - (d.step === 'show' ? 1 : 0);
  let burns = d.burnt?.n ?? 0;
  const seat = (royal: number | undefined) => {
    if (royal === shown) return;
    shown = royal;
    portrait.innerHTML = royal === undefined ? '' : royalArt(royal);
    portrait.className = 'overthrow-royal overthrow-enter';
    name.textContent = royal === undefined ? 'The throne is empty' : royalName(royal);
    epithet.textContent = royal === undefined ? 'Somebody should dust it' : epithetOf(royal);
  };
  return (state) => {
    const now = state.view.data as OverthrowTv;
    const { blow, step } = now;
    badge.style.display = state.view.timer && (step === 'strike' || step === 'pay') ? '' : 'none';
    clock.set(state.view.timer);
    const falling = step === 'show' && blow?.fell && !(now.burnt && now.burnt.n > burns);
    seat(falling ? blow.royal : now.royals[0]);
    tag.textContent = `Royal ${Math.min(ROYALS, ROYALS - now.royals.length + (falling ? 0 : 1))} of ${ROYALS}`;
    torches.forEach((el, i) => el.classList.toggle('overthrow-out', i >= now.torches));
    deck.textContent = String(now.deck);
    discard.textContent = String(now.discard);
    powers.forEach((el, suit) => el.classList.toggle('overthrow-immune', shown !== undefined && suitOf(shown) === suit));
    const left = falling ? 0 : Math.max(0, now.health);
    fill.style.transform = `scaleX(${now.most ? left / now.most : 0})`;
    health.textContent = falling ? (blow.fell === 'joined' ? 'Joins you!' : 'Overthrown!') : shown === undefined ? '' : `${left} left`;
    replace(attack, ...(falling || shown === undefined ? [] : [h('span', {}, 'Hits back with'), h('b.display', {}, String(now.threat)), now.shield > 0 && h('small', {}, `was ${now.attack}`)]));
    now.seats.forEach((s, i) => {
      const { face, cards, score, el } = seats[i];
      cards.textContent = `${s.cards} ${s.cards === 1 ? 'card' : 'cards'}`;
      score.textContent = String(s.score);
      el.classList.toggle('overthrow-turn', s.id === now.active);
      el.classList.toggle('away', !byId(state, s.id).connected);
      setMood(face, now.won ? 'happy' : now.won === false ? 'sad' : s.id === now.active && step === 'pay' ? 'panic' : 'idle');
    });
    const alone = now.seats.length === 1;
    const who = now.active && !alone ? byId(state, now.active).nick : 'You';
    const verb = who === 'You' ? '' : 's';
    task.textContent = step === 'strike' ? `${who} attack${verb}` : step === 'pay' ? `${who} must throw away cards worth ${now.threat}` : '';
    if (step === 'over') replace(played);
    banner.textContent = step === 'over' ? (now.won ? 'The palace is ours!' : 'The crowd went home') : '';
    if (blow && blow.n !== hits) {
      hits = blow.n;
      replace(played, ...blow.cards.map((c) => h('i', { html: cardArt(c) })), h('div.overthrow-effects', {}, ...effectsOf(blow).map((t) => h('span', {}, t))));
      replay(played, 'overthrow-fresh');
      replay(portrait, blow.fell ? 'overthrow-fall' : 'overthrow-hit');
    }
    if (now.burnt && now.burnt.n !== burns) {
      burns = now.burnt.n;
      const { nick } = byId(state, now.burnt.who);
      replace(played, h('div.overthrow-effects', {}, h('span', {}, `${nick} could not pay`), h('span', {}, 'One torch goes out')));
      replay(played, 'overthrow-fresh');
      replay(torches[now.torches], 'overthrow-puff');
    }
  };
};

export const overthrowScenes: Record<string, Scene> = {
  'overthrow:intro': introScene('Overthrow', [
    ['Attack', 'Play one card, or several with the same number. Each suit has its own power.'],
    ['Survive', 'The royal hits back. Pay for it with your cards, or a torch goes out.'],
    ['Aim well', 'Bring one down to exactly zero, and they join the people.'],
  ]),
  'overthrow:fight': fight,
  'overthrow:final': recordScene('The throne is for sale'),
};
