import { DAYS, EFFECTS, INGREDIENTS, TRIES, type Brew, type Effect, type Ingredient } from '../../games/potions/brew.ts';
import type { PotionsPhone } from '../../games/potions/view.ts';
import { h, replace } from '../lib/dom.ts';
import { effectArt, ingredientArt } from '../lib/potions.ts';
import { introScreen, recordScreen } from './common.ts';
import type { Screen } from './main.ts';
import './potions.css';

const delivery: Screen = (root, first, ctx) => {
  const d = first.view.data as PotionsPhone;
  root.append(h('p.lead', {}, d.day ? `Day ${d.day + 1} of ${DAYS}. There are five more ingredients on the TV, with new effects.` : 'Look at the TV. Each of the five ingredients has one of the five effects.'),
    h('button.big', { onclick: () => ctx.act('open') }, 'Open the shop'));
};

const small = (html: string, label: string) => h('i.potions-icon', { html, role: 'img', 'aria-label': label });
const mixed = (list: Ingredient[]) => list.map((i) => small(ingredientArt(i), INGREDIENTS[i]));
const effects = (list: Effect[]) => list.map((e) => small(effectArt(e), EFFECTS[e].name));

const past = (b: Brew) => h('div.potions-past', { class: `potions-past ${b.right === b.wants.length ? 'potions-good' : ''}` },
  h('div', {}, ...mixed(b.mix)), h('p', {}, h('b', {}, `${b.right} of `), ...effects(b.wants)), b.side && h('p.potions-side', {}, 'also ', ...effects([b.side])));

const shop: Screen = (root, first, ctx) => {
  let now = first.view.data as PotionsPhone;
  let mix: Ingredient[] = [];
  const known = now.days.flatMap((x) => x.ingredients);

  const wants = h('div.potions-wants');
  const buttons = known.map((id) => {
    const note = h('i.potions-known');
    return { id, note, el: h('button.potions-pick', { 'aria-label': INGREDIENTS[id], onclick: () => {
      if (mix.includes(id)) mix = mix.filter((i) => i !== id);
      else if (mix.length < now.wants.length) mix = [...mix, id];
      else mix = [...mix.slice(1), id];
      draw();
    } }, h('i', { html: ingredientArt(id) }), note) as HTMLButtonElement };
  });
  const go = h('button.big.potions-go', { onclick: () => ctx.act('mix', mix) }) as HTMLButtonElement;
  const last = h('div.potions-last');
  const bench = h('div', {}, wants, h('div.potions-shelf', {}, ...buttons.map((b) => b.el)), go, last);

  const marks: { ingredient: Ingredient; effect: Effect; el: HTMLElement }[] = [];
  const tables = now.days.map((day) => h('div.potions-table', {}, h('div.potions-line', {}, h('span'), ...effects(day.effects)), ...day.ingredients.map((ingredient) =>
    h('div.potions-line', {}, ...mixed([ingredient]), ...day.effects.map((effect) => {
      const el = h('button.potions-mark', { 'aria-label': `${INGREDIENTS[ingredient]}: ${EFFECTS[effect].name}`, onclick: () => ctx.act('note', { ingredient, effect }) });
      marks.push({ ingredient, effect, el });
      return el;
    }))))).reverse();
  const story = h('div');
  const notebook = h('div', {}, h('p.potions-hint', {}, 'Tap once for no, twice for yes.'), ...tables, h('h2', {}, 'All your mixes'), story);

  const tabs = [['Mix', bench], ['Notebook', notebook]].map(([name, page]) => ({ page: page as HTMLElement, el: h('button', { onclick: () => show(page as HTMLElement) }, name as string) }));
  function show(page: HTMLElement) {
    for (const t of tabs) {
      t.page.hidden = t.page !== page;
      t.el.classList.toggle('potions-on', t.page === page);
    }
    scrollTo(0, 0);
  }
  root.append(h('div.potions-tabs', {}, ...tabs.map((t) => t.el)), bench, notebook);
  show(bench);

  function draw() {
    const open = now.stage === 'order';
    const size = now.wants.length;
    replace(wants, ...now.wants.map((e) => h('div', {}, ...effects([e]), EFFECTS[e].name)));
    for (const { id, el, note } of buttons) {
      el.classList.toggle('potions-in', mix.includes(id));
      el.disabled = !open;
      const sure = (Object.entries(now.notes[id] ?? {}) as [Effect, number][]).find(([, mark]) => mark === 2);
      note.innerHTML = sure ? effectArt(sure[0]) : '';
    }
    go.disabled = !open || mix.length !== size;
    go.textContent = mix.length === size ? `Mix it for ${now.price} coins` : `Choose ${size - mix.length} more`;
    const b = now.log[now.log.length - 1];
    if (now.stage === 'result') go.textContent = now.outcome === 'served' ? `Correct! +${now.price}` : now.outcome === 'left' ? 'The customer left' : `Wrong. ${TRIES - now.tries} more to go`;
    replace(last, b && h('p', {}, 'Your last mix'), b && past(b));
    for (const { ingredient, effect, el } of marks) {
      const mark = now.notes[ingredient]?.[effect];
      el.className = `potions-mark ${mark === 2 ? 'potions-yes' : mark ? 'potions-no' : ''}`;
      el.textContent = mark === 2 ? '✓' : mark ? '×' : '';
    }
    replace(story, ...[...now.log].reverse().map(past));
  }

  let served = '';
  return (state) => {
    now = state.view.data as PotionsPhone;
    // Another customer needs another mix.
    if (served && served !== String(now.number)) mix = [];
    served = String(now.number);
    draw();
  };
};

export const potionsScreens: Record<string, Screen> = {
  'potions:intro': introScreen,
  'potions:delivery': delivery,
  'potions:shop': shop,
  'potions:final': recordScreen('The shop is closed'),
};
