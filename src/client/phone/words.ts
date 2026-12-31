import { CELLS, SIZE, TRICKS, WILD, type Placed, type Result, type WordsFinalPhone, type WordsPhone, type WordsSetup } from '../../games/words/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { fridgeDoor, magnet } from '../lib/words.ts';
import { finalScreen, introScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './words.css';

const SHUFFLE = '<svg viewBox="0 0 24 24"><path d="M2 7h4l10 10h5M2 17h4l3-3M13 10l3-3h5M18 3l4 4-4 4M18 13l4 4-4 4"/></svg>';
const LOUPE = '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l7 7M7 10h6M10 7v6"/></svg>';
/** How far a finger moves before it's a drag and not a tap. */
const DRAG_PX = 8;
/** The dragged magnet stays above the finger, or nobody could see where it goes. */
const LIFT_PX = 46;
const ZOOM = 1.8;

const setup: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const status = h('p.lead');
  const choice = (mode: string, title: string, text: string) => h('button.choice', { onclick: () => ctx.act('mode', mode) }, title, h('small', {}, text));
  const toggle = (id: keyof WordsSetup, title: string, text: string) => {
    let on = false;
    const pill = h('b');
    const el = h('button.words-switch', { onclick: () => ctx.act(id, !on) }, h('span', {}, title, h('small', {}, text)), pill);
    return { el, set(now: WordsSetup) {
      on = now[id];
      pill.textContent = on ? 'On' : 'Off';
      el.classList.toggle('words-on', on);
      el.setAttribute('aria-pressed', String(on));
    } };
  };
  const toggles = [toggle('timer', 'Timer', 'A clock for every turn'), toggle('tricks', 'Tricks', 'A surprise now and then')];
  const switches = h('div.words-switches', {}, ...toggles.map((t) => t.el));
  const choices = h('div.choices', {}, choice('turns', 'One by One', 'A word in your own turn'), choice('together', 'All at Once', 'All play, and the best word stays'));
  root.append(status, switches, choices);
  return (state) => {
    clock.set(state.view.timer);
    for (const t of toggles) t.set(state.view.data as WordsSetup);
    switches.hidden = choices.hidden = !state.me.vip;
    status.textContent = state.me.vip ? 'Choose how to play' : `${state.players.find((p) => p.vip)?.name ?? 'Somebody'} chooses how you play.`;
  };
};

const play: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  let state: PhoneState = first;
  let d = first.view.data as WordsPhone;
  /** The magnets in the order that this player likes. */
  let order: number[] = [];
  /** The attempt that is on the door now. The server answers with the same number. */
  let n = 0;
  let placed: Placed[] = [];
  let cursor: { cell: number; down: boolean } | undefined;
  /** The magnets to swap, while choosing them. */
  let swapping: Set<number> | undefined;
  let sure = false;
  let zoomed = false;

  const clock = timeBar(root);
  const status = h('div.words-status');
  const hint = h('button.words-hint', { onclick: () => {
    swapping = undefined;
    sure = false;
    if (zoomed) zoom(false);
    ctx.act('hint');
  } }, 'Hint') as HTMLButtonElement;
  const door = fridgeDoor();
  const holder = h('div.words-holder', {}, door.el);
  const rack = h('div.words-rack');
  const mix = h('button.words-icon', { html: SHUFFLE, 'aria-label': 'Shuffle my magnets', onclick: () => {
    order = order.map((id) => ({ id, at: Math.random() })).sort((a, b) => a.at - b.at).map((o) => o.id);
    draw();
  } });
  const loupe = h('button.words-icon', { html: LOUPE, 'aria-label': 'Make the fridge bigger', onclick: () => zoom(!zoomed) });
  const second = h('button', { onclick: () => {
    if (d.done) ctx.act('undo');
    else if (swapping) swapping = undefined;
    else if (placed.length) lay([]);
    else swapping = new Set();
    draw();
  } }) as HTMLButtonElement;
  const main = h('button.words-main', { onclick: act }) as HTMLButtonElement;
  const letters = h('div.words-letters', { hidden: true });
  root.append(h('div.words-body', {}, h('div.words-top', {}, status, hint), holder, rack, h('div.words-keys', {}, mix, loupe, second, main)), letters);
  const fit = fitScreen(root, '.words-status');

  const tileOf = (id: number) => d.rack.find((t) => t.id === id);
  const isFree = (cell: number) => d.fridge.letters[cell] === '.' && !d.fridge.cat.includes(cell) && !placed.some((p) => p.cell === cell);
  const isFull = (cell: number) => d.fridge.letters[cell] !== '.' || placed.some((p) => p.cell === cell);

  function act() {
    if (swapping) {
      if (swapping.size) ctx.act('swap', [...swapping]);
      swapping = undefined;
    } else if (placed.length) ctx.act('play', placed);
    else if (sure) ctx.act('pass');
    else {
      sure = true;
      draw();
      return;
    }
    draw();
  }

  /** Shows this attempt at once, and asks the server what it's worth. */
  function lay(next: Placed[]) {
    placed = next;
    sure = false;
    ctx.act('draft', { n: ++n, placed });
    draw();
  }

  /** The next place that is still free in the same line. */
  function after({ cell, down }: { cell: number; down: boolean }) {
    for (let at = cell; ;) {
      if (down ? at + SIZE >= CELLS : at % SIZE === SIZE - 1) return undefined;
      at += down ? SIZE : 1;
      if (isFree(at)) return { cell: at, down };
      if (d.fridge.cat.includes(at)) return undefined;
    }
  }

  function put(id: number, cell: number, down = cursor?.down ?? false) {
    const tile = tileOf(id);
    if (!tile || !isFree(cell) || d.done) return;
    const done = (letter: string) => {
      letters.hidden = true;
      if (!tileOf(id) || !isFree(cell)) return draw();
      placed = [...placed, { id, cell, letter }];
      cursor = after({ cell, down });
      lay(placed);
    };
    if (tile.letter !== WILD) return done(tile.letter);
    replace(letters, h('p', {}, 'Which letter is it?'), h('div', {}, ...[...'abcdefghijklmnopqrstuvwxyz'].map((l) => h('button', { onclick: () => done(l) }, l.toUpperCase()))),
      h('button.words-never', { onclick: () => (letters.hidden = true) }, 'None'));
    letters.hidden = false;
  }

  function tapDoor(cell: number) {
    if (swapping || d.done) return;
    const own = placed.find((p) => p.cell === cell);
    if (own) {
      cursor = { cell, down: cursor?.down ?? false };
      lay(placed.filter((p) => p !== own));
      return;
    }
    if (!isFree(cell)) return;
    if (cursor?.cell === cell) cursor = { cell, down: !cursor.down };
    else {
      const beside = (cell % SIZE > 0 && isFull(cell - 1)) || (cell % SIZE < SIZE - 1 && isFull(cell + 1));
      const above = (cell >= SIZE && isFull(cell - SIZE)) || (cell < CELLS - SIZE && isFull(cell + SIZE));
      cursor = { cell, down: beside === above ? cursor?.down ?? false : above };
    }
    draw();
  }

  function tapRack(id: number) {
    if (d.done) return;
    if (swapping) {
      if (!swapping.delete(id)) swapping.add(id);
    } else if (cursor && isFree(cursor.cell)) return put(id, cursor.cell);
    else replay(status, 'words-nudge');
    draw();
  }

  function cellAt(x: number, y: number) {
    const box = door.el.getBoundingClientRect();
    const view = holder.getBoundingClientRect();
    if (x < view.left || x > view.right || y < view.top || y > view.bottom) return undefined;
    const [column, row] = [(x - box.left) / box.width, (y - box.top) / box.height].map((part) => Math.floor(part * SIZE));
    return column < 0 || row < 0 || column >= SIZE || row >= SIZE ? undefined : row * SIZE + column;
  }
  door.el.addEventListener('click', (e) => {
    const cell = cellAt(e.clientX, e.clientY);
    if (cell !== undefined) tapDoor(cell);
  });

  function draggable(el: HTMLElement, id: number, letter: string) {
    let from: { x: number; y: number } | undefined;
    let ghost: HTMLElement | undefined;
    let over: number | undefined;
    const aim = (cell?: number) => {
      if (over !== undefined) door.cells[over].classList.remove('words-aim');
      over = cell !== undefined && isFree(cell) ? cell : undefined;
      if (over !== undefined) door.cells[over].classList.add('words-aim');
    };
    const end = (drop: boolean) => {
      const cell = over;
      aim();
      ghost?.remove();
      if (drop && from) {
        if (ghost) {
          if (cell !== undefined) put(id, cell);
        } else tapRack(id);
      }
      from = ghost = undefined;
    };
    el.addEventListener('pointerdown', (e) => {
      from = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!from || swapping) return;
      if (!ghost) {
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < DRAG_PX) return;
        ghost = h('div.words-ghost', {}, magnet(letter));
        root.append(ghost);
      }
      ghost.style.transform = `translate(${e.clientX}px, ${e.clientY - LIFT_PX}px) translate(-50%, -50%)`;
      aim(cellAt(e.clientX, e.clientY - LIFT_PX));
    });
    el.addEventListener('pointerup', () => end(true));
    el.addEventListener('pointercancel', () => end(false));
    // The keyboard, since pointers never get here.
    el.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && tapRack(id));
  }

  function resize() {
    if (!root.isConnected) return removeEventListener('resize', resize);
    const side = Math.min(holder.clientWidth, holder.clientHeight) / SIZE;
    door.el.style.fontSize = `${side * (zoomed ? ZOOM : 1)}px`;
  }
  function zoom(on: boolean) {
    zoomed = on;
    holder.classList.toggle('words-zoomed', on);
    loupe.classList.toggle('words-on', on);
    resize();
    // Without a cursor, the middle is as good as any place.
    const { cell } = cursor ?? { cell: (CELLS - 1) / 2 };
    const size = door.el.clientWidth / SIZE;
    holder.scrollLeft = ((cell % SIZE) + 0.5) * size - holder.clientWidth / 2;
    holder.scrollTop = (Math.floor(cell / SIZE) + 0.5) * size - holder.clientHeight / 2;
  }
  addEventListener('resize', resize);

  const nameOf = (id: string) => state.players.find((p) => p.id === id)?.name ?? 'Somebody';

  /** The end of a round where all played together. */
  function outcome(results: Result[]) {
    const own = results.find((r) => r.by === state.me.id);
    const points = own?.what === 'play' ? `You got ${own.points} points` : '';
    if (d.stage === 'reveal') return points || 'Look at the TV.';
    const { by } = d.last!;
    if (!by) return 'Nobody had a word.';
    return by === state.me.id ? `Your word stays! ${points}.` : `The word of ${nameOf(by)} stays. ${points}${points && '.'}`;
  }

  function say() {
    if (d.trick) return `${TRICKS[d.trick.id].name}! ${TRICKS[d.trick.id].text}.`;
    if (swapping) return 'Tap the magnets that you want to swap. It takes your turn.';
    if (sure) return `Pass, and do nothing in this ${d.mode === 'turns' ? 'turn' : 'round'}?`;
    if (d.done === 'play' && d.draft.preview) return `Ready with ${d.draft.preview.points} points. Now the others.`;
    if (d.done) return d.done === 'swap' ? 'You get new magnets after this round.' : 'You pass in this round.';
    const { preview } = d.draft;
    if (placed.length) {
      if (d.draft.n !== n || !preview) return '...';
      if (preview.problem) return `${preview.problem}.`;
      return `${d.mine ? '' : 'Planned: '}${preview.words.map((w) => w.word.toUpperCase()).join(', ')} for ${preview.points} ${preview.points === 1 ? 'point' : 'points'}`;
    }
    if (cursor) return `Now tap your letters. Tap the arrow to turn it.`;
    if (d.results) return outcome(d.results);
    if (d.stage === 'shown') return d.last!.by === state.me.id ? `You got ${d.last!.points} points` : `${nameOf(d.last!.by)} got ${d.last!.points} points`;
    if (d.active) return `${d.mine && d.who ? 'Your turn. ' : ''}${TRICKS[d.active.id].name}: ${TRICKS[d.active.id].text}.`;
    if (!d.who) return 'Make a word! Tap a place on the fridge, or drag a letter there.';
    if (d.mine) return 'Your turn! Tap a place on the fridge, or drag a letter there.';
    return `${d.wait === 1 ? 'You are next.' : `${nameOf(d.who)} is thinking.`} Plan your word now.`;
  }

  let drawn = '';
  function draw() {
    if (cursor && !isFree(cursor.cell)) cursor = undefined;
    const trick = d.active?.id;
    door.set(d.fridge, { laid: placed.map((p) => ({ ...p, wild: tileOf(p.id)?.letter === WILD })), fresh: d.last?.cells, trick });
    door.cells.forEach((cell, i) => {
      cell.classList.toggle('words-cursor', cursor?.cell === i);
      cell.classList.toggle('words-down', cursor?.cell === i && cursor.down);
    });

    const key = `${order.join()} ${trick === 'opposite'}`;
    if (key !== drawn) {
      drawn = key;
      replace(rack, ...order.map((id) => {
        const { letter } = tileOf(id)!;
        const el = h('button.words-own', { 'data-id': id, 'aria-label': letter === WILD ? 'Wild' : letter.toUpperCase() }, magnet(letter, { trick }));
        draggable(el, id, letter);
        return el;
      }));
      rack.classList.toggle('words-eight', order.length > 7);
    }
    for (const el of rack.children as unknown as HTMLButtonElement[]) {
      const id = Number(el.dataset.id);
      el.classList.toggle('words-gone', placed.some((p) => p.id === id));
      el.classList.toggle('words-chosen', !!swapping?.has(id));
    }

    const ready = d.draft.n === n && !!d.draft.preview && !d.draft.preview.problem;
    second.textContent = d.done ? 'Change it' : swapping ? 'Cancel' : placed.length ? 'Take back' : 'Swap';
    second.disabled = !d.done && !swapping && !placed.length && !d.mine;
    main.textContent = d.done ? 'Ready' : swapping ? `Swap ${swapping.size}` : placed.length ? (ready ? `Play +${d.draft.preview!.points}` : 'Play') : sure ? 'Yes, pass' : 'Pass';
    main.disabled = !d.mine || (swapping ? !swapping.size : placed.length > 0 && !ready);
    main.classList.toggle('words-go', !main.disabled && (!!swapping || placed.length > 0 || sure));
    hint.disabled = d.stage !== 'think' || !!d.done;
    status.textContent = say();
    status.classList.toggle('words-mine', d.mine);
    fit();
  }

  requestAnimationFrame(resize);
  return (next) => {
    state = next;
    d = next.view.data as WordsPhone;
    clock.set(next.view.timer);
    if (!d.mine) {
      swapping = undefined;
      sure = false;
    }
    if (d.results || (d.stage === 'shown' && d.last!.by === state.me.id)) cursor = undefined;
    const ids = d.rack.map((t) => t.id);
    order = [...order.filter((id) => ids.includes(id)), ...ids.filter((id) => !order.includes(id))];
    if (d.draft.n >= n) {
      n = d.draft.n;
      placed = d.draft.placed;
    } else placed = placed.filter((p) => ids.includes(p.id) && d.fridge.letters[p.cell] === '.' && !d.fridge.cat.includes(p.cell));
    draw();
    resize();
  };
};

const final: Screen = (root, first, ctx) => {
  const { best } = first.view.data as WordsFinalPhone;
  finalScreen('The fridge will remember you')(root, first, ctx);
  if (best?.by === first.me.id) root.querySelector('.score')!.append(h('p', {}, `The best word was yours: ${best.word.toUpperCase()}, ${best.points} points`));
};

export const wordsScreens: Record<string, Screen> = {
  'words:intro': introScreen,
  'words:setup': setup,
  'words:play': play,
  'words:final': final,
};
