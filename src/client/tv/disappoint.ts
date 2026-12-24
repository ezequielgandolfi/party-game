import { PRIZES, SAFE_STEPS, type DisappointSeat, type DisappointView } from '../../games/disappoint/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { HELP_ART } from '../lib/disappoint.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene, recordScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './disappoint.css';

const statusOf = (s: DisappointSeat, end: boolean) => {
  if (end) return `+${s.prize}`;
  if (s.state === 'climbing') return s.done ? 'Ready' : '';
  return { stopped: `Kept ${s.prize}`, fallen: `Fell to ${s.prize}`, top: 'At the top!' }[s.state];
};
/** Whoever falls stays on the last safe step. */
const rungOf = (s: DisappointSeat) => (s.state === 'fallen' ? Math.max(0, ...SAFE_STEPS.filter((x) => x <= s.step)) : s.step);

const quiz: Scene = (root, first) => {
  const d = first.view.data as DisappointView;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const face = (state: TvState, id: string) => avatar(byId(state, id));
  const title = h('div.disappoint-title');
  const question = h('div.disappoint-question');
  const options = h('div.disappoint-options');
  const floor = h('div.disappoint-faces');
  const rungs = PRIZES.map((prize, i) => {
    const faces = h('div.disappoint-faces');
    return { faces, el: h('div', { class: `disappoint-rung ${SAFE_STEPS.includes(i + 1) ? 'disappoint-safe' : ''}` }, h('b.display', {}, String(prize)), faces) };
  });
  const seats = d.seats.map((s) => {
    const p = byId(first, s.id);
    const el = { face: avatar(p), note: h('div.disappoint-note'), helps: h('div.disappoint-helps') };
    return { ...el, el: h('div.disappoint-seat', {}, el.face, el.helps, h('div.nick', {}, p.nick), el.note) };
  });
  root.append(title, question, options, h('div.disappoint-ladder', {}, ...rungs.slice().reverse().map((r) => r.el), h('div.disappoint-rung.disappoint-floor', {}, h('b', {}, 'Floor'), floor)),
    h('div.disappoint-seats', { class: `disappoint-seats ${d.seats.length > 6 ? 'disappoint-many' : ''}` }, ...seats.map((s) => s.el)));
  let asked = '';
  let placed = '';
  return (state) => {
    const now = state.view.data as DisappointView;
    const end = now.stage === 'end';
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    title.textContent = end ? `Ladder ${now.ladder + 1} of ${now.ladders}` : `Ladder ${now.ladder + 1} of ${now.ladders} · For ${PRIZES[now.step]} points`;
    root.classList.toggle('disappoint-end', end);
    if (now.question !== asked) {
      asked = now.question;
      question.textContent = asked;
      question.classList.toggle('disappoint-long', asked.length > 62);
      replace(options, ...now.options.map((text, i) => h('div.disappoint-option', { style: `--i:${i}` }, h('span', {}, text), h('div.disappoint-faces'))));
    }
    if (end) question.textContent = now.ladder + 1 < now.ladders ? 'Everybody down. Once more from the floor.' : 'That was the last ladder.';
    now.options.forEach((_, i) => {
      const el = options.children[i] as HTMLElement;
      const pickers = now.right === undefined ? [] : now.seats.filter((s) => s.choice === i);
      el.classList.toggle('disappoint-right', now.right === i);
      el.classList.toggle('disappoint-wrong', now.right !== undefined && now.right !== i);
      if (el.lastElementChild!.children.length !== pickers.length) replace(el.lastElementChild!, ...pickers.map((s) => face(state, s.id)));
    });
    const where = now.seats.map((s) => `${rungOf(s)}${s.state}`).join();
    if (where !== placed) {
      placed = where;
      [floor, ...rungs.map((r) => r.faces)].forEach((box, i) => replace(box, ...now.seats.filter((s) => rungOf(s) === i).map((s) => {
        const el = face(state, s.id);
        setMood(el, s.state === 'fallen' ? 'sad' : s.state === 'top' ? 'happy' : 'idle');
        el.classList.toggle('disappoint-out', s.state === 'stopped' || s.state === 'fallen');
        return el;
      })));
    }
    rungs.forEach((r, i) => r.el.classList.toggle('disappoint-now', !end && i === now.step));
    now.seats.forEach((s, i) => {
      const seat = seats[i];
      seat.note.textContent = statusOf(s, end);
      seat.note.className = `disappoint-note disappoint-${s.state}`;
      setMood(seat.face, now.right === undefined ? (s.done ? 'happy' : 'idle') : s.choice === now.right ? 'happy' : 'sad');
      if (seat.helps.children.length !== s.helps.length) replace(seat.helps, ...s.helps.map((k) => h('i', { html: HELP_ART[k] })));
      seat.el.classList.toggle('away', !byId(state, s.id).connected);
    });
  };
};

export const disappointScenes: Record<string, Scene> = {
  'disappoint:intro': introScene('Who Wants to Disappoint Norbert?', [
    ['Climb', 'Every right answer takes you one step up the ladder.'],
    ['Or stop', 'A wrong answer, and you fall. Stop before that, and you keep it all.'],
    ['Get help', 'You have three helps. They are honest, but not very clever.'],
  ]),
  'disappoint:quiz': quiz,
  'disappoint:final': recordScene('Norbert is not even angry'),
};
