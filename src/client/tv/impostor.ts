import type { Kind } from '../../games/impostor/pairs.ts';
import type { AnswerView, ImpostorTv, Verdict } from '../../games/impostor/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { answerParts, DROP, GLOVE, LAMP, moustacheOf } from '../lib/impostor.ts';
import { accuseBoard } from './accuse.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { inset } from './palette.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './impostor.css';

const HINTS: Record<Kind, string> = {
  word: 'This time: a few words.', finish: 'This time: finish the sentence.', number: 'This time: a number.', who: 'This time: one of you.', rate: 'This time: from 1 to 10.',
};
const VACANT: Record<Verdict, string> = { nobody: 'Nobody', tie: 'A tie', silence: 'No votes', person: '' };
const ONE_ROW = 7;
/** Where the cable of the lamp starts on the stage. */
const HOOK = [960, 0];

const data = (s: TvState) => s.view.data as ImpostorTv;
const names = (state: TvState, ids: string[]) => ids.map((id) => byId(state, id).name).join(' and ');

function sentence(text: string) {
  const [before, after] = text.split('____');
  return after === undefined ? [text] : [before, h('i.impostor-blank'), after];
}

/** The wall with its height marks. It comes with every scene, so that the scenes slide as a whole. */
const wall = () => h('div.impostor-wall', {}, h('div.impostor-marks', {}, ...[210, 200, 190, 180, 170, 160, 150].map((cm) => h('span', {}, String(cm)))), h('div.impostor-floor'));

function lamp() {
  const swing = h('div.impostor-swing', {}, h('div.impostor-cone'), h('div.impostor-lamp', { html: LAMP }));
  return {
    el: swing,
    /** Points at a place on the stage, or swings around. */
    aim(at?: [number, number]) {
      swing.classList.toggle('impostor-aimed', Boolean(at));
      swing.style.transform = at ? `rotate(${(-Math.atan2(at[0] - HOOK[0], at[1] - HOOK[1]) * 180) / Math.PI}deg)` : '';
    },
  };
}

/** The moustache moves with the face, unless it is `loose`, so that it can come off. */
function face(state: TvState, id: string, loose = false) {
  const el = avatar(byId(state, id));
  const hair = moustacheOf(state.players, id);
  if (!loose) el.querySelector('.critter')!.insertAdjacentHTML('beforeend', inset(hair, 42, 120, 116, 52));
  return h('div.impostor-face', {}, el, loose && h('i.impostor-hair', { html: hair }),
    ...[1, 2, 3].map((i) => h('i.impostor-sweat', { html: DROP, style: `--i:${i}` })));
}

/** As large as fits in a box: long words count, and so does the number of lines. */
function sizeFor(text: string, width: number, height: number, most: number) {
  const longest = Math.max(...text.split(' ').map((word) => word.length));
  return Math.round(Math.max(25, Math.min(most, width / (longest * 0.66), Math.sqrt((width * height) / (text.length * 0.8)))));
}

/** What a suspect holds: the name and the answer. */
function plate(name: string) {
  const text = h('div.impostor-text');
  const tag = h('div.impostor-tag');
  const el = h('div.impostor-plate', {}, h('b', {}, name), text, tag);
  return {
    el,
    say(state: TvState, answer: AnswerView, width: number, height: number) {
      const shown = answer.who ? byId(state, answer.who).name : answer.text!;
      const room = answer.who ? width * 0.66 : width;
      text.classList.toggle('impostor-who', Boolean(answer.who));
      text.classList.toggle('impostor-digits', /^\d+$/.test(shown));
      text.style.fontSize = `${sizeFor(shown, room, height, height * 0.72)}px`;
      replace(text, ...answerParts(answer, state.players));
      tag.textContent = answer.norbert ? 'by Norbert' : '';
    },
    note(note: string) {
      replace(text, note && h('em', {}, note));
    },
    tag,
  };
}

const lineup: Scene = (root, first) => {
  const { players } = first;
  const many = players.length > ONE_ROW;
  const columns = many ? Math.ceil(players.length / 2) : players.length;
  const width = Math.min(370, 1740 / columns - 16);
  const light = lamp();
  const sign = h('div.impostor-sign');
  const people = players.map((p) => {
    const board = plate(p.name);
    const el = h('div.impostor-person', {}, face(first, p.id), board.el);
    return { id: p.id, el, board, said: false };
  });
  const row = h('div.impostor-row', { 'data-many': many, style: `--w:${width}px;--face:${many ? 132 : Math.min(250, width * 0.88)}px` }, ...people.map((p) => p.el));
  root.append(wall(), light.el, row, sign);
  const clock = timerBadge(root);
  let shownSign = '';
  let started = false;

  const setSign = (state: TvState) => {
    const { stage, question, round, rounds, kind, lamp: lit } = data(state);
    const small = stage === 'talk' && lit ? `${byId(state, lit).name}, explain your answer!` : question ? 'The real question' : `Line-up ${round} of ${rounds}`;
    const key = `${small}${stage === 'ask'}${question}`;
    if (key === shownSign) return;
    const falls = started && question && !shownSign.endsWith(question);
    shownSign = key;
    replace(sign, h('small', {}, small), question ? h('b', { class: question.length > 44 ? 'impostor-long' : '' }, ...sentence(question))
      : h('b', {}, stage === 'ask' ? 'Answer on your phone' : 'What was the question?'), stage === 'ask' && h('span', {}, HINTS[kind]));
    sign.classList.toggle('impostor-asked', Boolean(question));
    if (falls) replay(sign, 'impostor-falls');
  };

  return (state) => {
    const { stage, answers, ready, lamp: lit } = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('impostor-untimed', !state.view.timer);
    root.dataset.stage = stage;
    setSign(state);
    for (const person of people) {
      const { id, el, board } = person;
      const answer = answers.find((a) => a.id === id);
      const isReady = ready.includes(id);
      el.classList.toggle('impostor-lit', id === lit);
      el.classList.toggle('impostor-away', !byId(state, id).connected);
      if (answer && !person.said) {
        person.said = true;
        board.say(state, answer, width - 34, many ? 66 : 112);
        if (started) replay(el, 'impostor-turns');
      } else if (!answer) board.note(isReady ? 'Ready' : stage === 'ask' ? '...' : '?');
      if (stage === 'talk') board.tag.textContent = isReady ? 'Ready' : '';
      setMood(el.querySelector<HTMLElement>('.avatar')!, stage === 'ask' && isReady ? 'happy' : stage === 'talk' && id === lit ? 'panic' : 'idle');
    }
    const target = people.find((p) => p.id === lit)?.el;
    light.aim(target && [row.offsetLeft + target.offsetLeft + target.offsetWidth / 2, row.offsetTop + target.offsetTop + target.offsetHeight * 0.4]);
    started = true;
  };
};

const vote: Scene = (root, first) => {
  const board = accuseBoard(first.players);
  const count = first.players.length;
  const title = h('h2.scene-title.display');
  root.append(wall(), title, h('div.impostor-reminder', {}, ...sentence(data(first).question!)), h('div.impostor-votes', { 'data-crowd': count > 8 ? 'ten' : count > 6 ? 'seven' : 'few' }, board.el));
  const clock = timerBadge(root);
  return (state) => {
    const { vote: votes, accused } = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('impostor-untimed', votes!.shown);
    title.textContent = votes!.shown ? 'The votes' : 'Who is the impostor?';
    board.set(votes!, accused);
  };
};

function titleOf({ stage, verdict, accused, impostors, right }: ImpostorTv) {
  if (stage === 'suspense') return verdict === 'person' ? (accused.length > 1 ? 'Are they impostors?' : 'Is this the impostor?') : verdict === 'nobody' ? 'Is everybody innocent?' : 'Nobody is arrested';
  if (stage === 'innocent') return 'A real moustache!';
  if (stage === 'none') return right ? 'Right! Nobody did it' : 'There was no impostor!';
  if (stage === 'impostor') return impostors!.length > 1 ? 'There were two!' : right ? 'Caught!' : 'The impostor got away!';
  return 'The other question';
}

const truth: Scene = (root) => {
  const light = lamp();
  const title = h('h2.scene-title.display');
  const dock = h('div.impostor-dock');
  const cards = h('div.impostor-cards');
  root.append(wall(), h('div.impostor-dark'), light.el, title, dock, cards);
  let shown = '';
  let group = '';

  const suspects = (state: TvState, ids: string[], plates: boolean) => {
    const d = data(state);
    if (group === ids.join()) return;
    group = ids.join();
    dock.dataset.count = ids.length > 6 ? 'many' : ids.length > 2 ? 'some' : String(ids.length);
    replace(dock, ...ids.map((id) => {
      const board = plate(byId(state, id).name);
      const answer = d.answers.find((a) => a.id === id);
      if (answer && plates) board.say(state, answer, 370, 110);
      return h('div.impostor-suspect', { 'data-id': id }, face(state, id, plates), plates ? board.el : h('b', {}, byId(state, id).name),
        d.stage === 'suspense' && h('i.impostor-glove', { html: GLOVE }), h('div.impostor-stamp.display'));
    }));
  };

  return (state) => {
    const d = data(state);
    if (d.stage === shown) return;
    shown = d.stage!;
    root.dataset.stage = d.stage;
    title.textContent = titleOf(d);
    const asking = d.stage === 'asking' || d.stage === 'asked';
    const early = d.stage === 'suspense' || d.stage === 'innocent';
    light.aim(asking ? [370, 500] : early ? undefined : [960, 600]);
    if (d.stage === 'suspense' && !d.accused.length) replace(dock, h('div.impostor-vacant.display', {}, VACANT[d.verdict!]));
    else suspects(state, early ? d.accused : d.stage === 'none' ? state.players.map((p) => p.id) : d.impostors!, d.stage !== 'none');
    for (const el of dock.querySelectorAll<HTMLElement>('.impostor-suspect')) {
      const caught = d.accused.includes(el.dataset.id!);
      const unmasked = Boolean(d.impostors?.length);
      el.classList.toggle('impostor-bare', unmasked);
      setMood(el.querySelector<HTMLElement>('.avatar')!, early ? 'panic' : unmasked && caught ? 'sad' : 'happy');
      const stamp = el.querySelector<HTMLElement>('.impostor-stamp')!;
      stamp.textContent = d.stage === 'innocent' ? 'Innocent' : d.stage !== 'impostor' ? '' : d.impostors!.length < 2 ? 'Impostor' : caught ? 'Caught' : 'Got away';
      stamp.classList.toggle('impostor-green', d.stage === 'innocent' || (d.stage === 'impostor' && d.impostors!.length > 1 && !caught));
    }
    if (d.stage === 'none') {
      replace(cards, h('div.impostor-same', {}, 'You all had the same question: ', h('b', {}, ...sentence(d.question!))));
      if (d.right) confetti(root, 40);
    } else if (asking) {
      root.querySelector('.confetti')?.remove();
      replace(cards, h('div.impostor-card', {}, h('small', {}, 'Everybody else was asked'), h('b', {}, ...sentence(d.question!))),
        h('div.impostor-card.impostor-odd', { class: `impostor-card impostor-odd ${d.odd ? 'impostor-open' : ''}` },
          h('small', {}, `${names(state, d.impostors!)} ${d.impostors!.length > 1 ? 'were' : 'was'} asked`), h('b', {}, ...(d.odd ? sentence(d.odd) : ['?']))));
    } else if (d.stage === 'impostor' && !d.right) confetti(root, 40);
  };
};

export const impostorScenes: Record<string, Scene> = {
  'impostor:intro': introScene('The Impostor', [
    ['Answer', 'One of you gets a different question, and does not know it.'],
    ['Explain', 'All answers go on the wall. Then comes the real question.'],
    ['Accuse', 'Who is lying? Maybe nobody. Norbert cheats sometimes.'],
  ]),
  'impostor:lineup': lineup,
  'impostor:vote': vote,
  'impostor:truth': truth,
  'impostor:scores': scoresScene('The police report'),
  'impostor:final': finalScene,
};
