import { damageOf, FLOORS, REST } from '../../games/stairs/climb.ts';
import { ITEMS, nameOfCard } from '../../games/stairs/cards.ts';
import { FOES } from '../../games/stairs/foes.ts';
import type { StairsView } from '../../games/stairs/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { cardArt, foeArt, HEART, intentOf, itemArt, SHIELD, statusChips } from '../lib/stairs.ts';
import { stairsCard } from '../lib/stairs-card.ts';
import { introScene, recordScene } from './common.ts';
import type { Scene } from './scenes.ts';
import './stairs.css';

const viewOf = (state: TvState) => state.view.data as StairsView;

/** The whole staircase, with the floors that are done. */
const progress = (d: StairsView) => h('div.stairs-progress', {}, h('div.round-tag', {}, `Floor ${d.floor} of ${FLOORS.length}`),
  h('div.stairs-steps', {}, ...FLOORS.map((kind, i) =>
    h('i', { 'data-kind': kind, class: i + 1 < d.floor ? 'stairs-done' : i + 1 === d.floor ? 'stairs-here' : '', style: `height:${26 + i * 7}px` }))));
const pocket = ({ items }: StairsView) => h('div.stairs-items', {}, ...items.map((id) => h('span', {}, h('i', { html: itemArt(id) }), ITEMS[id].name)));

/** Health, cover and everything else that somebody has. */
function meter() {
  const fill = h('i');
  const text = h('b.display');
  const cover = h('div.stairs-cover');
  const chips = h('div.stairs-chips');
  return {
    el: h('div.stairs-meter', {}, h('div.stairs-bar', {}, h('span', { html: HEART }), h('div', {}, fill), text, cover), chips),
    set(body: StairsView['me']) {
      const left = Math.max(0, body.health);
      fill.style.transform = `scaleX(${left / body.most})`;
      text.textContent = String(left);
      replace(cover, body.cover > 0 && h('span', { html: SHIELD }), body.cover > 0 && h('b.display', {}, String(body.cover)));
      replace(chips, ...statusChips(body));
    },
  };
}

const fight: Scene = (root, first) => {
  const d = viewOf(first);
  const player = first.players[0];
  const face = avatar(player);
  const mine = meter();
  const theirs = meter();
  const name = h('div.stairs-name.display');
  const text = h('p.stairs-text');
  const portrait = h('div.stairs-foe');
  const intent = h('div.stairs-intent');
  const hero = h('div.stairs-hero', {}, face);
  const energy = h('div.stairs-energy');
  const deed = h('div.stairs-deed');
  const banner = h('div.stairs-banner.display');
  root.append(progress(d), h('div.stairs-me', {}, hero, h('p.stairs-nick', {}, player.nick), mine.el, energy),
    h('div.stairs-them', {}, name, text, h('div.stairs-ring', {}, portrait, intent), theirs.el), deed, pocket(d), banner);
  let id = '';
  let told = 0;
  return (state) => {
    const now = viewOf(state);
    mine.set(now.me);
    setMood(face, now.stage === 'over' ? (now.top ? 'happy' : 'sad') : now.me.health < 15 ? 'panic' : now.stage === 'won' ? 'happy' : 'idle');
    banner.textContent = now.stage === 'over' ? (now.top ? 'You made it!' : 'Down you go') : '';
    const f = now.fight;
    if (f) {
      if (f.id !== id) {
        id = f.id;
        name.textContent = FOES[id].name;
        text.textContent = FOES[id].text;
        portrait.innerHTML = foeArt(id);
      }
      theirs.set(f.foe);
      intent.style.display = now.stage === 'play' ? '' : 'none';
      replace(intent, h('small', {}, 'Next'), h('b', {}, f.move.name), h('span', {}, intentOf(f.move, (n) => damageOf(n, f.foe, now.me))));
      replace(energy, h('b.display', {}, String(f.energy)), `energy, ${f.hand.length} ${f.hand.length === 1 ? 'card' : 'cards'} in hand, ${f.pile} to draw`);
      energy.style.visibility = now.stage === 'play' ? '' : 'hidden';
      portrait.classList.toggle('stairs-gone', now.stage === 'won');
    }
    if (!now.deed || now.deed.n === told) return;
    told = now.deed.n;
    const { who, card, move, damage, stopped, shame } = now.deed;
    replace(deed, h('i', { html: card ? cardArt(card) : foeArt(id) }), h('p', {}, h('b', {}, card ? nameOfCard(card) : move),
      damage > 0 && h('span', {}, `${damage} damage`), stopped > 0 && h('span', {}, `${stopped} stopped`), who === 'foe' && shame > 0 && h('span', {}, `${shame} lost to shame`)));
    deed.dataset.who = who;
    replay(deed, 'stairs-fresh');
    if (damage) replay(who === 'me' ? portrait : hero, 'stairs-hit');
    else if (who === 'foe') replay(portrait, 'stairs-hop');
  };
};

const offer: Scene = (root, first) => {
  const d = viewOf(first);
  const isItem = d.stage === 'item';
  root.append(progress(d), h('div.stairs-title-big.display', {}, isItem ? 'It dropped something' : 'Take a card'),
    h('p.stairs-under', {}, isItem ? 'Choose one. It helps in every fight.' : `It goes in your deck of ${d.deck.length}. A small deck is also a good deck.`),
    h('div.stairs-offer', {}, ...d.offer!.map((id) => (isItem ? h('div.stairs-item', {}, h('i', { html: itemArt(id) }), h('b', {}, ITEMS[id].name), h('span', {}, ITEMS[id].text)) : stairsCard(id)))),
    pocket(d));
};

const WINDOW = `<svg viewBox="0 0 400 420" aria-hidden="true"><g stroke="#1d1a2f" stroke-width="7" stroke-linejoin="round"><path d="M50 330V150Q50 20 200 20t150 130v180z" fill="#2b3f78"/><circle cx="265" cy="110" r="32" fill="#fff6e0"/><path d="M50 330v-60l50-24 40 30 60-50 50 40 50-24 50 34v54z" fill="#1b2a52"/><path d="M200 20v310M50 180h300" fill="none"/><path d="M20 330h360v26H20z" fill="#a86a3a"/><path d="M60 406v-30h90v30M52 376h106" fill="none"/></g></svg>`;
const landing: Scene = (root, first) => {
  const d = viewOf(first);
  const mine = meter();
  mine.set(d.me);
  root.append(progress(d), h('div.stairs-window', { html: WINDOW }), h('div.stairs-calm', {}, h('div.display', {}, 'A quiet landing'), h('p', {}, 'Nobody is here. Do one thing before you go on.'), mine.el,
    h('ul', {}, h('li', {}, h('b', {}, 'Rest'), ` and heal ${REST}`), h('li', {}, h('b', {}, 'Practise'), ' to make a card better'), h('li', {}, h('b', {}, 'Tidy up'), ' and throw a card away'))), pocket(d));
};

export const stairsScenes: Record<string, Scene> = {
  'stairs:intro': introScene('The Long Stairs', [
    ['Fight', 'You have 3 energy each turn. Hit it, hide, or make it ashamed.'],
    ['Look', 'Every enemy tells you what it will do next. How polite.'],
    ['Collect', 'Take a new card after each floor. There are twelve floors.'],
  ]),
  'stairs:fight': fight,
  'stairs:offer': offer,
  'stairs:landing': landing,
  'stairs:final': recordScene('Those were the stairs'),
};
