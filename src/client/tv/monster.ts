import type { ClockTv, DoorsTv, Fate, MashTv, MemoryTv, MonsterTv, MoustacheTv, SneakTv } from '../../games/monster/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { setMood, type Mood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { picture } from '../lib/drawing.ts';
import { MONSTER } from '../lib/monster.ts';
import * as audio from './audio.ts';
import { CASTLE, DOOR } from './art.ts';
import { introScene, roundTag } from './common.ts';
import { byId, confetti, crewMember, timerBadge, type Scene } from './scenes.ts';

const view = (state: TvState) => state.view.data as MonsterTv;
const monster = (state = 'open') => h('div.monster', { html: MONSTER, 'data-eyes': state });
const moodOf = (el: HTMLElement, mood: Mood) => setMood(el.querySelector('.avatar') as HTMLElement, mood);

function face(state: TvState, id: string, mood?: Mood) {
  const el = crewMember(byId(state, id), mood);
  el.classList.toggle('ghost', Boolean(view(state).crew.find((c) => c.id === id)?.ghost));
  return el;
}

/** Everybody with their coins, at the bottom of the screen. */
function crewRow(root: HTMLElement, first: TvState) {
  const members = view(first).crew.map(({ id }) => {
    const coins = h('div.coins');
    const el = face(first, id);
    el.append(coins);
    return { id, el, coins };
  });
  root.append(h('div.status-row.crew-row', { style: `--n:${Math.max(6, members.length)}` }, ...members.map((m) => m.el)));
  return (state: TvState) => {
    const { crew, done } = view(state);
    for (const { id, el, coins } of members) {
      const c = crew.find((x) => x.id === id)!;
      coins.textContent = String(c.coins);
      el.classList.toggle('ghost', c.ghost);
      el.classList.toggle('done', done.includes(id) || !state.view.timer);
      el.classList.toggle('away', !byId(state, id).connected);
      moodOf(el, done.includes(id) ? 'happy' : 'idle');
    }
  };
}

const question: Scene = (root, first) => {
  const d = view(first);
  root.append(roundTag(`Question ${d.round} of ${d.rounds}, for ${d.prize} coins`));
  const panels = d.questions.map((q) => {
    const options = q.options.map((o, i) => h('div.option', { style: `--i:${i}` }, h('span', {}, o), h('div.picks')));
    const names = q.players.map((id) => byId(first, id).name).join(', ');
    const el = h('div.trivia', {}, names && h('div.for', {}, `For ${names}`), h('div.question', { 'data-size': q.text.length > 60 ? 'long' : 'short' }, q.text),
      h('div.options', { 'data-count': 'few' }, ...options));
    return { el, options };
  });
  root.append(h('div.trivias', { 'data-panels': panels.length }, ...panels.map((p) => p.el)));
  const row = crewRow(root, first);
  const clock = timerBadge(root);
  let shown = false;
  return (state) => {
    clock.set(state.view.timer);
    root.classList.toggle('no-timer', !state.view.timer);
    row(state);
    view(state).questions.forEach((q, n) => {
      if (q.right === undefined || shown) return;
      panels[n].options.forEach((el, i) => {
        el.classList.add(i === q.right ? 'right' : 'wrong');
        replace(el.lastElementChild!, ...q.picks[i].map((id) => face(state, id, i === q.right ? 'happy' : 'sad')));
      });
    });
    shown = view(state).questions[0].right !== undefined;
  };
};

const explain: Scene = (root, first) => {
  const d = view(first);
  const { title, rules, players } = d.minigame!;
  root.append(h('h2.game-title.display', {}, title), h('p.rules', {}, rules), monster(),
    h('div.pickers.victims', { 'data-count': players.length > 5 ? 'many' : 'few' }, ...players.map((id) => face(first, id, 'panic'))));
};

/** The frame of every minigame: its title, a clock, and what the game itself draws. */
const minigame = <T>(build: (root: HTMLElement, state: TvState, data: T) => ((data: T, state: TvState) => void) | void): Scene => (root, first) => {
  root.append(h('h2.scene-title.display', {}, view(first).minigame!.title));
  const update = build(root, first, view(first).minigame!.data);
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    root.classList.toggle('no-timer', !state.view.timer);
    update?.(view(state).minigame!.data, state);
  };
};

const crowd = (lanes: unknown[]) => (lanes.length > 5 ? 'many' : 'few');
const lane = (state: TvState, id: string, ...rest: HTMLElement[]) => h('div.lane', {}, face(state, id), ...rest);

const PAD_SOUNDS = ['pop', 'tick', 'submit', 'tock'] as const;
const memory = minigame<MemoryTv>((root, first, d) => {
  const pads = [0, 1, 2, 3].map((i) => h('div.pad', { 'data-pad': i }));
  const hint = h('div.vote-count');
  root.append(h('div.pads', {}, ...pads), hint);
  const members = d.progress.map((p) => {
    const dots = h('div.dots', {}, ...Array.from({ length: p.of }, () => h('i')));
    const el = face(first, p.id);
    el.append(dots);
    return { el, dots };
  });
  root.append(h('div.status-row.crew-row', { style: `--n:${Math.max(6, members.length)}` }, ...members.map((m) => m.el)));
  // The view may arrive again while the colours play, so they start only once.
  d.sequence.forEach((pad, i) => setTimeout(() => {
    if (!root.isConnected) return;
    replay(pads[pad], 'flash');
    audio.sfx(PAD_SOUNDS[pad]);
  }, 900 + i * d.stepMs));
  return (now, state) => {
    hint.textContent = view(state).minigame!.stage === 'show' ? 'Watch carefully' : 'Now repeat it on your phones';
    now.progress.forEach((p, i) => {
      const { el, dots } = members[i];
      el.classList.add('done');
      moodOf(el, p.out ? 'sad' : p.step >= p.of ? 'happy' : 'idle');
      el.classList.toggle('failed', p.out);
      [...dots.children].forEach((dot, n) => dot.classList.toggle('on', n < p.step));
    });
  };
});

const doors = minigame<DoorsTv>((root, _first, d) => {
  const items = Array.from({ length: d.doors }, (_, i) => {
    const inside = h('div.inside');
    const queue = h('div.queue');
    return { el: h('div.door', {}, inside, h('div', { html: DOOR }), h('b.display', {}, String(i + 1)), queue), inside, queue };
  });
  const hint = h('div.vote-count');
  root.append(h('div.doors', {}, ...items.map((i) => i.el)), hint);
  let shown = '';
  return (now, state) => {
    const { stage, players } = view(state).minigame!;
    hint.textContent = stage === 'choose' && players.length < state.players.length ? 'Whoever answered well decides where the monster hides' : '';
    const key = JSON.stringify([now.picks, now.trapped]);
    if (key === shown) return;
    shown = key;
    items.forEach((item, i) => {
      const trapped = now.trapped.includes(i);
      const open = now.trapped.length > 0;
      item.el.classList.toggle('open', open);
      if (trapped) replace(item.inside, monster());
      replace(item.queue, ...now.picks[i].map((id) => face(state, id, !open ? 'panic' : trapped ? 'sad' : 'happy')));
    });
  };
});

const mash = minigame<MashTv>((root, first, d) => {
  const lanes = d.progress.map((p) => {
    const fill = h('div.fill');
    return { fill, el: lane(first, p.id, h('div.track', {}, fill)) };
  });
  root.append(h('div.lanes.short', { style: `--rows:${Math.max(3, lanes.length)}`, 'data-count': crowd(lanes) }, ...lanes.map((l) => l.el)), monster());
  return (now) => now.progress.forEach((p, i) => {
    lanes[i].fill.style.transform = `scaleX(${p.part})`;
    moodOf(lanes[i].el, p.part >= 1 ? 'happy' : 'panic');
  });
});

const moustache = minigame<MoustacheTv>((root) => {
  const wall = h('div.moustaches');
  const hint = h('div.vote-count');
  root.append(wall, hint);
  let shown = '';
  return (now, state) => {
    const { stage } = view(state).minigame!;
    if (stage === shown) return;
    shown = stage;
    if (stage === 'draw') {
      replace(wall, monster());
      hint.textContent = 'It wants a moustache. Draw one on your phone.';
      return;
    }
    hint.textContent = stage === 'judge' ? 'Vote for the best moustache' : '';
    const size = now.drawings.length > 5 ? 290 : now.drawings.length > 3 ? 330 : 440;
    replace(wall, ...now.drawings.map((d) => {
      const votes = now.votes?.[d.id];
      return h('div.portrait', { style: `width:${size}px` },
        h('div.canvas', { style: `height:${size}px` }, monster(), picture(d.strokes, size, stage === 'judge')),
        h('b', {}, stage === 'judge' ? ' ' : byId(state, d.id).name),
        h('div.queue', {}, ...(votes ?? []).map((id) => face(state, id, 'happy'))));
    }));
  };
});

const VISIBLE_MS = 3000;
const clockGame = minigame<ClockTv>((root, first, d) => {
  const digits = h('div.digits.display');
  root.append(digits, h('div.vote-count', {}, `Stop it at ${d.target / 1000} seconds`));
  const members = view(first).minigame!.players.map((id) => ({ id, el: face(first, id) }));
  root.append(h('div.status-row.crew-row', { style: `--n:${Math.max(6, members.length)}` }, ...members.map((m) => m.el)));
  const start = performance.now() - d.running;
  const frame = (now: number) => {
    const ms = now - start;
    digits.textContent = ms < VISIBLE_MS ? (Math.max(0, ms) / 1000).toFixed(1) : '?.?';
    if (ms < VISIBLE_MS) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  root.classList.add('blind');
  return (now) => {
    for (const { id, el } of members) {
      el.classList.toggle('done', now.stopped.includes(id));
      moodOf(el, now.stopped.includes(id) ? 'happy' : 'idle');
    }
  };
});

const sneak = minigame<SneakTv>((root, first, d) => {
  const beast = monster('shut');
  const word = h('div.eyes-word.display');
  const lanes = d.runners.map((r) => {
    const el = lane(first, r.id);
    return { el, walker: el.firstElementChild as HTMLElement };
  });
  root.append(h('div.lanes.sneak', { style: `--rows:${Math.max(3, lanes.length)}`, 'data-count': crowd(lanes) }, ...lanes.map((l) => l.el)), beast, word);
  return (now) => {
    beast.dataset.eyes = now.eyes;
    word.textContent = { shut: 'Zzz', stirring: 'Hm?', open: 'Stop!' }[now.eyes];
    word.dataset.eyes = now.eyes;
    now.runners.forEach((r, i) => {
      const { el, walker } = lanes[i];
      walker.style.left = `${r.part * 100}%`;
      el.classList.toggle('failed', r.out);
      moodOf(el, r.out ? 'sad' : r.part >= 1 ? 'happy' : r.moving ? 'panic' : 'idle');
    });
  };
});

const FATES: Record<Fate, string> = { survived: 'Survived', eaten: 'Eaten', revived: 'Back to life', 'still-ghost': 'Still a ghost' };
const verdict: Scene = (root, first) => {
  const d = view(first);
  const eaten = d.verdict.some((v) => v.fate === 'eaten');
  const good = (fate: Fate) => fate === 'survived' || fate === 'revived';
  const beast = monster(eaten ? 'open' : 'shut');
  if (eaten) beast.classList.add('chewing');
  root.append(h('h2.scene-title.display', {}, eaten ? 'Dinner is served' : d.verdict.every((v) => good(v.fate)) ? 'No dinner tonight' : 'Nothing left to eat'), beast,
    h('div.pickers.fates', { 'data-count': d.verdict.length > 5 ? 'many' : 'few' }, ...d.verdict.map((v, i) => {
      const el = face(first, v.id, good(v.fate) ? 'happy' : 'sad');
      el.append(h('div.fate', { 'data-good': good(v.fate), style: `--i:${i}` }, FATES[v.fate]), v.note ? h('div.note', {}, v.note) : '');
      return el;
    })));
  crewRow(root, first)(first);
};

/** The track of the final chase. The monster is a wall that covers all the lanes. */
const chase: Scene = (root, first) => {
  const d = view(first).chase!;
  const warning = first.view.scene === 'warning';
  root.append(h('h2.scene-title.display', {}, 'Run!'));
  const beast = monster();
  beast.classList.add('beast');
  const lanes = d.runners.map((r) => {
    const el = lane(first, r.id);
    return { el, walker: el.firstElementChild as HTMLElement };
  });
  root.append(h('div.lanes.race', { style: `--rows:${Math.max(3, lanes.length)};--steps:${d.steps}`, 'data-count': crowd(lanes) },
    ...lanes.map((l) => l.el), beast, h('div.exit', { html: DOOR })));
  if (warning) root.append(h('div.vote-count', {}, 'Coins give you a head start. Solve puzzles on your phone to run. First one out wins.'));
  const clock = timerBadge(root);
  const part = (step: number) => `${Math.max(-0.1, step / d.steps) * 100}%`;
  return (state) => {
    clock.set(state.view.timer);
    root.classList.toggle('no-timer', !state.view.timer);
    const now = view(state).chase!;
    beast.style.left = part(now.monster);
    now.runners.forEach((r, i) => {
      const { el, walker } = lanes[i];
      walker.style.left = part(r.step);
      walker.classList.toggle('ghost', r.ghost);
      el.classList.toggle('failed', r.frozen);
      moodOf(el, r.frozen ? 'sad' : warning ? 'idle' : 'panic');
    });
  };
};

const final: Scene = (root, first) => {
  const { winners, chase: end } = view(first);
  const names = winners.map((id) => byId(first, id).nick);
  const others = [...end!.runners].filter((r) => !winners.includes(r.id)).sort((a, b) => b.step - a.step);
  root.append(h('div.castle', { html: CASTLE }),
    h('h2.scene-title.display', {}, names.length === 1 ? `${names[0]} escaped!` : `${names.length} players escaped!`),
    h('div.pickers.escaped', {}, ...winners.map((id) => face(first, id, 'happy'))),
    h('div.pickers.left-behind', {}, ...others.map((r) => face(first, r.id, 'sad'))));
  confetti(root);
};

const intro: Scene = (root, first, ...rest) => {
  root.append(h('div.castle', { html: CASTLE }));
  return introScene('Monster Trivia', [
    ['Answer', 'Every right answer is worth coins.'],
    ['Survive', 'Wrong answers lead to the dungeon. Win the game there, or be eaten.'],
    ['Escape', 'At the end, everybody runs. Even ghosts can win.'],
  ])(root, first, ...rest);
};

export const monsterScenes: Record<string, Scene> = {
  'monster:intro': intro,
  'monster:question': question,
  'monster:explain': explain,
  'monster:memory': memory,
  'monster:doors': doors,
  'monster:mash': mash,
  'monster:moustache': moustache,
  'monster:clock': clockGame,
  'monster:sneak': sneak,
  'monster:verdict': verdict,
  'monster:warning': chase,
  'monster:chase': chase,
  'monster:final': final,
};
