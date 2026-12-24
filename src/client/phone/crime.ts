import { STARS, type Accused, type CardView, type CrimePhone, type PageView, type Role, type SuspectView } from '../../games/crime/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { icon, portrait, SEAL } from '../lib/crime.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import { readyButton, roleScreen, secretCard } from './secret.ts';
import './crime.css';

type Kind = 'weapon' | 'evidence';

const data = (s: PhoneState) => s.view.data as CrimePhone;
const playerOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!;
const nameOf = (s: PhoneState, id: string) => playerOf(s, id)?.name ?? '';
const suspectOf = (d: CrimePhone, id: string) => d.suspects.find((s) => s.id === id)!;

const PAPER_ICON = '<svg viewBox="0 0 100 100"><path d="M20 8h44l18 18v66H20z" fill="#fff6e0" stroke="#1d1a2f" stroke-width="6" stroke-linejoin="round"/>' +
  '<path d="M34 40h34M34 56h34M34 72h20" stroke="#1d1a2f" stroke-width="6" stroke-linecap="round"/><path d="M28 22l8 8 14-16" fill="none" stroke="#c8281c" stroke-width="7" stroke-linecap="round"/></svg>';

function cardColumns(s: SuspectView, act: (c: CardView, kind: Kind) => void) {
  const items: { c: CardView; kind: Kind; el: HTMLButtonElement }[] = [];
  const column = (cards: CardView[], kind: Kind) => h('div.crime-col', {}, ...cards.map((c) => {
    const el = h(`button.crime-item.crime-is-${kind}`, { onclick: () => act(c, kind) }, h('i', { html: icon(c.icon) }), h('span', {}, c.name)) as HTMLButtonElement;
    items.push({ c, kind, el });
    return el;
  }));
  return { items, columns: [column(s.weapons, 'weapon'), column(s.evidence, 'evidence')] };
}

const reportList = (pages: PageView[]) => h('div.crime-sheet', {}, ...pages.map((p) =>
  h('p', {}, h('span', {}, p.title), h('b', {}, p.mark === undefined ? '...' : p.options[p.mark]))));

interface BrowserOptions {
  /** For a tap on a card. Without it, the cards are only there to look at. */
  tap?(c: CardView, kind: Kind, s: SuspectView): void;
  look?(c: CardView): string;
  blocked?(s: SuspectView): boolean;
  turned?(s: SuspectView): void;
}

/** All cards by suspect, and the report. */
function browser(first: PhoneState, { tap, look, blocked, turned }: BrowserOptions) {
  const { suspects } = data(first);
  let { pages } = data(first);
  let open = suspects.find((s) => s.id !== first.me.id)!.id;
  let items: ReturnType<typeof cardColumns>['items'] = [];
  let fit = () => {};
  const who = h('div.crime-who');
  const grid = h('div.crime-grid');
  const faces = suspects.map((s) => ({
    s, el: h('button.crime-tab', { 'aria-label': s.name, onclick: () => turn(s.id) }, s.face ? h('i', { html: portrait(s.face) }) : avatar(playerOf(first, s.id))) as HTMLButtonElement,
  }));
  const report = h('button.crime-tab', { 'aria-label': 'The report', onclick: () => turn('') }, h('i', { html: PAPER_ICON }));
  const draw = () => {
    report.classList.toggle('crime-open', !open);
    for (const { s, el } of faces) el.classList.toggle('crime-open', s.id === open);
    items = [];
    if (!open) {
      replace(who, h('b', {}, 'The report'), h('span', {}, 'What the expert marked'));
      replace(grid, reportList(pages));
      return;
    }
    const s = suspects.find((x) => x.id === open)!;
    const cards = cardColumns(s, (c, kind) => tap?.(c, kind, s));
    items = cards.items;
    replace(who, h('b', {}, s.id === first.me.id ? `${s.name} (you)` : s.name), h('span', {}, s.motive));
    replace(grid, ...cards.columns);
  };
  const refresh = () => {
    for (const { c, el } of items) el.dataset.look = look?.(c) ?? '';
    for (const { s, el } of faces) el.disabled = Boolean(blocked?.(s));
  };
  const turn = (id: string) => {
    open = id;
    draw();
    refresh();
    fit();
    const s = suspects.find((x) => x.id === id);
    if (s) turned?.(s);
  };
  draw();
  refresh();
  return {
    el: h('div.crime-desk', {}, h('div.crime-tabs', { 'data-many': suspects.length > 6 }, report, ...faces.map((f) => f.el)), who, grid),
    refresh,
    turn,
    get open() {
      return open;
    },
    onFit: (again: () => void) => void (fit = again),
    setPages(next: PageView[]) {
      if (JSON.stringify(next) === JSON.stringify(pages)) return;
      pages = next;
      if (!open) draw();
    },
  };
}

/** The secret card is not here: it shrinks only itself, or the neighbours could see who has more to read. */
const FITTED = '.crime-study, .crime-desk, .crime-side, .crime-grid, .crime-col, .crime-item, .crime-sheet, .crime-buttons button';

const study: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const marks = { ...data(first).marks };
  let accusing = false;
  let chosen: Partial<Accused> = {};
  let latest = first;
  let drawn = '';
  let secret = '';
  const tip = h('p.crime-tip');
  const buttons = h('div.crime-buttons');
  const spot = h('div');

  const cards = browser(first, {
    tap(c, kind, s) {
      if (accusing) chosen = { ...(chosen.suspect === s.id ? chosen : {}), suspect: s.id, [kind]: c.id };
      else {
        marks[c.id] = ((marks[c.id] ?? 0) + 1) % 3;
        ctx.act('mark', { card: c.id, mark: marks[c.id] });
      }
      draw();
    },
    look: (c) => (accusing ? (chosen.weapon === c.id || chosen.evidence === c.id ? 'chosen' : '') : ['', 'odd', 'out'][marks[c.id] ?? 0]),
    blocked: (s) => accusing && s.id === first.me.id,
    turned(s) {
      if (accusing && chosen.suspect !== s.id) chosen = { suspect: s.id };
      draw();
    },
  });
  const setMode = (on: boolean) => {
    accusing = on;
    if (on && (!cards.open || cards.open === first.me.id)) cards.turn(data(first).suspects.find((s) => s.id !== first.me.id)!.id);
    chosen = on ? { suspect: cards.open } : {};
    draw();
  };
  const button = (cls: string, text: string, act: () => void, disabled = false) => h(`button.${cls}`, { onclick: act, disabled }, text);

  function draw() {
    const d = data(latest);
    const { warrant } = d;
    if (accusing && (warrant || !d.badge)) accusing = false;
    cards.refresh();
    const key = JSON.stringify([accusing, chosen, warrant, d.accusing, d.badge, d.ready, d.step]);
    if (key === drawn) return;
    drawn = key;
    if (warrant) {
      const s = suspectOf(d, warrant.suspect);
      const own = warrant.by === first.me.id;
      const [weapon, trace] = [s.weapons.find((c) => c.id === warrant.weapon)!, s.evidence.find((c) => c.id === warrant.evidence)!];
      tip.textContent = `${own ? 'You want' : `${nameOf(latest, warrant.by)} wants`} to arrest ${s.name}: ${weapon.name}, ${trace.name}.`;
      replace(buttons, own ? button('crime-red', 'It needs a signature', () => {}, true) : button('crime-red', 'Sign it', () => ctx.act('sign', true)),
        button('crime-plain', 'Tear it up', () => ctx.act('sign', false)));
    } else if (accusing) {
      const ready = Boolean(chosen.suspect && chosen.weapon && chosen.evidence);
      tip.textContent = ready ? 'Are you sure? All three must be right.' : `Tap ${chosen.weapon ? 'the evidence' : chosen.evidence ? 'the weapon' : 'a face, a weapon and evidence'}.`;
      replace(buttons, button('crime-red', `Accuse ${suspectOf(d, chosen.suspect!).name}`, () => {
        ctx.act('accuse', chosen);
        setMode(false);
      }, !ready || !d.accusing), button('crime-plain', 'Back', () => setMode(false)));
    } else {
      const talking = d.step === 'argue' || d.step === 'last';
      tip.textContent = d.step === 'swap' ? 'A new page arrives. Look at the TV.' : 'Tap a card: suspicious, impossible, or neither.';
      replace(buttons, button('crime-red', d.badge ? 'Accuse' : 'Badge used', () => setMode(true), !d.accusing),
        button('crime-plain', talking && d.ready ? 'Waiting' : d.step === 'last' ? 'No accusation' : 'Enough said', () => ctx.act('ready'), !talking || d.ready));
    }
    fit();
  }

  root.append(h('div.crime-study', {}, cards.el, h('div.crime-side', {}, tip, buttons, !data(first).coop && spot)));
  let fit = () => {};
  draw();
  fit = fitScreen(root, FITTED);
  cards.onFit(fit);
  return (state) => {
    latest = state;
    const d = data(state);
    clock.set(state.view.timer);
    cards.setPages(d.pages);
    const now = JSON.stringify(d.secret);
    if (now !== secret) {
      secret = now;
      replace(spot, secretCard(d.secret, { seal: SEAL }));
    }
    draw();
  };
};

const pick: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const d = data(first);
  const { items, columns } = cardColumns(suspectOf(d, first.me.id), (c) => ctx.act('pick', c.id));
  const ready = readyButton(() => ctx.act('ready'), 'That is how', 'Pick one of each');
  root.append(h('div.crime-pick', {}, h('h2', {}, 'If it were you: how?'), h('div.crime-grid', {}, ...columns), h('div.crime-side', {}, secretCard(d.secret, { seal: SEAL }), ready.el)));
  fitScreen(root, '.crime-pick, .crime-grid, .crime-col, .crime-item, .crime-side');
  return (state) => {
    const v = data(state);
    clock.set(state.view.timer);
    for (const { c, kind, el } of items) {
      el.dataset.look = v.picked?.[kind] === c.id ? 'chosen' : '';
      el.disabled = v.ready;
    }
    if (v.picked?.weapon && v.picked.evidence) ready.unlock();
    ready.update(v.ready);
  };
};

const preview: Screen = (root, first) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  root.append(h('div.crime-expert-page', {}, h('h2', {}, 'You are the expert'), h('p.crime-tip', {}, 'Soon you answer these questions, with one tick each and without a word.'),
    h('div.crime-sheet.crime-questions', {}, ...data(first).pages.map((p) => h('p', {}, h('b', {}, p.title), h('span', {}, p.options.join(', ')))))));
  fitScreen(root, '.crime-expert-page, .crime-sheet');
  return (state) => clock.set(state.view.timer);
};

const truth = ({ solution }: CrimePhone) => secretCard({ title: solution!.suspect, text: `${solution!.weapon.name} + ${solution!.evidence.name}` }, { seal: SEAL });

const optionButtons = (page: PageView, ctx: PhoneContext) =>
  page.options.map((text, option) => h('button.crime-option', { onclick: () => ctx.act('stamp', { page: page.id, option }) }, text));

const mark: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const body = h('div.crime-expert-page');
  const pad = h('div.crime-options-pad');
  root.append(body);
  const fit = fitScreen(root, '.crime-expert-page, .crime-option');
  let shown: string | undefined;
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    // Between two pages there is no timer, and a tap would be lost.
    pad.classList.toggle('crime-waits', !state.view.timer);
    if (!d.page && !shown) replace(body, h('p.lead', {}, 'The report is ready. Say nothing.'));
    if (!d.page || d.page === shown) return;
    shown = d.page;
    const at = d.pages.findIndex((p) => p.id === d.page);
    replace(pad, ...optionButtons(d.pages[at], ctx));
    replace(body, h('p.crime-tip', {}, `Page ${at + 1} of ${d.pages.length}. What fits best? Say nothing.`), h('h2', {}, d.pages[at].title), pad, truth(d));
    fit();
  };
};

const expert: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const body = h('div.crime-expert-page');
  root.append(body);
  const fit = fitScreen(root, `${FITTED}, .crime-expert-page, .crime-option`);
  let shown: string | undefined;
  let paint = (_d: CrimePhone) => {};
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    const key = d.next?.page.id ?? '';
    if (key === shown) {
      paint(d);
      return;
    }
    shown = key;
    if (!d.next) {
      const cards = browser(state, {});
      paint = (v) => cards.setPages(v.pages);
      replace(body, h('p.crime-tip', {}, d.step === 'swap' ? 'Your new page goes up. Say nothing.' : 'No more pages. Keep a straight face.'), h('div.crime-study', {}, cards.el, h('div.crime-side', {}, truth(d))));
      cards.onFit(fit);
    } else {
      const { page, can } = d.next;
      const options = optionButtons(page, ctx);
      const drops = can.map((id) => ({ id, el: h('button.crime-option.crime-drop', { onclick: () => ctx.act('drop', id) }, d.pages.find((p) => p.id === id)!.title) }));
      const tip = h('p.crime-tip');
      paint = ({ next }) => {
        options.forEach((el, i) => el.classList.toggle('picked', next!.mark === i));
        for (const { id, el } of drops) el.classList.toggle('picked', next!.drop === id);
        tip.textContent = next!.mark === undefined ? 'Your next page. What fits best?' : !next!.drop ? 'Which old page does it replace?' : 'It goes up after this round. You can still change it.';
      };
      replace(body, tip, h('div.crime-prepare', {}, h('div', {}, h('h2', {}, page.title), h('div.crime-options-pad', {}, ...options)),
        h('div', {}, h('p.crime-tip', {}, 'Throw away:'), h('div.crime-options-pad', {}, ...drops.map((x) => x.el)), truth(d))));
    }
    paint(d);
    fit();
  };
};

const hunt: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const buttons = data(first).hunt!.suspects.map((id) =>
    ({ id, el: h('button.crime-option.crime-target', { onclick: () => ctx.act('hunt', id) }, avatar(playerOf(first, id)), nameOf(first, id)) as HTMLButtonElement }));
  root.append(h('div.crime-expert-page', {}, h('h2', {}, 'Who is the witness?'), h('p.crime-tip', {}, 'Find the person who saw you, and you walk free.'), h('div.crime-options-pad', {}, ...buttons.map((b) => b.el))));
  fitScreen(root, '.crime-expert-page, .crime-option');
  return (state) => {
    clock.set(state.view.timer);
    const { guess } = data(state).hunt!;
    if (!guess) return;
    for (const { id, el } of buttons) {
      el.disabled = true;
      el.classList.toggle('picked', id === guess);
    }
  };
};

const ROLE_NAMES: Record<Role, string> = { expert: 'the expert', murderer: 'the murderer', accomplice: 'the accomplice', witness: 'the witness', detective: 'a detective' };

const end: Screen = (root) => {
  const lead = h('p.lead', {}, 'Look at the TV!');
  const notes = h('div.crime-notes');
  root.append(lead, notes);
  return (state) => {
    const { result, stars, coop } = data(state);
    if (!result) return;
    lead.textContent = result.solved ? 'The case is solved.' : 'The murderer got away.';
    const lines = coop ? [`${stars![stars!.length - 1]} of ${STARS} stars for this case.`] : [`You were ${ROLE_NAMES[result.role]}.`, ...(result.notes.length ? result.notes : ['No points this time.'])];
    replace(notes, ...lines.map((text) => h('p', {}, text)));
  };
};

const lineup: Screen = (root, first) => {
  const { suspects, expert: id } = data(first);
  const own = suspects.find((s) => s.id === first.me.id);
  const text = id === first.me.id ? 'You are the expert. You will know everything, and you may not say a word.'
    : own ? 'You are a suspect. They say this about you:' : 'You are a detective. Look at the suspects on the TV.';
  root.append(h('p.lead', {}, text), own ? h('div.answer.crime-motive', {}, own.motive) : '');
};

const NOTHING = 'Nothing for this case. Crime does not pay, and neither did this.';

const final: Screen = (root, first, ctx) => {
  const { coop, stars } = data(first);
  if (!coop) return finalScreen(NOTHING)(root, first, ctx);
  root.append(h('div.score', {}, h('p', {}, 'Your team has'), h('div.display', {}, String(stars!.reduce((a, b) => a + b, 0))), h('p', {}, `of ${stars!.length * STARS} stars`)));
  if (first.me.vip) root.append(toLobby(ctx));
};

export const crimeScreens: Record<string, Screen> = {
  'crime:intro': introScreen,
  'crime:story': message('Bad news. Look at the TV.'),
  'crime:lineup': lineup,
  'crime:role': roleScreen({ title: 'Who are you?', seal: SEAL, secret: (s) => data(s).secret, note: (s) => `${nameOf(s, data(s).expert)} is the expert.` }),
  'crime:pick': pick,
  'crime:preview': preview,
  'crime:study': study,
  'crime:mark': mark,
  'crime:expert': expert,
  'crime:hunt': hunt,
  'crime:watch': message('The murderer is looking for the witness. Look innocent!'),
  'crime:end': end,
  'crime:scores': scoresScreen(NOTHING),
  'crime:final': final,
};
