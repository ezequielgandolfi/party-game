import type { CluesTv, GuessView } from '../../games/clues/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { draftParts } from '../lib/clues.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene, roundTag, scoresScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './clues.css';

const data = (s: TvState) => s.view.data as CluesTv;

const MACHINE = `<svg viewBox="0 0 620 420" aria-hidden="true">
  <g class="clues-gear" style="transform-origin:505px 92px"><circle cx="505" cy="92" r="46" fill="none" stroke="#1d1a2f" stroke-width="26" stroke-dasharray="24 12"/><circle cx="505" cy="92" r="38" fill="#f2553d"/></g>
  <path d="M170 24h190l-40 86H210z" fill="#ffc63a"/><path d="M192 24h146l-12 24H204z" fill="#1d1a2f"/>
  <rect x="50" y="104" width="520" height="236" rx="34" fill="#fff6e0"/>
  <rect x="92" y="146" width="300" height="104" rx="16" fill="#1d1a2f"/>
  <g class="clues-lamps"><circle cx="446" cy="172" r="19" fill="#f2553d"/><circle cx="504" cy="172" r="19" fill="#ffc63a"/><circle cx="446" cy="226" r="19" fill="#6fd6b0"/><circle cx="504" cy="226" r="19" fill="#5db8e8"/></g>
  <g fill="#ffc63a" font-family="Chango" font-size="58"><text class="clues-wheel" x="112" y="218">?</text><text class="clues-wheel" x="172" y="218">!</text><text class="clues-wheel" x="222" y="218">?</text><text class="clues-wheel" x="282" y="218">&amp;</text><text class="clues-wheel" x="344" y="218">?</text></g>
  <rect x="92" y="284" width="436" height="22" rx="11" fill="#1d1a2f"/>
  <g class="clues-paper"><path d="M120 295h380v96l-24-14-24 14-24-14-24 14-24-14-24 14-24-14-24 14-24-14-24 14-24-14-24 14-24-14-24 14-24-14-20 14z" fill="#ffffff"/><path d="M150 326h250M150 350h180" stroke="#1d1a2f" stroke-width="8" stroke-linecap="round" opacity=".4"/></g>
  <rect x="96" y="340" width="54" height="40" rx="8" fill="#1d1a2f"/><rect x="510" y="340" width="54" height="40" rx="8" fill="#1d1a2f"/>
</svg>`;

const choose: Scene = (root, first) => {
  const { knower, turn, turns } = data(first);
  const who = byId(first, knower!);
  root.append(roundTag(`Turn ${turn} of ${turns}`), h('div.question', {}, `${who.name} is choosing a secret`),
    h('div.clues-stage', {}, avatar(who), h('div.clues-machine', { html: MACHINE })));
  const clock = timerBadge(root);
  return (state) => clock.set(state.view.timer);
};

function guessRow(state: TvState, g: GuessView) {
  const who = byId(state, g.player);
  return h('div.clues-guess', { class: `clues-guess ${g.text === undefined ? 'right' : ''}` }, avatar(who, g.text === undefined ? 'happy' : 'idle'),
    h('b', {}, g.text ?? `${who.name} has it! +${g.points}`));
}

const play: Scene = (root, first) => {
  const { knower, category } = data(first);
  const who = byId(first, knower!);
  const status = h('div.clues-found');
  const list = h('div.clues-list');
  const draft = h('div.clues-draft');
  const feed = h('div.clues-feed');
  root.append(
    h('div.clues-head', {}, avatar(who), h('div', {}, h('div.clues-kind.display', {}, category!), h('div', {}, `${who.name} explains it`))),
    h('div.clues-sheet', {}, list, draft), status, feed);
  const clock = timerBadge(root);
  let drawn: string | undefined;
  let latest = 0;
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    status.textContent = `${d.found.length} of ${d.guessers} have it`;
    for (const s of d.sentences.slice(list.children.length)) list.append(h('div.clues-line', {}, s));
    const text = d.draft ?? '';
    if (text !== drawn) {
      drawn = text;
      replace(draft, ...(text ? draftParts(text) : d.sentences.length ? [] : ['The machine is warming up…']));
    }
    for (const g of d.guesses) if (g.id > latest) feed.append(guessRow(state, g));
    latest = Math.max(latest, ...d.guesses.map((g) => g.id));
    while (feed.children.length > 11) feed.firstChild!.remove();
  };
};

const reveal: Scene = (root, first) => {
  const d = data(first);
  const who = byId(first, d.knower!);
  root.append(
    h('div.clues-was', {}, 'The secret was'),
    h('div.reveal-card.clues-secret', {}, d.secret!),
    h('div.pickers', { class: `pickers ${d.found.length <= 4 ? 'roomy' : ''}` },
      ...d.found.map((f) => {
        const p = byId(first, f.id);
        return h('div.member', {}, avatar(p, 'happy'), h('div.nick', {}, p.name), h('div.points', {}, `+${f.points}`));
      }),
      !d.found.length && h('div.nobody', {}, 'Nobody found it')),
    h('div.author', {}, h('span', {}, 'Explained by '), avatar(who, d.knowerPoints ? 'happy' : 'sad'), h('b', {}, who.name),
      d.knowerPoints > 0 && h('div.points', {}, `+${d.knowerPoints}`)));
  if (d.found.length) confetti(root, 40);
};

export const cluesScenes: Record<string, Scene> = {
  'clues:intro': introScene('Clue Machine', [
    ['Pick', 'One of you gets a secret, and keeps very quiet about it.'],
    ['Build', 'Explain it with tiles from the machine. Only with tiles.'],
    ['Guess', 'The others type as many guesses as they like. The fastest get the most.'],
  ]),
  'clues:choose': choose,
  'clues:play': play,
  'clues:reveal': reveal,
  'clues:scores': scoresScene('The machine is counting'),
  'clues:final': finalScene,
};
