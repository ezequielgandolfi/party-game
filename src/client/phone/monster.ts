import type { ClockPhone, DoorsPhone, MashPhone, MemoryPhone, MonsterPhone, MoustachePhone, SneakPhone } from '../../games/monster/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { picture } from '../lib/drawing.ts';
import { MONSTER } from '../lib/monster.ts';
import { introScreen, timeBar, toLobby } from './common.ts';
import { easel } from './easel.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';

const view = (state: PhoneState) => state.view.data as MonsterPhone;
const game = <T>(state: PhoneState) => view(state).minigame!.data as T;

const question: Screen = (root, first, ctx) => {
  const q = view(first).question!;
  const clock = timeBar(root);
  const buttons = q.options.map((o, i) => h('button.choice', { onclick: () => ctx.act('answer', i) }, o) as HTMLButtonElement);
  root.append(h('div.fact', {}, q.text), h('div.choices', {}, ...buttons));
  document.body.classList.add('full');
  fitScreen(root, '.choices, .choice');
  return (state) => {
    clock.set(state.view.timer);
    const { picked, right } = view(state).question!;
    buttons.forEach((b, i) => {
      b.disabled = picked !== undefined || right !== undefined;
      b.classList.toggle('picked', i === picked);
      b.classList.toggle('right', i === right);
      b.classList.toggle('struck', right !== undefined && i === picked && i !== right);
    });
  };
};

const explain: Screen = (root, first) => {
  const { minigame } = view(first);
  root.append(h('h2.game-name.display', {}, minigame!.title),
    h('p.lead', {}, minigame!.playing ? minigame!.rules : 'You are safe. Enjoy watching the others.'));
};

const watch: Screen = (root, first) =>
  void root.append(h('p.lead', {}, view(first).minigame!.playing ? 'Look at the TV.' : 'You are safe. Look at the TV and be supportive. Or not.'));

const memory: Screen = (root, first, ctx) => {
  if (view(first).minigame!.stage === 'show') {
    root.append(h('p.lead', {}, 'Look at the TV and remember the colours.'));
    return;
  }
  const clock = timeBar(root);
  const line = h('div.words-title');
  // Phones count for themselves, so quick taps don't wait for the server.
  const pads = [0, 1, 2, 3].map((i) => h('button.pad', { 'data-pad': i, 'aria-label': `Colour ${i + 1}`, onclick: () => {
    replay(pads[i], 'flash');
    ctx.act('pad', i);
  } }) as HTMLButtonElement);
  root.append(line, h('div.pads', {}, ...pads));
  document.body.classList.add('full');
  return (state) => {
    clock.set(state.view.timer);
    const d = game<MemoryPhone>(state);
    const done = d.out || d.step >= d.of;
    line.textContent = d.out ? 'Wrong colour. Oh dear.' : done ? 'All correct!' : `${d.step} of ${d.of}`;
    for (const pad of pads) pad.disabled = done;
  };
};

const doors: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const d = game<DoorsPhone>(first);
  const buttons = Array.from({ length: d.doors }, (_, i) => h('button.door-choice.display', { onclick: () => ctx.act('door', i) }, String(i + 1)) as HTMLButtonElement);
  root.append(h('h2', {}, view(first).minigame!.playing ? 'Pick a door. Two of them are bad.' : 'Choose where the monster hides'), h('div.door-choices', {}, ...buttons));
  document.body.classList.add('full');
  return (state) => {
    clock.set(state.view.timer);
    const { picked } = game<DoorsPhone>(state);
    buttons.forEach((b, i) => {
      b.disabled = picked !== undefined;
      b.classList.toggle('picked', i === picked);
    });
  };
};

const SEND_MS = 200;
const mash: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  let taps = 0;
  let timer = 0;
  const send = () => {
    timer = 0;
    if (taps) ctx.act('taps', taps);
    taps = 0;
  };
  const button = h('button.huge.display', { onpointerdown: (e: Event) => {
    e.preventDefault();
    taps++;
    replay(button, 'pressed');
    if (!timer) timer = window.setTimeout(send, SEND_MS);
  } }, 'Tap!') as HTMLButtonElement;
  root.append(button);
  document.body.classList.add('full');
  return (state) => {
    clock.set(state.view.timer);
    const d = game<MashPhone>(state);
    if (d.taps < d.needed) return;
    button.disabled = true;
    button.textContent = 'Shut!';
  };
};

const moustache: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  if (view(first).minigame!.stage === 'judge') {
    const { options } = game<MoustachePhone>(first);
    const buttons = options.map((o) => ({ id: o.id, el: h('button.portrait', { onclick: () => ctx.act('vote', o.id) },
      h('div', { html: MONSTER }), picture(o.strokes, 300)) as HTMLButtonElement }));
    root.append(h('h2', {}, 'Which moustache is the best?'), h('div.portraits', {}, ...buttons.map((b) => b.el)));
    return (state) => {
      clock.set(state.view.timer);
      const { voted } = game<MoustachePhone>(state);
      for (const b of buttons) {
        b.el.disabled = voted !== undefined;
        b.el.classList.toggle('picked', b.id === voted);
      }
    };
  }
  const drawing = easel(ctx, game<MoustachePhone>(first).strokes, { background: MONSTER });
  const finish = h('button.big', { onclick: () => ctx.act('finish') }, 'Done') as HTMLButtonElement;
  const studio = h('div.studio', {}, drawing.spot, h('div.studio-side', {}, drawing.tools, finish));
  root.append(studio);
  document.body.classList.add('full');
  drawing.fit();
  return (state) => {
    clock.set(state.view.timer);
    const d = game<MoustachePhone>(state);
    drawing.update(d.strokes.length);
    if (d.finished && studio.isConnected) replace(root, h('p.lead', {}, 'A bold moustache. Look at the TV.'));
  };
};

const clockScreen: Screen = (root, first, ctx) => {
  const button = h('button.huge.display', { onpointerdown: (e: Event) => {
    e.preventDefault();
    ctx.act('stop');
  } }, 'Stop') as HTMLButtonElement;
  root.append(h('h2', {}, `Stop after ${game<ClockPhone>(first).target / 1000} seconds`), button);
  document.body.classList.add('full');
  return (state) => {
    if (!game<ClockPhone>(state).stopped) return;
    button.disabled = true;
    button.textContent = 'Done';
  };
};

const sneak: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const line = h('div.words-title');
  const hold = (on: boolean) => {
    button.classList.toggle('held', on);
    ctx.act('hold', on);
  };
  const button = h('button.huge.display', {
    onpointerdown: (e: PointerEvent) => {
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      hold(true);
    },
    onpointerup: () => hold(false),
    onpointercancel: () => hold(false),
    oncontextmenu: (e: Event) => e.preventDefault(),
  }, 'Hold') as HTMLButtonElement;
  root.append(line, button);
  document.body.classList.add('full');
  return (state) => {
    clock.set(state.view.timer);
    const d = game<SneakPhone>(state);
    button.disabled = d.out || d.part >= 1;
    line.textContent = d.out ? 'It saw you.' : d.part >= 1 ? 'You made it!' : `${Math.floor(d.part * 100)}% of the way. Watch the TV!`;
  };
};

const FATES = {
  survived: 'You survived. +50 coins.', eaten: 'You were eaten. You are a ghost now, and ghosts can still win.',
  revived: 'You are alive again!', 'still-ghost': 'Still a ghost. It suits you.',
};
const verdict: Screen = (root, first) => {
  const { fate, coins } = view(first);
  root.append(h('p.lead', {}, fate ? FATES[fate] : 'You are safe, for now.'), h('div.score', {}, h('div.display', {}, String(coins)), h('p', {}, 'coins')));
};

const warning: Screen = (root) =>
  void root.append(h('h2.game-name.display', {}, 'Get ready to run'), h('p.lead', {}, 'Solve puzzles to run. A mistake makes you trip. The first one out wins.'));

const chase: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const track = h('div.mini-track', {}, h('i.beast'), h('i.me'));
  const text = h('div.puzzle');
  const choices = h('div.choices.answers');
  const note = h('div.words-title');
  root.append(track, note, text, choices);
  document.body.classList.add('full');
  const refit = fitScreen(root, '.puzzle, .choices, .choice');
  let shown = -1;
  return (state) => {
    clock.set(state.view.timer);
    const { chase: run, ghost } = view(state);
    const { step, steps, monster, frozen, puzzle } = run!;
    const at = (n: number) => `${(Math.max(0, n) / steps) * 100}%`;
    (track.firstElementChild as HTMLElement).style.width = at(monster);
    (track.lastElementChild as HTMLElement).style.left = at(step);
    note.textContent = frozen ? 'You tripped!' : ghost ? 'Nothing can catch a ghost. Go!' : step - monster <= 2 ? 'It is right behind you!' : 'Run!';
    root.classList.toggle('frozen', frozen);
    if (puzzle.id !== shown) {
      shown = puzzle.id;
      text.textContent = puzzle.text;
      replace(choices, ...puzzle.options.map((o, option) => h('button.choice', { onclick: () => ctx.act('solve', { id: puzzle.id, option }) }, o)));
      refit();
    }
    for (const b of choices.children) (b as HTMLButtonElement).disabled = frozen;
  };
};

const final: Screen = (root, first, ctx) => {
  const d = view(first);
  root.append(h('p.lead', {}, d.won ? (d.ghost ? 'You escaped. You are also dead, but you won.' : 'You escaped! You win!') : 'You did not get out in time. The monster says hello.'));
  if (first.me.vip) root.append(toLobby(ctx));
};

export const monsterScreens: Record<string, Screen> = {
  'monster:intro': introScreen,
  'monster:question': question,
  'monster:explain': explain,
  'monster:watch': watch,
  'monster:memory': memory,
  'monster:doors': doors,
  'monster:mash': mash,
  'monster:moustache': moustache,
  'monster:clock': clockScreen,
  'monster:sneak': sneak,
  'monster:verdict': verdict,
  'monster:warning': warning,
  'monster:chase': chase,
  'monster:final': final,
};
