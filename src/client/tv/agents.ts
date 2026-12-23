import type { BoardTv, FinalView, TeamsView, TeamView } from '../../games/agents/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { TRAP } from './art.ts';
import { introScene } from './common.ts';
import { byId, confetti, crewMember, timerBadge, type Scene } from './scenes.ts';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function teamPanel(state: TvState, team: TeamView, i: number, ready: string[] = []) {
  return h('div.team', { 'data-side': i },
    h('div.team-name.display', {}, team.name),
    h('div.team-members', { 'data-size': team.members.length > 3 ? 'many' : 'few' }, ...team.members.map((id) => {
      const el = crewMember(byId(state, id), ready.includes(id) ? 'happy' : 'idle');
      if (id === team.chief) el.append(h('div.badge', {}, 'Chief'));
      return el;
    })));
}

const teams: Scene = (root, first) => {
  const row = h('div.teams');
  const hint = h('div.vote-count');
  root.append(h('h2.scene-title.display', {}, 'Pick your team'), row, hint);
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    clock.set(state.view.timer);
    const d = state.view.data as TeamsView;
    const key = JSON.stringify([d.teams, d.ready]);
    if (key === shown) return;
    shown = key;
    replace(row, ...d.teams.map((t, i) => teamPanel(state, t, i, d.ready)));
    hint.textContent = d.valid ? 'Each team needs a chief, who gives the clues' : 'Each team needs at least 2 players';
  };
};

function status(state: TvState, d: BoardTv): (Node | string)[] {
  const team = d.teams[d.turn];
  if (d.phase === 'over') {
    const title = d.mode === 'versus' ? `${d.teams[d.winner as 0 | 1].name} wins!` : d.winner === 0 ? 'Mission complete!' : 'Mission failed';
    return [h('div.clue-word.display', {}, title), h('div', {}, d.trapped ? 'Somebody touched the trap' : ' ')];
  }
  if (d.phase === 'clue' || !d.clue) {
    const chief = byId(state, team.chief!);
    return [h('div.clue-wait', {}, avatar(chief), h('span', {}, h('b', {}, `${chief.nick} (${chief.name})`), ' is thinking of a clue'))];
  }
  return [h('div.clue-word.display', { 'data-size': d.clue.text.length > 10 ? 'long' : 'short' }, `${d.clue.text} ${d.clue.count}`),
    h('div', {}, `${d.mode === 'versus' ? `${team.name}: ` : ''}${plural(d.guessesLeft, 'guess').replace('guesss', 'guesses')} left`)];
}

const board: Scene = (root, first) => {
  const d = first.view.data as BoardTv;
  const top = h('div.agents-top');
  const counters = d.teams.map((t, i) => h('div.counter', { 'data-side': i }, h('b.display'), h('span', {}, d.mode === 'versus' ? t.name : 'words left')));
  const middle = h('div.clue');
  const clues = h('div.counter', { 'data-side': 'clues' }, h('b.display'), h('span', {}, 'clues left'));
  top.append(counters[0], middle, counters[1] ?? clues);
  const cards = d.cards.map((c, i) => {
    const votes = h('div.card-votes');
    const el = h('div.card', { style: `--i:${i}` }, h('span', {}, c.word), votes);
    return { el, votes };
  });
  const passing = h('div.passing');
  root.append(top, h('div.cards', { 'data-columns': d.columns }, ...cards.map((c) => c.el)), passing);
  if (d.boards > 1) root.append(h('div.mission-tag', {}, `Mission ${d.board} of ${d.boards}`));
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    const now = state.view.data as BoardTv;
    clock.set(state.view.timer);
    root.classList.toggle('no-timer', !state.view.timer);
    counters.forEach((c, i) => {
      c.firstChild!.textContent = String(now.teams[i].left);
      c.classList.toggle('active', now.phase !== 'over' && now.turn === i);
    });
    clues.firstChild!.textContent = String(Math.max(0, now.cluesLeft));
    const key = JSON.stringify([now.phase, now.turn, now.clue, now.guessesLeft]);
    if (key !== shown) {
      shown = key;
      replace(middle, ...status(state, now));
    }
    now.cards.forEach((c, i) => {
      const { el, votes } = cards[i];
      if (c.side !== undefined && el.dataset.side === undefined) {
        el.dataset.side = String(c.side);
        if (c.side === 'trap') el.append(h('div.trap', { html: TRAP }));
        if (c.revealed) replay(el, 'flip');
      }
      el.classList.toggle('closed', c.side !== undefined && !c.revealed);
      el.classList.toggle('locking', now.locking === i);
      if (votes.dataset.key === c.votes.join()) return;
      votes.dataset.key = c.votes.join();
      replace(votes, ...c.votes.map((id) => avatar(byId(state, id), 'happy')));
    });
    passing.classList.toggle('locking', now.locking === -1);
    replace(passing, ...(now.passing.length ? ['Stop here? ', ...now.passing.map((id) => avatar(byId(state, id)))] : []));
  };
};

const final: Scene = (root, first) => {
  const d = first.view.data as FinalView;
  if (d.mode === 'versus') {
    const winner = d.winner as 0 | 1;
    root.append(h('h2.game-title.display', {}, `${d.teams[winner].name} wins!`), h('div.teams.single', {}, teamPanel(first, d.teams[winner], winner, d.teams[winner].members)));
    confetti(root);
    return;
  }
  const title = d.won === d.boards ? 'Perfect agents!' : d.won ? 'Not bad, agents' : 'Fired, all of you';
  root.append(h('h2.game-title.display', {}, title),
    h('div.rating.missions', {}, ...Array.from({ length: d.boards }, (_, i) => h('span', { class: i < d.won ? 'on' : '', style: `--i:${i}` }, '★'))),
    h('div.vote-count', {}, `${plural(d.won, 'mission')} of ${d.boards} completed`),
    h('div.pickers.roomy', {}, ...first.players.map((p) => crewMember(p, d.won ? 'happy' : 'sad'))));
  if (d.won) confetti(root);
};

const intro: Scene = (root, first, ...rest) => {
  const coop = (first.view.data as FinalView).mode === 'coop';
  const scene = introScene('Secret Agents', [
    ['Hint', 'The chief sees which words are yours, and gives one word and a number.'],
    ['Guess', coop ? 'Point at words on your phones, and agree before the time is up.' : 'The team points at words on their phones, and has to agree.'],
    ['Beware', coop ? 'Find all words with only 4 clues. The trap ends the mission.' : 'Find your words before the others do. The trap loses the game.'],
  ]);
  return scene(root, first, ...rest);
};

export const agentsScenes: Record<string, Scene> = {
  'agents:intro': intro,
  'agents:teams': teams,
  'agents:board': board,
  'agents:final': final,
};
