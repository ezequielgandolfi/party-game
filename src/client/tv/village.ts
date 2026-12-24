import {
  clashes, DANGER, friendsFor, MAX_FAILS, POWER_NAMES, POWER_TEXTS, TO_WIN,
  type Claim, type EndTv, type HauntTv, type Power, type Role, type Round, type Side, type VillageTv,
} from '../../games/village/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import {
  CARD_BACK, CURTAIN, ENVELOPE, FIREPLACE, FLAME, HALL, HAT, HOOD, IDOL, MASK, NO, NOT_GANDER, POWER_ART, QUILL, ROLE_NAMES, SEAL, SIDE_NAMES, SWAMP, TABLE, YES,
} from '../lib/village.ts';
import { introScene } from './common.ts';
import { byId, confetti, stream, timerBadge, type Scene } from './scenes.ts';
import './village.css';

const HAUNT_MS = 2600;
/** The history shows this many of the latest rounds. */
const COLUMNS = 12;

const data = (s: TvState) => s.view.data as VillageTv;
const nameOf = (s: TvState, id?: string) => (id ? byId(s, id).name : '');
const plural = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;
/** Between the timed steps, the clock must neither show nor tick. */
function tick(root: HTMLElement, clock: ReturnType<typeof timerBadge>, { view }: TvState) {
  root.classList.toggle('no-timer', !view.timer);
  clock.set(view.timer ?? { endsIn: 9e8, total: 9e8 });
}
const art = (cls: string, html: string) => h(`i.${cls}`, { html });

/** What the ghosts do, on top of whatever is shown. `spot` finds a player. */
function haunting(root: HTMLElement, first: TvState, spot: (id: string) => HTMLElement | null) {
  stream.listener = ({ ghost, what, at }: HauntTv) => {
    const p = byId(first, ghost);
    const target = at ? spot(at) : null;
    const place = target?.getBoundingClientRect();
    const stage = root.closest('.stage')!.getBoundingClientRect();
    const scale = stage.width / 1920;
    const x = place ? (place.left - stage.left) / scale + 20 : 500 + Math.random() * 800;
    const y = place ? (place.top - stage.top) / scale - 40 : 330;
    const el = h('div.village-ghost.ghost', { style: `left:${x}px;top:${y}px` }, avatar(p, 'happy'), h('b', {}, what === 'boo' ? 'Boo!' : p.name));
    root.append(el);
    const effect = what !== 'boo' && `village-do-${what}`;
    if (effect) replay(root, effect);
    if (target) replay(target, 'village-scared');
    setTimeout(() => {
      el.remove();
      if (effect) root.classList.remove(effect);
      target?.classList.remove('village-scared');
    }, HAUNT_MS);
  };
}

function lawBoard(side: Side) {
  const rows = h('div.village-rows');
  const left = h('span');
  const el = h(`div.village-board.village-${side}`, {}, h('div.village-board-head', {}, art('village-seal', SEAL[side]), h('b.display', {}, side === 'village' ? 'Village' : 'Goose'), left), rows);
  let shown = -1;
  return {
    el,
    update({ laws, powers }: VillageTv) {
      const passed = laws[side];
      if (passed.length === shown) return;
      const fresh = shown >= 0;
      shown = passed.length;
      left.textContent = `${TO_WIN[side] - passed.length} more to win`;
      replace(rows, ...Array.from({ length: TO_WIN[side] }, (_, i) => {
        const text = passed[i];
        if (text) return h('div.village-row.village-passed', { class: `village-row village-passed ${fresh && i === passed.length - 1 ? 'village-fresh' : ''}` }, art('village-seal', SEAL[side]), h('span', {}, text));
        const power = side === 'goose' ? powers[i] : undefined;
        const last = i === TO_WIN[side] - 1;
        return h('div.village-row', { class: `village-row ${i === passed.length ? 'village-next' : ''}` }, h('b', {}, String(i + 1)), power && art('village-seal', POWER_ART[power]),
          h('span', {}, power ? POWER_NAMES[power] : last ? (side === 'goose' ? 'The geese win' : 'The village wins') : ''));
      }));
    },
  };
}

/** Where people sit, clockwise from the window. */
function seatStyle(i: number, count: number) {
  const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
  const down = Math.sin(angle);
  // Names need more room below each other than next to each other.
  return `left:${960 + 468 * Math.cos(angle)}px;top:${590 + 212 * Math.sign(down) * Math.abs(down) ** 0.75}px`;
}

interface Message { big: string; small: string; art?: HTMLElement }

const cardBacks = (count: number, out = false) => h('div.village-backs', {}, ...Array.from({ length: count }, () => art('village-back', CARD_BACK)), out && art('village-back.village-out', CARD_BACK));

function message(s: TvState): Message {
  const d = data(s);
  const mayor = nameOf(s, d.mayor);
  const clerk = nameOf(s, d.clerk);
  const alive = d.order.length - d.banished.length;
  switch (d.phase) {
    case 'roles':
      return { big: 'Read your card', small: `Among the ${d.order.length} of you: ${plural(friendsFor(d.order.length), 'friend')} of the goose, and the Grand Gander. ${d.done.length} of ${d.order.length} are ready.`, art: art('village-icon', ENVELOPE) };
    case 'pick': return { big: `${mayor} is the mayor`, small: 'Now choosing a clerk. Those two will pass a law. Who can be trusted?', art: art('village-icon', HAT) };
    case 'vote': return { big: `${mayor} + ${clerk}?`, small: `May they pass a law? Vote yes or no on your phone. ${d.done.length} of ${alive} have voted.`, art: h('div.village-pair', {}, art('village-icon', HAT), art('village-icon', QUILL)) };
    case 'votes': {
      const { yes, no, passed } = d.votes!;
      return { big: passed ? 'Elected!' : 'Refused!', small: passed ? 'More yes than no. They get the laws.' : d.fails + 1 >= MAX_FAILS ? 'The third no. The top law of the pile passes by itself.' : 'The hat goes to the next person.',
        art: h('div.village-count', {}, art('village-icon', YES), h('b.display', {}, String(yes.length)), art('village-icon', NO), h('b.display', {}, String(no.length))) };
    }
    case 'draw': return { big: `${mayor} has 3 laws`, small: 'The mayor throws one away in secret. The other two go to the clerk.', art: cardBacks(3) };
    case 'pass': return { big: `${clerk} has 2 laws`, small: 'The clerk passes one of them. Nobody else sees the other one.', art: cardBacks(2, true) };
    case 'veto': return { big: 'Burn both laws?', small: `${clerk} wants to pass no law at all. ${mayor} has to agree.`, art: art('village-icon', FLAME) };
    case 'power': return { big: POWER_NAMES[d.kind!], small: `${mayor} is choosing somebody. ${POWER_TEXTS[d.kind!]}.`, art: art('village-icon', POWER_ART[d.kind!]) };
    default: return { big: '', small: '' };
  }
}

const face = (s: TvState, id: string, cls: string, mood: 'idle' | 'happy' | 'sad' | 'panic' = 'idle') => h(`div.${cls}`, {}, avatar(byId(s, id), mood));
const showCard = (title: string, text: string, ...picture: (HTMLElement | false | undefined)[]) =>
  h('div.village-show', {}, h('div.village-picture', {}, ...picture), h('div.village-show-text', {}, h('b.display', {}, title), h('span', {}, text)));

function toldText(s: TvState): [title: string, text: string] {
  const { said, kind, mayor, target } = data(s);
  const who = nameOf(s, mayor);
  if (said === undefined) return [`${who} says nothing`, 'Very suspicious, or very clever.'];
  if (kind === 'peek') return [said === 0 ? '"No goose laws!"' : said === 3 ? '"All 3 are goose laws!"' : `"${said} of 3 are goose laws!"`, `So says ${who}. It may be a lie.`];
  return [said === 'village' ? `"${nameOf(s, target)} is a villager!"` : `"${nameOf(s, target)} loves the goose!"`, `So says ${who}. It may be a lie.`];
}

/** The big pictures over the table. Nothing while people decide at the table. */
function show(s: TvState): HTMLElement | undefined {
  const d = data(s);
  const { phase, stage, mayor, clerk, target, kind } = d;
  if (phase === 'law') {
    const lucky = d.rounds[d.rounds.length - 1].lucky;
    if (stage === 'sealed') return h('div.village-paper.village-sealed', {}, h('div.village-kicker', {}, lucky ? 'From the top of the pile' : `${nameOf(s, mayor)} and ${nameOf(s, clerk)} present`), art('village-envelope', ENVELOPE), h('div.village-wait.display', {}, 'A new law...'));
    const { side, text } = d.law!;
    return h(`div.village-paper.village-${side}`, {}, h('div.village-kicker', {}, `${SIDE_NAMES[side]} number ${d.laws[side].length}`), art('village-stamp', SEAL[side]), h('div.village-text.display', {}, text),
      h('div.village-sign', {}, lucky ? 'Passed by nobody. You could not agree.' : `Signed: ${nameOf(s, mayor)}, mayor, and ${nameOf(s, clerk)}, clerk`));
  }
  if (phase === 'check') {
    const clear = stage === 'clear';
    return showCard(clear ? `${nameOf(s, clerk)} is not the Grand Gander` : `Is ${nameOf(s, clerk)} the Grand Gander?`, clear ? 'That is certain. But it can still be a friend of the goose.' : 'If so, the geese win right now.',
      art('village-scenery', CURTAIN), face(s, clerk!, 'village-star', clear ? 'happy' : 'panic'), clear ? art('village-mark', NOT_GANDER) : art('village-lens', POWER_ART.inspect));
  }
  if (phase === 'veto' && stage !== 'asked') {
    const burnt = stage === 'burnt';
    return showCard(burnt ? 'Both laws are gone' : 'No fire today', burnt ? 'It counts as a failed vote.' : `${nameOf(s, mayor)} refuses. ${nameOf(s, clerk)} must pass a law.`, art(burnt ? 'village-scenery' : 'village-scenery.village-cold', FIREPLACE),
      burnt && h('div.village-burning', {}, art('village-back', CARD_BACK), art('village-back', CARD_BACK)), !burnt && face(s, mayor!, 'village-star'));
  }
  if (phase !== 'power' || stage === 'choosing') return undefined;
  if (stage === 'looking') {
    return showCard(kind === 'peek' ? `${nameOf(s, mayor)} looks into the nest` : `${nameOf(s, mayor)} checks ${nameOf(s, target)}`, kind === 'peek' ? 'Only the mayor sees the next 3 laws. What will we hear about them?' : 'Only the mayor learns the side. What will we hear about it?',
      art('village-scenery', CURTAIN), face(s, mayor!, target ? 'village-one' : 'village-star'), !!target && face(s, target, 'village-two', 'panic'), art('village-lens', POWER_ART[kind!]));
  }
  if (stage === 'told') {
    const [title, text] = toldText(s);
    return showCard(title, text, art('village-scenery', CURTAIN), face(s, mayor!, target ? 'village-one' : 'village-star', 'happy'), !!target && face(s, target, 'village-two'));
  }
  if (stage === 'done') return showCard(`${nameOf(s, target)} gets the hat`, 'The next mayor. After that, the hat goes around the table as before.', art('village-scenery', CURTAIN), face(s, target!, 'village-star', 'happy'), art('village-flying-hat', HAT));
  const gone = stage === 'gone';
  return showCard(gone ? 'Not the Grand Gander!' : `${nameOf(s, target)} takes the long walk`, gone ? `${nameOf(s, target)} is out of the council, and haunts it from now on.` : 'Did we send away the Grand Gander?', art('village-scenery', SWAMP),
    h(`div.village-walker${gone ? '.village-far' : ''}`, {}, avatar(byId(s, target!), gone ? 'sad' : 'panic'), art('village-case', POWER_ART.banish)), gone && art('village-mark', NOT_GANDER));
}

const hall: Scene = (root, first) => {
  root.classList.add('village-hall');
  const room = h('div.village-room', { html: HALL });
  const boards = [lawBoard('village'), lawBoard('goose')];
  const lamps = h('div.village-lamps');
  const warning = h('div.village-warning');
  const words = h('div.village-words');
  const pile = h('b.display');
  const over = h('div.village-over');
  const { order } = data(first);
  const seats = order.map((id, i) => {
    const p = byId(first, id);
    const mood = avatar(p);
    const sign = h('div.village-vote');
    const el = h('div.village-seat', { style: seatStyle(i, order.length), 'data-id': id }, h('div.village-body', {}, mood, art('village-hat', HAT), art('village-quill', QUILL), art('village-not', NOT_GANDER), h('div.village-tick', { html: YES }), sign), h('b', {}, p.name));
    return { id, el, mood, sign };
  });
  root.append(room, h('div.village-table', { html: TABLE }), words, ...boards.map((b) => b.el), lamps, warning, h('div.village-pile', {}, art('village-back', CARD_BACK), pile, h('span', {}, 'laws in the pile')), ...seats.map((s) => s.el), over);
  const clock = timerBadge(root);
  haunting(root, first, (id) => root.querySelector(`.village-seat[data-id="${id}"] .village-body`));
  let shown = '';
  let said = '';
  return (state) => {
    const d = data(state);
    tick(root, clock, state);
    const level = d.laws.goose.length;
    root.dataset.level = String(level);
    room.querySelectorAll<HTMLElement>('[data-from]').forEach((el) => el.classList.toggle('village-on', level >= Number(el.dataset.from)));
    boards.forEach((b) => b.update(d));
    replace(lamps, h('span', {}, 'Refused in a row'), h('div', {}, ...Array.from({ length: MAX_FAILS }, (_, i) => h('i', { html: NO, class: i < d.fails ? 'village-lit' : '' }))), h('small', {}, 'At 3, the top law passes'));
    const danger = level >= DANGER;
    warning.classList.toggle('village-now', danger);
    replace(warning, h('b', {}, danger ? 'Danger!' : `After ${DANGER} goose laws`), h('span', {}, 'If the Grand Gander becomes the clerk, the geese win'));
    pile.textContent = String(d.pile);
    for (const { id, el, mood, sign } of seats) {
      const vote = d.votes && (d.votes.yes.includes(id) ? YES : d.votes.no.includes(id) ? NO : '');
      el.classList.toggle('village-mayor', id === d.mayor && d.phase !== 'roles');
      el.classList.toggle('village-clerk', id === d.clerk);
      el.classList.toggle('village-done', d.done.includes(id));
      el.classList.toggle('village-cleared', d.cleared.includes(id) && !d.banished.includes(id));
      el.classList.toggle('village-gone', d.banished.includes(id));
      el.classList.toggle('ghost', d.banished.includes(id));
      el.classList.toggle('village-away', !byId(state, id).connected);
      el.classList.toggle('village-voted', Boolean(vote));
      if (vote && sign.innerHTML !== vote) sign.innerHTML = vote;
      setMood(mood, d.done.includes(id) ? 'happy' : 'idle');
    }
    const m = message(state);
    const key = `${m.big}${d.phase}`;
    if (key !== said) {
      said = key;
      replace(words, m.art, h('b.display', { style: `font-size:${Math.min(45, Math.floor(790 / m.big.length))}px` }, m.big), h('span', {}, m.small));
    } else words.lastElementChild!.textContent = m.small;
    const picture = `${d.phase}${d.stage}${d.kind}${d.rounds.length}`;
    if (picture === shown) return;
    shown = picture;
    const card = show(state);
    replace(over, card);
    root.classList.toggle('village-covered', Boolean(card));
    if (d.phase === 'law' && d.law?.side === 'village') confetti(over, 24);
  };
};

/** Small seals, one for each card they say they had. */
const pips = (claim: Claim | undefined, of: number) =>
  claim && h(`div.village-pips${claim.changed ? '.village-changed' : ''}`, {}, ...Array.from({ length: of }, (_, i) => h('i', { html: SEAL[i < claim.goose ? 'goose' : 'village'] })));

function lawCell(r: Round) {
  if (r.law) return h('div.village-cell', {}, art('village-pip-law', SEAL[r.law]), r.lucky && h('small', {}, 'pile'));
  return h('div.village-cell.village-none', {}, r.burnt ? art('village-pip-law', FLAME) : 'refused');
}

function powerCell(s: TvState, { power }: Round) {
  if (!power) return h('div.village-cell');
  const { kind, target, said } = power;
  return h('div.village-cell.village-power-cell', {}, art('village-pip', POWER_ART[kind]), target && avatar(byId(s, target)),
    typeof said === 'string' ? art('village-pip', SEAL[said]) : typeof said === 'number' && h('b', {}, `${said}/3`));
}

/** One question to start with, for people who do not know what to ask. */
function hint(s: TvState, r: Round) {
  const mayor = nameOf(s, r.mayor);
  const clerk = nameOf(s, r.clerk);
  if (r.lucky) return 'Nobody chose this law. Who said no three times, and why?';
  if (clashes(r.mayorClaim, r.clerkClaim)) return `The stories of ${mayor} and ${clerk} do not match!`;
  if (r.mayorClaim && r.clerkClaim) return r.law === 'goose' ? `${mayor} and ${clerk} agree. Bad luck, or are they friends?` : `${mayor} and ${clerk} tell the same story. Honest, or patient?`;
  if (r.law === 'goose') return `${mayor}, ${clerk}: what cards did you have? Was there no village law?`;
  return `${mayor}, ${clerk}: was that all your own choice?`;
}

const talk: Scene = (root, first) => {
  const { order, rounds } = data(first);
  const grid = h('div.village-grid');
  const side = h('div.village-side');
  root.append(h('div.village-room.village-dim', { html: HALL }), grid, side);
  root.querySelectorAll<HTMLElement>('[data-from]').forEach((el) => el.classList.toggle('village-on', data(first).laws.goose.length >= Number(el.dataset.from)));
  const columns = rounds.slice(-COLUMNS);
  const width = Math.max(98, Math.min(230, Math.floor(1190 / columns.length)));
  grid.style.setProperty('--row', `${Math.min(86, Math.floor(778 / (order.length + 4)))}px`);
  grid.style.setProperty('--pip', `${Math.min(40, Math.floor((width - 20) / 3) - 2)}px`);
  grid.style.gridTemplateColumns = `240px repeat(${columns.length}, ${width}px)`;
  const clock = timerBadge(root);
  haunting(root, first, (id) => grid.querySelector(`.village-who[data-id="${id}"]`));
  let shown = '';
  return (state) => {
    tick(root, clock, state);
    const d = data(state);
    const key = JSON.stringify([d.rounds, d.done]);
    if (key === shown) return;
    shown = key;
    const now = d.rounds.slice(-COLUMNS);
    const last = now[now.length - 1];
    const cells: HTMLElement[] = [h('div.village-corner', {}, 'Round'), ...now.map((r) => h('div.village-cell.village-n', { class: `village-cell village-n ${r === last ? 'village-last' : ''}` }, String(r.n)))];
    for (const id of order) {
      const out = d.banished.includes(id);
      cells.push(h('div.village-who', { 'data-id': id, class: `village-who ${out ? 'ghost' : ''} ${d.done.includes(id) ? 'village-ready' : ''}` }, avatar(byId(state, id)), h('b', {}, nameOf(state, id)), d.done.includes(id) && art('village-pip', YES)));
      cells.push(...now.map((r) => {
        const job = r.mayor === id ? HAT : r.clerk === id ? QUILL : '';
        const vote = r.yes.includes(id) ? YES : r.no.includes(id) ? NO : '';
        return h('div.village-cell', { class: `village-cell ${job ? 'village-job' : ''} ${r.passed ? '' : 'village-failed'} ${r === last ? 'village-last' : ''}` }, job && art('village-pip-job', job), vote && art('village-pip', vote));
      }));
    }
    const line = (title: string, cell: (r: Round) => HTMLElement) => [h('div.village-label', {}, title), ...now.map(cell)];
    const claim = (who: 'mayorClaim' | 'clerkClaim', of: number) => (r: Round) =>
      h('div.village-cell', { class: `village-cell ${clashes(r.mayorClaim, r.clerkClaim) ? 'village-clash' : ''}` }, pips(r[who], of));
    cells.push(...line('The law', lawCell), ...line('Mayor says', claim('mayorClaim', 3)), ...line('Clerk says', claim('clerkClaim', 2)));
    if (now.some((r) => r.power)) cells.push(...line('Power', (r) => powerCell(state, r)));
    replace(grid, ...cells);
    const text = d.laws[last.law!][d.laws[last.law!].length - 1];
    replace(side, h('b.display.village-argue', {}, 'Argue!'), h(`div.village-latest.village-${last.law}`, {}, art('village-seal', SEAL[last.law!]), h('span', {}, text)), h('p.village-hint', {}, hint(state, last)),
      d.coming && h('div.village-coming', {}, art('village-seal', POWER_ART[d.coming]), h('div', {}, h('b', {}, 'Next: ' + POWER_NAMES[d.coming]), h('span', {}, POWER_TEXTS[d.coming as Power]))),
      !d.coming && h('div.village-score', {}, ...(['village', 'goose'] as const).map((s) => h('div', {}, art('village-seal', SEAL[s]), h('b.display', {}, `${d.laws[s].length}/${TO_WIN[s]}`)))),
      h('div.village-legend', {}, art('village-pip', HAT), 'mayor', art('village-pip', QUILL), 'clerk'),
      now.some((r) => r.mayorClaim?.changed || r.clerkClaim?.changed) && h('div.village-legend.village-dashed', {}, 'Dashed: changed the story'));
  };
};

const sideOf = (role: Role): Side => (role === 'villager' ? 'village' : 'goose');

function person(s: TvState, { id, role }: EndTv['people'][number], winner: Side) {
  const p = byId(s, id);
  return h('div.village-person', { class: `village-person ${role ? `village-${sideOf(role)}` : ''} ${role === 'gander' ? 'village-boss' : ''}`, 'data-id': id },
    h('div.village-body', {}, avatar(p, role ? (sideOf(role) === winner ? 'happy' : 'sad') : 'idle'), role && art('village-mask', MASK[role]), art('village-hood', HOOD)), h('b', {}, p.name), h('span', {}, role ? ROLE_NAMES[role] : '?'));
}

const winTitle = (winner: Side) => (winner === 'village' ? 'The village wins!' : 'The geese win!');

/** The hall behind the end, with the idol or the teapot of the winners. */
const ending = (winner: Side) => [h(`div.village-room.village-over-now.village-won-${winner}`, { html: HALL }), art(`village-trophy.village-trophy-${winner}`, winner === 'goose' ? IDOL : SEAL.village)];

const reveal: Scene = (root, first) => {
  const { winner, how, people } = first.view.data as EndTv;
  const row = h('div.village-crowd', { 'data-count': people.length > 6 ? 'many' : 'few' });
  root.append(...ending(winner), h('h2.scene-title.display', {}, winTitle(winner)), h('div.village-how', {}, how), row);
  const shown = new Map<string, string>();
  return (state) => {
    const d = state.view.data as EndTv;
    if (!row.children.length) row.append(...d.people.map((p) => person(state, p, winner)));
    d.people.forEach((p, i) => {
      const old = shown.get(p.id);
      shown.set(p.id, p.role ?? '');
      if (!p.role || old === p.role) return;
      const el = person(state, p, winner);
      if (old !== undefined) el.classList.add('village-reveal');
      el.classList.add('village-open');
      row.replaceChild(el, row.children[i]);
    });
  };
};

const final: Scene = (root, first) => {
  const { winner, how, people, prizes } = first.view.data as EndTv;
  const team = (side: Side) => people.filter((p) => p.role && sideOf(p.role) === side).map((p) => {
    const el = person(first, p, winner);
    el.classList.add('village-open');
    return el;
  });
  const loser: Side = winner === 'village' ? 'goose' : 'village';
  const [best, rest] = [team(winner), team(loser)];
  root.append(...ending(winner), h('h2.scene-title.display', {}, art('village-seal', SEAL[winner]), winTitle(winner)), h('div.village-how', {}, how),
    h('div.village-teams', { style: `--w:${Math.min(214, Math.floor(1600 / people.length) - 12)}px` }, h('div.village-crowd.village-winners', {}, ...best), h('div.village-crowd.village-losers', {}, ...rest)),
    h('div.village-prizes', {}, ...prizes.map((p, i) => h('div.village-prize', { style: `--i:${i}` }, avatar(byId(first, p.id), 'happy'), h('div', {}, h('b.display', {}, p.title), h('span', {}, `${nameOf(first, p.id)}. ${p.text}`))))));
  confetti(root);
};

export const villageScenes: Record<string, Scene> = {
  'village:intro': introScene('The Village Committee', [
    ['Elect', 'The mayor picks a clerk. Everybody votes yes or no.'],
    ['Pass a law', 'Those two choose a law in secret. Then they blame the cards.'],
    ['Find the geese', 'Some of you serve a giant goose. Stop their laws, or send away the Grand Gander.'],
  ]),
  'village:hall': hall,
  'village:talk': talk,
  'village:reveal': reveal,
  'village:final': final,
};
