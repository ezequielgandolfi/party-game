import { QUESTIONS } from '../../games/thinking/things.ts';
import type { ThinkingView } from '../../games/thinking/view.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h } from '../lib/dom.ts';
import { introScene, recordScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './thinking.css';

export const ANSWERS = { yes: 'Yes', no: 'No', maybe: 'Depends' };
const CLOUD = `<svg viewBox="0 0 640 480" aria-hidden="true"><path d="M120 400C10 400-10 290 66 256 10 180 80 84 178 116 210 14 356 4 404 78 500 30 604 104 572 206 660 262 624 390 510 384 470 452 360 456 322 410 270 466 160 460 120 400z" fill="#fff6e0" stroke="#1d1a2f" stroke-width="10"/></svg>`;

const think: Scene = (root, first) => {
  const d = first.view.data as ThinkingView;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const word = h('div.thinking-word.display', {}, '?');
  const cloud = h('div.thinking-cloud', {}, h('i', { html: CLOUD }), word);
  const status = h('h2');
  const list = h('div.thinking-list');
  const seats = d.seats.map((s) => {
    const p = byId(first, s.id);
    const face = avatar(p);
    const note = h('div.thinking-note');
    return { id: s.id, face, note, el: h('div.thinking-seat', {}, face, h('div.nick', {}, p.nick), note) };
  });
  root.append(cloud, h('i.thinking-dot'), h('i.thinking-dot'), h('i.thinking-dot'), h('div.thinking-side', {}, status, list),
    h('div.thinking-seats', { class: `thinking-seats ${d.seats.length > 6 ? 'thinking-many' : ''}` }, ...seats.map((s) => s.el)));
  let revealed = false;
  return (state) => {
    const now = state.view.data as ThinkingView;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    status.textContent = {
      start: `Thing ${now.round + 1} of ${now.rounds}`, ask: now.asker ? `${byId(state, now.asker).nick} asks` : '', answer: `Question ${now.asked.length} of ${now.most}`,
      last: 'Last chance: what is it?', reveal: 'It was...',
    }[now.stage];
    for (const { q, answer } of now.asked.slice(list.children.length)) {
      list.append(h('div.thinking-row', {}, h('span', {}, QUESTIONS[q]), h('b', { class: `thinking-${answer}` }, ANSWERS[answer])));
    }
    if (now.thing && !revealed) {
      revealed = true;
      word.textContent = now.thing;
      word.style.fontSize = `${Math.min(96, Math.floor(610 / Math.max(...now.thing.split(' ').map((w) => w.length))))}px`;
      word.classList.add('thinking-found');
      cloud.classList.add('thinking-open');
      if (now.seats.some((s) => s.points)) confetti(root, 40);
    }
    now.seats.forEach((s, i) => {
      const { face, note, el } = seats[i];
      const good = s.solved || !!s.points;
      const over = now.stage === 'reveal';
      setMood(face, good ? 'happy' : over ? 'sad' : 'idle');
      note.textContent = over ? `+${s.points ?? 0}` : s.solved ? 'Knows it!' : s.chose ? 'Has chosen' : s.misses ? `${s.misses} wrong` : '';
      note.classList.toggle('thinking-good', good);
      el.classList.toggle('thinking-asks', now.asker === s.id);
      el.classList.toggle('away', !byId(state, s.id).connected);
    });
  };
};

export const thinkingScenes: Record<string, Scene> = {
  'thinking:intro': introScene('Norbert Is Thinking of Something', [
    ['Ask', 'In turns, choose a question. Norbert answers for everybody.'],
    ['Guess', 'Tap "I know it" at any time. The earlier, the more points.'],
    ['Careful', 'A wrong guess costs points, and you wait for the next answer.'],
  ]),
  'thinking:think': think,
  'thinking:final': recordScene('His head is empty again'),
};
