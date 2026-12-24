import type { PublicPlayer, TvState } from '../../shared/protocol.ts';
import { avatar, type Mood } from '../lib/avatar.ts';
import { Clock } from '../lib/clock.ts';
import { h } from '../lib/dom.ts';
import * as audio from './audio.ts';

/** Builds a screen inside `root` and returns the function that refreshes it. */
export type Scene = (root: HTMLElement, state: TvState) => ((state: TvState) => void) | void;

/** Set `listener` while building a scene to get what the game sends with `ctx.stream`. The next scene clears it. */
export const stream: { listener?: (data: any) => void } = {};

export const byId = (state: TvState, id: string): PublicPlayer => state.players.find((p) => p.id === id)!;

export const crewMember = (p: PublicPlayer, mood?: Mood) =>
  h('div.member', { 'data-id': p.id }, avatar(p, mood), h('div.nick', {}, p.nick), h('div.real', {}, p.name));

export const logo = () => h('h1.logo.display', {}, h('span', {}, "Gandolfi's"), h('span', {}, 'Game Night'));

/** A pie-shaped countdown that ticks through the last ten seconds. */
export function timerBadge(root: HTMLElement) {
  const label = h('div.timer-num.display');
  const badge = h('div.timer', {}, label);
  root.append(badge);
  let lastBeat = -1;
  return new Clock(badge, (left) => {
    const seconds = Math.ceil(left / 1000);
    label.textContent = String(seconds);
    badge.classList.toggle('hot', seconds <= 10);
    badge.classList.toggle('long', seconds > 99);
    if (left <= 0 || seconds > 10) return;
    const beat = seconds <= 5 ? Math.ceil(left / 500) : seconds * 2;
    if (beat === lastBeat) return;
    lastBeat = beat;
    audio.sfx(beat % 2 || (seconds > 5 && seconds % 2) ? 'tock' : 'tick');
  });
}

export function statusRow(state: TvState) {
  const row = h('div.status-row');
  row.style.setProperty('--n', String(Math.max(6, state.players.length)));
  const members = state.players.map((p) => ({ id: p.id, el: crewMember(p) }));
  row.append(...members.map((m) => m.el));
  return {
    row,
    update(next: TvState, done: string[]) {
      for (const { id, el } of members) {
        const isDone = done.includes(id);
        el.classList.toggle('done', isDone);
        el.classList.toggle('away', !byId(next, id).connected);
        (el.firstChild as HTMLElement).dataset.mood = isDone ? 'happy' : 'idle';
      }
    },
  };
}

export function confetti(root: HTMLElement, count = 60) {
  const colors = ['#f2553d', '#ffc63a', '#3fc7a0', '#5cb8ff', '#ff8fb8', '#fff6e0'];
  const box = h('div.confetti');
  for (let i = 0; i < count; i++) {
    const rand = Math.random;
    box.append(
      h('i', {
        style:
          `left:${rand() * 100}%;background:${colors[i % colors.length]};width:${14 + rand() * 16}px;` +
          `animation-duration:${2.4 + rand() * 2.6}s;animation-delay:${-rand() * 4}s`,
      }),
    );
  }
  root.append(box);
}

export function voteCount() {
  const el = h('div.vote-count');
  return { el, set: (done: number, all: number) => void (el.textContent = `${done} of ${all} have chosen`) };
}
