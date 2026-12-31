import { STAINS, TRICKS, type Last, type Result, type Stain, type WordsFinalTv, type WordsSetup, type WordsTv } from '../../games/words/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { fridgeDoor, magnet, stain } from '../lib/words.ts';
import { finalScene, introScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './words.css';

/** How many words of one turn fit. The rest is counted. */
const MOST_WORDS = 3;

const setup: Scene = (root) => {
  const clock = timerBadge(root);
  const who = h('p.words-chooses');
  const timer = h('b.display');
  const tricks = h('b.display');
  const show = (pill: HTMLElement, name: string, on: boolean) => {
    pill.textContent = `${name}: ${on ? 'on' : 'off'}`;
    pill.classList.toggle('words-on', on);
  };
  const card = (title: string, text: string, ...art: HTMLElement[]) => h('div.words-mode', {}, h('div.words-mode-art', {}, ...art), h('h2.display', {}, title), h('p', {}, text));
  root.append(h('h2.scene-title.display', {}, 'Choose how to play'), h('div.words-modes', {},
    card('One by One', 'Everybody plays a word in their own turn', magnet('a'), magnet('b'), magnet('c')),
    card('All at Once', 'Everybody plays in every round and gets points, but only the best word stays', magnet('x'), stain('ketchup'), magnet('x'))),
  h('div.words-with', {}, timer, h('span', {}, 'A clock for every turn'), tricks, h('span', {}, 'A surprise now and then')), who);
  return (state) => {
    clock.set(state.view.timer);
    const now = state.view.data as WordsSetup;
    show(timer, 'Timer', now.timer);
    show(tricks, 'Tricks', now.tricks);
    who.textContent = `${state.players.find((p) => p.vip)?.name ?? 'Somebody'} chooses on the phone`;
  };
};

const legend = () => h('div.words-legend', {}, ...(Object.entries(STAINS) as [Stain, { name: string }][]).map(([id, { name }]) => h('div', {}, stain(id), h('span', {}, name))));

function lastMove(state: TvState, last: Last | Result | undefined) {
  if (!last) return [h('p.words-by', {}, 'Norbert has left you a word'), h('p.words-none', {}, 'Every new word has to touch another one')];
  if (last.what === 'nobody') return [h('p.words-by', {}, 'Nobody'), h('p.words-none', {}, 'had a word in this round')];
  const { nick } = byId(state, last.by);
  if (last.what !== 'play') return [h('p.words-by', {}, nick), h('p.words-none', {}, last.what === 'swap' ? 'swapped some magnets' : 'said nothing at all')];
  const words = [...last.words].sort((a, b) => b.points - a.points);
  const more = words.length - MOST_WORDS;
  return [
    h('p.words-by', {}, nick, h('b.display', {}, `+${last.points}`)),
    h('div.words-made', {}, ...words.slice(0, MOST_WORDS).map((w) => h('p', {}, h('span', {}, w.word.toUpperCase()), h('small', {}, String(w.points)))), more > 0 && h('p', {}, h('small', {}, `and ${more} more`))),
  ];
}

/** What happens now, in a few words. */
function headline(state: TvState, d: WordsTv, results: Result[]): [Parameters<typeof avatar>[0] | undefined, string, string] {
  const shown = d.stage === 'shown' ? d.last!.by : d.stage === 'reveal' ? results[results.length - 1].by : d.who;
  if (shown) {
    const p = byId(state, shown);
    return [p, p.nick, { think: 'is thinking', reveal: 'had this word', shown: d.who ? 'has finished' : 'stays on the fridge', trick: 'is next' }[d.stage]];
  }
  if (d.stage === 'shown') return [undefined, 'Nobody', 'had a word'];
  const done = d.seats.filter((s) => s.done).length;
  return [undefined, 'All at Once', d.stage === 'trick' ? 'get ready' : `${done} of ${d.seats.length} are ready`];
}

const gained = (r: Result) => (r.what === 'play' ? `+${r.points}` : r.what === 'swap' ? 'swapped' : 'no word');

const play: Scene = (root, first) => {
  const d = first.view.data as WordsTv;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const door = fridgeDoor();
  const fridge = h('div.words-fridge', {}, door.el, h('i.words-cloth'));
  const round = h('div.words-round');
  const who = h('div.words-who');
  const card = h('div.words-card');
  const effect = h('div.words-effect');
  const rows = d.seats.map((s) => {
    const score = h('b.display');
    const gain = h('em');
    return { id: s.id, score, gain, el: h('div.words-row', {}, avatar(byId(first, s.id)), h('span', {}, byId(first, s.id).nick), gain, score) };
  });
  root.append(fridge, h('div.words-left', {}, round, legend()), h('div.words-side', {}, who, h('div.words-news', {}, card, effect), h('div.words-rows', {}, ...rows.map((r) => r.el))));

  const rowOf = (id: string) => rows.find((r) => r.id === id)!.el;
  const flyTo = (from: Element, to: Element, wait = 0) => setTimeout(() => root.isConnected && void fly(root, h('div.words-flying', {}, h('i.words-magnet.words-wild')), from, to, 900), wait);
  function perform({ id, from, to }: NonNullable<WordsTv['trick']>) {
    if (id === 'pass') rows.forEach((r, i) => [0, 150, 300].forEach((wait) => flyTo(r.el, rows[(i + 1) % rows.length].el, wait)));
    else if (id === 'stir') rows.forEach((r) => [0, 200].forEach((wait) => {
      flyTo(r.el, fridge, wait);
      flyTo(fridge, r.el, wait + 1100);
    }));
    else if (id === 'leftovers') rows.forEach((r, i) => flyTo(fridge, r.el, i * 150));
    else if (id === 'pity' && to) flyTo(fridge, rowOf(to));
    else if (id === 'rent' && from && to) [0, 150, 300].forEach((wait) => setTimeout(() => root.isConnected && void fly(root, h('div.words-coin.display', {}, 'P'), rowOf(from), rowOf(to), 900), wait));
    else if (id === 'cloth') replay(fridge, 'words-wiping');
  }

  let trick = 0;
  let news = '';
  let whose = '';
  return (state) => {
    const now = state.view.data as WordsTv;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    const results = now.results ?? [];
    const newest = now.stage === 'reveal' ? results[results.length - 1] : undefined;
    door.set(now.fridge, { laid: newest?.laid, fresh: now.stage === 'trick' || newest ? [] : now.last?.cells, trick: now.active?.id });
    fridge.className = `words-fridge ${now.active ? `words-is-${now.active.id}` : ''} ${fridge.classList.contains('words-wiping') ? 'words-wiping' : ''}`;
    replace(round, h('span', {}, 'Round'), h('b.display', {}, String(now.round)), h('span', {}, `of ${now.rounds}`));

    const [face, title, what] = headline(state, now, results);
    const key = `${now.stage}${now.last?.n}${now.trick?.n}${now.who}${results.length}`;
    const whoKey = `${key}${what}`;
    if (whoKey !== whose) {
      whose = whoKey;
      replace(who, face && avatar(face, newest || (now.stage === 'shown' && now.last!.what === 'play') ? 'happy' : 'idle'), h('div', {}, h('h2.display', {}, title), h('p', {}, what)));
    }
    if (key !== news) {
      news = key;
      card.classList.toggle('words-surprise', !!now.trick);
      if (now.trick) {
        const { name, text } = TRICKS[now.trick.id];
        const names = [now.trick.from, now.trick.to].flatMap((id) => (id ? [byId(state, id).nick] : []));
        replace(card, h('h3.display', {}, name), h('p', {}, text), names.length > 0 && h('p.words-names', {}, names.join(' pays ')));
      } else replace(card, ...lastMove(state, newest ?? now.last));
      if (now.stage !== 'think') replay(card, 'words-pop');
    }
    effect.hidden = !now.active || !!now.trick;
    if (now.active) replace(effect, h('b', {}, TRICKS[now.active.id].name), h('span', {}, TRICKS[now.active.id].text), h('small', {}, now.who ? `${now.active.turns} ${now.active.turns === 1 ? 'turn' : 'turns'} left` : 'this round'));
    if (now.trick && now.trick.n !== trick) {
      trick = now.trick.n;
      perform(now.trick);
    }
    now.seats.forEach((s, i) => {
      rows[i].score.textContent = String(s.score);
      const result = results.find((r) => r.by === s.id);
      rows[i].gain.textContent = result ? gained(result) : s.done ? 'ready' : '';
      rows[i].el.classList.toggle('words-turn', s.id === (now.who ?? (now.stage === 'shown' ? now.last!.by : newest?.by)));
      rows[i].el.classList.toggle('away', !byId(state, s.id).connected);
    });
  };
};

const final: Scene = (root, first) => {
  const update = finalScene(root, first);
  const { best } = first.view.data as WordsFinalTv;
  if (best) root.querySelector('.scene-title')!.after(h('div.podium-line', {}, `Best word: ${best.word.toUpperCase()}, ${best.points} points, by ${byId(first, best.by).nick}`));
  return update;
};

export const wordsScenes: Record<string, Scene> = {
  'words:intro': introScene('Words Fail Me', [
    ['Spell', 'Lay your magnets on the fridge, so that they cross a word.'],
    ['Stain', 'Jam and honey add points. Coffee and ketchup multiply the word.'],
    ['Choose', 'Play one by one, or all at once. With tricks, or without.'],
  ]),
  'words:setup': setup,
  'words:play': play,
  'words:final': final,
};
