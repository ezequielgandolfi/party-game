import { CUSTOMERS, DAYS, EFFECTS, INGREDIENTS, TRIES, type Brew, type Effect } from '../../games/potions/brew.ts';
import type { PotionsTv } from '../../games/potions/view.ts';
import { h, replace } from '../lib/dom.ts';
import { customer, effectArt, FLASK, ingredientArt } from '../lib/potions.ts';
import { thingArt } from '../lib/vending.ts';
import { introScene, recordScene } from './common.ts';
import type { Scene } from './scenes.ts';
import './potions.css';

const ROWS = 6;
const SHOP = `<svg viewBox="0 0 960 1080" aria-hidden="true"><path d="M0 0h960v1080H0z" fill="#2c4a44"/><path d="M0 250h200v18H0zM0 420h200v18H0zM760 250h200v18H760zM760 420h200v18H760z" fill="#7a4a2a"/>
  <g stroke="#1d1a2f" stroke-width="5"><path d="M30 200h40v50H30z" fill="#e2553d"/><path d="M90 180h30v70H90z" fill="#5fb053"/><path d="M140 210h44v40h-44z" fill="#8a5ad0"/><path d="M24 360h34v60H24z" fill="#ffc63a"/><path d="M80 380h60v40H80z" fill="#4f9be8"/><path d="M790 190h36v60h-36z" fill="#4f9be8"/><path d="M850 206h70v44h-70z" fill="#ffc63a"/><path d="M784 372h50v48h-50z" fill="#ff9cc4"/><path d="M860 350h32v70h-32z" fill="#e2553d"/></g>
  <path d="M0 760h960v320H0z" fill="#5a3a24"/><path d="M0 740h960v44H0z" fill="#8a5a34"/></svg>`;

const icons = (list: string[]) => h('div.potions-icons', {}, ...list.map((html) => h('i', { html })));
const effectCard = (e: Effect) => h('div.potions-want', {}, h('i', { html: effectArt(e) }), h('b', {}, EFFECTS[e].name));

const row = (b: Brew) => h('div.potions-row', { class: `potions-row ${b.right === b.wants.length ? 'potions-good' : ''}` },
  icons(b.mix.map(ingredientArt)), icons(b.wants.map(effectArt)), h('b.display', {}, `${b.right} of ${b.wants.length}`), h('div.potions-also', {}, b.side ? h('i', { html: effectArt(b.side) }) : ''));

const delivery: Scene = (root, first) => {
  const d = first.view.data as PotionsTv;
  const now = d.days[d.day];
  root.append(
    h('h2.scene-title.display', {}, `Day ${d.day + 1} of ${DAYS}`),
    h('div.potions-news', {},
      h('p', {}, d.day ? 'Five more ingredients' : 'Five ingredients'), h('div.potions-line', {}, ...now.ingredients.map((id) => h('div.potions-item', {}, h('i', { html: ingredientArt(id) }), h('b', {}, INGREDIENTS[id])))),
      h('p', {}, 'Each does one of these. Which one? Nobody knows.'), h('div.potions-line', {}, ...now.effects.map((e) => h('div.potions-item.potions-effect', {}, h('i', { html: effectArt(e) }), h('b', {}, EFFECTS[e].name))))));
};

const shop: Scene = (root, first) => {
  const d = first.view.data as PotionsTv;
  const says = h('div.potions-says');
  const stand = h('div.potions-stand');
  const wants = h('div.potions-wants');
  const tries = h('div.potions-tries');
  const verdict = h('div.potions-verdict.display');
  const log = h('div.potions-log');
  const status = h('div.potions-status');
  root.append(h('div.potions-shop', { html: SHOP }), stand, h('div.potions-pot', { html: thingArt('cauldron') }), says, verdict,
    h('div.potions-panel', {}, status, h('h2', {}, 'This customer needs'), wants, tries,
      h('div.potions-row.potions-names', {}, h('span', {}, 'You mixed'), h('span', {}, 'They wanted'), h('span', {}, 'Right'), h('span', {}, 'It also did')), log));
  let shown = '';
  return (state) => {
    const now = state.view.data as PotionsTv;
    const last = now.log[now.log.length - 1];
    const result = now.stage === 'result';
    const key = `${now.stage} ${now.number} ${now.log.length}`;
    if (key === shown) return;
    const isNew = !shown || (now.stage === 'order' && !now.tries);
    shown = key;
    const did = now.outcome === 'served' ? now.wants : result && last.side ? [last.side] : [];
    replace(stand, customer(now.look, did));
    stand.className = `potions-stand ${isNew && !result ? 'potions-enter' : ''} ${now.outcome === 'left' ? 'potions-leave' : ''}`;
    says.textContent = !result ? now.says : now.outcome === 'served' ? 'Perfect. That is exactly what I needed.' : `The customer ${EFFECTS[last.side!].side}. ${now.outcome === 'left' ? 'That was the last try.' : ''}`;
    verdict.textContent = result ? (now.outcome === 'served' ? `+${now.price}` : `${last.right} of ${now.wants.length} right`) : '';
    replace(wants, ...now.wants.map(effectCard));
    wants.dataset.count = String(now.wants.length);
    replace(tries, ...Array.from({ length: TRIES }, (_, i) => h('i', { class: i < TRIES - now.tries ? '' : 'potions-gone', html: FLASK })), h('span', {}, now.outcome === 'left' ? 'No tries left' : `They pay ${now.price} coins`));
    replace(status, h('div.round-tag', {}, `Day ${d.day + 1} of ${DAYS}`), h('div', {}, `Customer ${now.number} of ${CUSTOMERS}`), h('div', {}, 'Coins ', h('b', {}, String(now.score))));
    replace(log, ...now.log.slice(-ROWS).reverse().map(row));
  };
};

export const potionsScenes: Record<string, Scene> = {
  'potions:intro': introScene('Potion Shop', [
    ['Listen', 'A customer needs some effects. Mix one ingredient for each.'],
    ['Try', 'What does each ingredient do? It changes in every game.'],
    ['Think', 'A wrong mix tells you how many were right, and shows one that was not.'],
  ]),
  'potions:delivery': delivery,
  'potions:shop': shop,
  'potions:final': recordScene('The cauldron is cold'),
};
