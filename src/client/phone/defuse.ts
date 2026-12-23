import './defuse.css';
import { KIND_NAMES, type DefuseEnd, type DefusePhone, type Direction, type ManualView, type PageView, type PanelView } from '../../games/defuse/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { ARROWS, colourChip, mazeGrid, picture } from '../lib/defuse.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { introScreen, message, timeBar, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';

const data = (state: PhoneState) => state.view.data as DefusePhone;
type Use = (to: unknown) => void;
/** What to look at, and what to touch. */
type Panel = [look: HTMLElement, use: HTMLElement];

const lookAt = (...children: Parameters<typeof h>[2][]) => h('div.df-look', {}, ...children);
const say = (text: string) => h('p.df-say', {}, text);

function wiresPanel(p: PanelView & { kind: 'wires' }, use: Use): Panel {
  const wires = p.wires.map((colour, i) =>
    h('button.df-wire', { class: `df-wire ${p.cut === i ? 'cut' : ''}`, 'data-colour': colour, onclick: () => use(i) }, h('b', {}, String(i + 1)), h('i'), h('span', {}, colour)));
  return [lookAt(say('Cut one wire. The top one is the first.')), h('div.df-use.df-wires', {}, ...wires)];
}

function picturesPanel(p: PanelView & { kind: 'pictures' }, use: Use): Panel {
  const buttons = p.pictures.map((name) =>
    h('button.df-key', { class: `df-key ${p.pressed.includes(name) ? 'done' : ''}`, onclick: () => use(name) }, picture(name)));
  return [lookAt(say('Press all of them, in the right order.')), h('div.df-use.df-keys', {}, ...buttons)];
}

function codePanel(p: PanelView & { kind: 'code' }, use: Use): Panel {
  let typed = '';
  const display = h('div.df-display.display');
  const show = () => void (display.textContent = typed + '-'.repeat(p.digits - typed.length));
  const press = (key: string) => {
    typed = key === '←' ? typed.slice(0, -1) : typed.length < p.digits ? typed + key : typed;
    show();
  };
  const send = () => {
    if (typed.length < p.digits) return;
    use(typed);
    typed = '';
    show();
  };
  show();
  const lamps = h('div.df-lamps', {}, ...p.lamps.map((on) => h('i', { class: on ? 'on' : '' }, on ? 'on' : 'off')));
  const keys = [...'123456789', '←', '0'].map((key) => h('button', { onclick: () => press(key), 'aria-label': key === '←' ? 'Delete' : key }, key));
  return [
    lookAt(h('div.df-clues', {}, h('div.df-label.display', {}, p.label), lamps, p.sticker && h('div.df-sticker', {}, h('small', {}, 'sticker'), colourChip(p.sticker))), display),
    h('div.df-use.df-pad', {}, ...keys, h('button.df-go', { onclick: send }, 'OK')),
  ];
}

function dialPanel(p: PanelView & { kind: 'dial' }, use: Use): Panel {
  let at = 1;
  const angle = (n: number) => ((n - 1) / p.positions) * 360;
  const numbers = Array.from({ length: p.positions }, (_, i) => {
    const turn = (angle(i + 1) * Math.PI) / 180;
    return `<g data-n="${i + 1}"><circle cx="${100 + 78 * Math.sin(turn)}" cy="${100 - 78 * Math.cos(turn)}" r="19"/><text x="${100 + 78 * Math.sin(turn)}" y="${108 - 78 * Math.cos(turn)}">${i + 1}</text></g>`;
  });
  const knob = h('div.df-knob', {
    html: `<svg viewBox="0 0 200 200">${numbers.join('')}<g class="df-hand"><circle cx="100" cy="100" r="50"/><path d="M100 88V56"/></g></svg>`,
  });
  const turnTo = (n: number) => {
    at = ((n - 1 + p.positions) % p.positions) + 1;
    knob.querySelector<SVGElement>('.df-hand')!.style.transform = `rotate(${angle(at)}deg)`;
    knob.querySelectorAll('[data-n]').forEach((el) => el.classList.toggle('on', el.getAttribute('data-n') === String(at)));
  };
  knob.addEventListener('click', (e) => {
    const n = (e.target as Element).closest('[data-n]')?.getAttribute('data-n');
    if (n) turnTo(Number(n));
  });
  turnTo(1);
  return [
    lookAt(h('div.df-clues', {}, h('div.df-tile', {}, picture(p.picture)), h('div.df-sticker', {}, h('small', {}, 'light'), colourChip(p.lamp)))),
    h('div.df-use.df-dial', {}, knob, h('div.df-turn', {},
      h('button', { onclick: () => turnTo(at - 1), 'aria-label': 'Turn left' }, '↺'),
      h('button.df-go', { onclick: () => use(at) }, 'Set'),
      h('button', { onclick: () => turnTo(at + 1), 'aria-label': 'Turn right' }, '↻'))),
  ];
}

function coloursPanel(p: PanelView & { kind: 'colours' }, use: Use): Panel {
  const sequence = p.sequence.map((colour, i) => h('li', { class: i < p.pressed ? 'done' : i === p.pressed ? 'now' : '' }, colourChip(colour)));
  return [
    lookAt(p.sign && h('div.df-sign', {}, 'Sign: ', picture(p.sign)), say('The bomb shows:'), h('ol.df-sequence', {}, ...sequence)),
    h('div.df-use.df-buttons', {}, ...p.buttons.map((colour) => colourChip(colour, 'button', { onclick: () => use(colour) }))),
  ];
}

function mazePanel(p: PanelView & { kind: 'maze' }, use: Use): Panel {
  return [
    lookAt(say('Take the red dot to the star. You cannot see the walls.'), mazeGrid(p.size, p)),
    h('div.df-use.df-arrows', {}, ...(Object.keys(ARROWS) as Direction[]).map((d) => h('button', { class: `to-${d}`, 'aria-label': d, onclick: () => use(d) }, ARROWS[d]))),
  ];
}

function drawPanel(p: PanelView, use: Use): Panel {
  switch (p.kind) {
    case 'wires': return wiresPanel(p, use);
    case 'pictures': return picturesPanel(p, use);
    case 'code': return codePanel(p, use);
    case 'dial': return dialPanel(p, use);
    case 'colours': return coloursPanel(p, use);
    case 'maze': return mazePanel(p, use);
  }
}

const rows = (...items: HTMLElement[]) => h('table.df-table', {}, h('tbody', {}, ...items));
const row = (...cells: (HTMLElement | string)[]) => h('tr', {}, ...cells.map((c) => h('td', {}, c)));
const TABLE_TITLES = { label: 'What does the label say?', lamps: 'How many lights are on?', sticker: 'What colour is the sticker?' };
const ORDINALS = ['', 'First', 'Second', 'Third'];

function drawManual(m: ManualView): HTMLElement[] {
  switch (m.kind) {
    case 'wires':
      return [
        say('Go through the rules in order. Use only the first one that is true.'),
        ...m.rules.map((r) => h('div.df-rule', {}, h('b.display', {}, String(r.number)), h('div', {}, `${r.when}:`, h('strong', {}, r.then)))),
      ];
    case 'pictures':
      return [
        say('Find the column with all the pictures on the bomb. Press them in this order, from top to bottom.'),
        h('div.df-columns', {}, ...m.columns.map((column) => h('div', {}, ...column.map((name) => picture(name))))),
      ];
    case 'code':
      return m.tables.map((t) => h('section', {},
        h('h3', {}, `${ORDINALS[t.digit]} digit: ${TABLE_TITLES[t.by]}`),
        h('div.df-pairs', {}, ...t.rows.map((r) =>
          h('div', {}, t.by === 'sticker' ? colourChip(r.value as never) : h('span', {}, r.value), h('b.display', {}, String(r.digit)))))));
    case 'dial':
      return [
        say('Find the picture and the colour of the light. Turn the dial to that number.'),
        rows(h('tr', {}, h('td'), ...m.lamps.map((c) => h('td', {}, colourChip(c)))),
          ...m.rows.map((r) => row(picture(r.picture), ...r.positions.map((n) => h('b.display', {}, String(n)))))),
      ];
    case 'colours':
      return [
        say('For each colour the bomb shows, press the one next to it.'),
        ...m.tables.map((t) => h('section', {},
          t.sign && h('h3.df-sign', {}, 'If the sign is a ', picture(t.sign)),
          rows(...t.rows.map((r) => row(colourChip(r.shown), '→', colourChip(r.press)))))),
      ];
    case 'maze':
      return [say('Ask where the dot and the star are. Say where to go. Red lines are walls.'), mazeGrid(m.size, m)];
  }
}

function drawPage(page: PageView) {
  return h('div.df-paper', { class: `df-paper ${page.solved ? 'solved' : ''}`, 'data-kind': page.manual.kind },
    page.solved && h('div.df-done.display', {}, 'Done!'),
    page.parts > 1 && h('p.df-part', {}, `Part ${page.part} of ${page.parts}. Somebody else has the other part.`),
    ...drawManual(page.manual));
}

function topRow(root: HTMLElement) {
  const strikes = h('div.df-strikes', { 'aria-label': 'Mistakes' });
  const top = h('div.df-top');
  const clock = timeBar(top);
  top.append(strikes);
  root.append(top);
  let before = 0;
  return (state: PhoneState) => {
    const d = data(state);
    clock.set(state.view.timer);
    replace(strikes, ...Array.from({ length: d.maxStrikes }, (_, i) => h('i', { class: i < d.strikes ? 'on' : '' }, '✖')));
    if (d.strikes > before) replay(root, 'df-wrong');
    before = d.strikes;
  };
}

/** A row of tabs, which goes to the next open one when the current one is solved. */
function tabs(titles: string[], show: (index: number) => void) {
  let at = -1;
  let done: boolean[] = [];
  const buttons = titles.map((title, i) => h('button', { onclick: () => open(i) }, h('span', {}, title)));
  const open = (index: number) => {
    at = index;
    buttons.forEach((b, i) => b.classList.toggle('on', i === at));
    show(at);
  };
  const el = h('nav.df-tabs', { 'data-count': titles.length }, ...buttons);
  return {
    el,
    at: () => at,
    set(solved: boolean[]) {
      buttons.forEach((b, i) => b.classList.toggle('solved', solved[i]));
      const justSolved = solved[at] && !done[at];
      done = solved;
      const next = solved.indexOf(false);
      if (at < 0) open(Math.max(0, next));
      else if (justSolved && next >= 0) {
        const from = at;
        setTimeout(() => el.isConnected && at === from && open(done.indexOf(false)), 900);
      }
    },
  };
}

const panel: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  let latest = data(first);
  let drawn = '';
  const top = topRow(root);
  const spot = h('div.df-panel');
  const draw = (id: number) => {
    const { panel: view, solved } = latest.modules[id];
    const key = JSON.stringify([id, view, solved]);
    if (key === drawn) return;
    drawn = key;
    spot.dataset.kind = view.kind;
    spot.classList.toggle('solved', solved);
    replace(spot, ...drawPanel(view, (to) => ctx.act('use', { id, to })), solved && h('div.df-done.display', {}, 'Done!'));
    fit();
  };
  const nav = tabs(latest.modules.map((m) => KIND_NAMES[m.panel.kind]), draw);
  root.append(h('div.df-body', {}, nav.el, spot));
  const fit = fitScreen(root, '.df-panel, .df-look, .df-use, .df-tabs, .df-key, .df-colour, .df-wire');
  return (state) => {
    latest = data(state);
    top(state);
    nav.set(latest.modules.map((m) => m.solved));
    draw(nav.at());
  };
};

const manual: Screen = (root, first) => {
  document.body.classList.add('full');
  let latest = data(first);
  const top = topRow(root);
  if (!latest.pages.length) {
    root.append(h('p.lead', {}, `No page for you. Help ${latest.defuser} listen.`));
    return top;
  }
  let drawn = '';
  const spot = h('div.df-page');
  const draw = (index: number) => {
    const page = latest.pages[index];
    const key = `${index}${page.solved}`;
    if (key === drawn) return;
    drawn = key;
    replace(spot, drawPage(page));
    spot.scrollTop = 0;
  };
  const nav = tabs(latest.pages.map((p) => KIND_NAMES[p.manual.kind] + (p.parts > 1 ? ` ${p.part}` : '')), draw);
  root.append(h('div.df-body', {}, nav.el, spot));
  fitScreen(root, '.df-tabs');
  return (state) => {
    latest = data(state);
    top(state);
    nav.set(latest.pages.map((p) => p.solved));
    draw(nav.at());
  };
};

const brief: Screen = (root, first) => {
  const d = data(first);
  root.append(
    h('div.answer', {}, d.isDefuser ? 'You have the bomb' : 'You have the manual'),
    h('p.lead', {}, d.isDefuser
      ? 'Hide your screen. Tell the others what you see, and do what they say.'
      : `${d.defuser} has the bomb. Ask what it looks like, and read out what to do. Hide your screen.`));
};

const final: Screen = (root, first, ctx) => {
  const d = first.view.data as DefuseEnd;
  root.append(h('div.score', {}, h('p', {}, d.won ? 'All bombs defused!' : 'Everything exploded.'),
    h('div.display', {}, `${d.defused} of ${d.levels}`), h('p', {}, d.defused === 1 ? 'bomb made safe' : 'bombs made safe')));
  if (first.me.vip) root.append(toLobby(ctx));
};

export const defuseScreens: Record<string, Screen> = {
  'defuse:intro': introScreen,
  'defuse:brief': brief,
  'defuse:panel': panel,
  'defuse:manual': manual,
  'defuse:safe': message('The bomb is safe. Breathe.'),
  'defuse:boom': message('Boom! Look at the TV.'),
  'defuse:final': final,
};
