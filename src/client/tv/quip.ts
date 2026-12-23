import type { AnswerView, PromptView, QuipTv } from '../../games/quip/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { ACTORS, BURST, DUELLISTS, SOLO, STRANGER, THEATRE, VALANCE } from '../lib/quip.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './quip.css';

const data = (s: TvState) => s.view.data as QuipTv;
const art = (cls: string, html: string) => h(`div.${cls}`, { html });
const sizeOf = (text: string, small: number, tiny: number) =>
  (text.length > tiny ? 'tiny' : text.length > small ? 'small' : 'big');

function sentence(text: string) {
  const [before, after] = text.split('____');
  return after === undefined ? [text] : [before, h('span.quip-blank'), after];
}

/** The stage with its curtain and the board above it. Returns the place for what happens on it. */
function theatre(root: HTMLElement, state: TvState, board: (Node | string)[], size: string) {
  const d = data(state);
  const play = h('div.quip-play');
  root.append(art('quip-theatre', THEATRE), h('div.quip-beam.left'), h('div.quip-beam.right'),
    h('div.quip-curtain.left'), h('div.quip-curtain.right'),
    art('quip-valance', VALANCE), h('div.quip-board', {}, h('div.quip-text', { 'data-size': size }, h('span', {}, ...board))),
    h('div.quip-tag', {}, h('b.display', {}, d.last ? 'Final' : `Round ${d.act}`),
      !d.last && d.kind === 'duel' && d.stage && `Battle ${d.number} of ${d.of}`,
      d.multiplier > 1 && h('span', {}, 'Double points')), play);
  return play;
}

function feature(prompt: PromptView | undefined) {
  if (prompt?.letters) {
    return h('div.quip-letters', {}, ...[...prompt.letters].map((l, i) => h('div.display', { style: `--i:${i}` }, l)));
  }
  if (prompt?.panels) {
    return h('div.quip-strip', {}, ...prompt.panels.map(({ who, says }, i) =>
      h('div.quip-panel', { class: `quip-panel ${who === prompt.panels![0].who ? '' : 'turned'}`, style: `--i:${i}` },
        art('quip-actor', ACTORS[who]),
        h('div.quip-says', { class: `quip-says ${says ? '' : 'yours display'}` }, says || '?'))));
  }
  if (prompt?.final === 'three') {
    return h('div.quip-three', {}, ...[1, 2, 3].map((n) =>
      h('div', { style: `--i:${n}` }, h('b.display', {}, String(n)), h('i'), h('i'))));
  }
  return art('quip-emblem', prompt ? SOLO : DUELLISTS);
}

const write: Scene = (root, first) => {
  const d0 = data(first);
  const text = d0.prompt?.text
    ?? (d0.each > 1 ? 'Two prompts are on your phone. Be funny.' : 'One prompt is on your phone. Be funny.');
  const play = theatre(root, first, sentence(text), sizeOf(text, 34, 62));
  const members = first.players.map((p) => {
    const face = avatar(p);
    const pips = Array.from({ length: d0.each }, () => h('i'));
    return { id: p.id, face, pips, el: h('div.quip-writer', {}, face, h('b', {}, p.name), h('div.quip-pips', {}, ...pips)) };
  });
  play.append(feature(d0.prompt),
    h('div.quip-writers', { 'data-crowd': first.players.length > 7 }, ...members.map((m) => m.el)));
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    for (const { id, face, pips, el } of members) {
      const { count } = data(state).sent.find((s) => s.id === id)!;
      pips.forEach((pip, i) => pip.classList.toggle('on', i < count));
      setMood(face, count === d0.each ? 'happy' : 'idle');
      el.classList.toggle('away', !byId(state, id).connected);
    }
  };
};

/** Half a percent goes to the winner, so both together are 100. */
const percent = (votes: number, all: number) => `${all && Math[2 * votes > all ? 'round' : 'floor']((100 * votes) / all)}%`;

/** Fills in what is known about one answer, only when that changes. */
function answerCard(state: TvState, a: AnswerView, duel: boolean, crowd: boolean) {
  const votes = h('div.quip-votes');
  const who = h('div.quip-who', {}, art('quip-stranger', STRANGER));
  const size = duel ? sizeOf(a.text, 22, 40) : sizeOf(a.text, 26, 48);
  const card = h('div.quip-card', { 'data-size': size }, h('span', {}, a.text));
  const el = h('div.quip-answer', { class: `quip-answer ${duel ? 'side' : crowd ? 'row' : 'tile'}` }, card, votes, who);
  let shown = '';
  return {
    el,
    update(next: AnswerView, stage: QuipTv['stage'], all: number) {
      const key = `${stage}${next.gold}${next.silver}`;
      if (key === shown) return;
      shown = key;
      const counted = stage === 'count' || stage === 'slam' || stage === 'result';
      el.classList.toggle('won', !!next.won);
      el.classList.toggle('lost', stage === 'result' && !next.won);
      if (counted && !votes.childElementCount) {
        const face = (id: string, i: number, medal: string) => {
          const chip = avatar(byId(state, id), 'happy');
          chip.classList.add('quip-vote', medal);
          chip.style.animationDelay = `${0.25 + i * 0.18}s`;
          return chip;
        };
        const total = (medal: string, count: number) =>
          count > 0 && h('div.quip-total', { class: `quip-total ${medal}` }, h('i'), `x${count}`);
        if (crowd) replace(votes, total('gold', next.gold.length), total('silver', next.silver.length));
        else {
          replace(votes, ...next.gold.map((id, i) => face(id, i, duel ? 'vote' : 'gold')),
            ...next.silver.map((id, i) => face(id, next.gold.length + i, 'silver')));
          if (duel) votes.prepend(h('b.quip-share.display', {}, percent(next.gold.length, all)));
        }
      }
      if (stage !== 'result') return;
      const p = byId(state, next.author!);
      replace(who, avatar(p, next.won ? 'happy' : 'sad'),
        h('div.quip-name', {}, h('b', {}, p.name), next.borrowed && h('small', {}, crowd ? 'Norbert' : 'Written by Norbert')),
        h('div.points', {}, `+${next.points}`));
    },
  };
}

function caption(d: QuipTv) {
  switch (d.stage) {
    case 'vote': return 'Vote on your phone';
    case 'count': return 'Counting...';
    case 'result': return d.outcome === 'tie' ? 'A tie!' : d.outcome === 'nobody' ? 'No votes' : '';
    default: return '';
  }
}

const battle: Scene = (root, first) => {
  const d0 = data(first);
  const duel = d0.kind === 'duel';
  const text = d0.prompt!.text;
  const play = theatre(root, first, sentence(text), sizeOf(text, 34, 62));
  root.append(art('quip-emblem', duel ? DUELLISTS : SOLO));
  const count = duel ? 0 : first.players.length;
  const layout = count > 6 ? 'crowd' : ({ 6: 'some', 5: 'five', 4: 'four' } as Record<number, string>)[count] ?? 'three';
  const grid = h(duel ? 'div.quip-duel' : 'div.quip-group', { 'data-count': duel ? undefined : layout, style: `--rows:${Math.ceil(count / 2)}` });
  play.append(grid);
  const vs = h('div.quip-vs.display', {}, 'VS');
  const status = h('b');
  const heads = h('div.quip-heads');
  root.append(h('div.quip-audience', {}, status, heads));
  const clock = timerBadge(root);
  const cards = new Map<number, ReturnType<typeof answerCard>>();
  let stage = '';
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    root.classList.toggle('open', d.stage !== 'prompt');
    for (const a of d.answers) {
      if (!cards.has(a.id)) {
        const card = answerCard(state, a, duel, count > 6);
        cards.set(a.id, card);
        grid.append(card.el);
        if (duel && cards.size === 2) grid.append(vs);
        grid.dataset.sides = String(d.answers.length);
      }
      cards.get(a.id)!.update(a, d.stage, d.answers.reduce((sum, o) => sum + o.gold.length, 0));
    }
    if (d.answers.length > 2) vs.remove();
    status.textContent = caption(d);
    if (d.stage === 'vote') {
      if (!heads.childElementCount) {
        for (const id of d.voters) heads.append(h('div', { 'data-id': id }, avatar(byId(state, id))));
      }
      for (const el of heads.children as unknown as HTMLElement[]) {
        el.classList.toggle('done', d.done.includes(el.dataset.id!));
        el.classList.toggle('away', !byId(state, el.dataset.id!).connected);
      }
    } else replace(heads);
    if (d.stage === stage) return;
    stage = d.stage!;
    if (stage === 'slam') {
      root.classList.add('quake');
      root.append(h('div.quip-slam', {}, art('quip-burst', BURST), h('div.display', {}, 'Quip', h('br'), 'Slam!')));
    } else root.querySelector('.quip-slam')?.remove();
    if (stage === 'result' && d.outcome !== 'nobody') confetti(root, d.outcome === 'slam' ? 90 : 35);
  };
};

export const quipScenes: Record<string, Scene> = {
  'quip:intro': introScene('Quip Battle', [
    ['Write', 'Your phone has a prompt. Finish it with something short and funny.'],
    ['Vote', 'The answers meet on the stage, without names. Vote for the best one.'],
    ['Slam', 'Win every vote for a Quip Slam. The second round and the final count double.'],
  ]),
  'quip:write': write,
  'quip:battle': battle,
  'quip:scores': scoresScene('The box office'),
  'quip:final': finalScene,
};
