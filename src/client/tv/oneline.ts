import { lineMs, replayMs, VOTERS_WITH_PICTURE, type Line, type OnelineTv } from '../../games/oneline/view.ts';
import { COLORS, PAPER, type Ink } from '../../shared/drawing.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { livePicture, paint, picture } from '../lib/drawing.ts';
import { DISGUISE, GOLDEN_FRAME, inkOf, JURY, LAMP, pencil, squiggle } from '../lib/oneline.ts';
import { accuseBoard } from './accuse.ts';
import { sfx } from './audio.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, stream, timerBadge, type Scene } from './scenes.ts';
import './oneline.css';

const PENCIL_MS = 950;

const data = (s: TvState) => s.view.data as OnelineTv;
const colorOf = (state: TvState, id: string) => COLORS[inkOf(state.players, id)];
type Point = number[] | undefined;

/** Calls `draw` before every frame while the scene is on the screen. */
function everyFrame(root: HTMLElement, draw: (now: number) => void) {
  const frame = (now: number) => {
    if (!root.isConnected) return;
    draw(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const framed = (cls: string, ...inside: HTMLElement[]) =>
  h(`div.oneline-framed.${cls}`, {}, h('div.oneline-lamp', { html: LAMP }), h('div.oneline-paper', {}, ...inside), h('div.oneline-gold', { html: GOLDEN_FRAME }));

/** Three portraits that look at something: a place on the stage, or around the room. */
function jury() {
  const el = h('div.oneline-jury', {}, ...JURY.map((html) => h('div.oneline-portrait', { html })));
  const members = ([...el.children] as HTMLElement[]).map((box) => ({ box, pupils: box.querySelector('.oneline-pupils')!, at: [0, 0] }));
  return {
    el,
    look(now: number, target: Point) {
      members.forEach((m, i) => {
        const x = m.box.offsetLeft + el.offsetLeft + m.box.offsetWidth / 2;
        const y = m.box.offsetTop + el.offsetTop + m.box.offsetHeight / 2;
        const angle = target ? Math.atan2(target[1] - y, target[0] - x) : Math.round(now / 1700 + i * 1.3) * 2.1;
        const to = [Math.cos(angle) * 7, Math.sin(angle) * 6];
        if (Math.hypot(to[0] - m.at[0], to[1] - m.at[1]) < 0.4) return;
        m.at = m.at.map((v, axis) => v + (to[axis] - v) * 0.2);
        m.pupils.setAttribute('transform', `translate(${m.at[0].toFixed(1)} ${m.at[1].toFixed(1)})`);
      });
    },
  };
}

/** Where the pencil waits, on the edge of the paper. */
const REST = [570, 82];

/** The artist with a pencil, whose tip is at the given point of the paper. */
function hand(size: number) {
  const el = h('div.oneline-hand');
  let who = '';
  let at = REST;
  return {
    el,
    hold(state: TvState, id: string | undefined) {
      el.classList.toggle('oneline-gone', !id);
      if (!id || id === who) return;
      who = id;
      replace(el, h('i', { html: pencil(colorOf(state, id)) }), avatar(byId(state, id)));
    },
    move(to: number[], speed: number) {
      at = at.map((v, i) => v + (to[i] - v) * speed);
      el.style.transform = `translate(${((at[0] * size) / PAPER).toFixed(1)}px, ${((at[1] * size) / PAPER).toFixed(1)}px)`;
    },
  };
}

const plaque = (small: string, big: string) => h('div.oneline-plaque', {}, h('small', {}, small), h('b', {}, big));

/** Everybody in the order in which they draw, with their ink. */
function artists(state: TvState) {
  const rows = data(state).order.map((id) => {
    const p = byId(state, id);
    const note = h('span.oneline-note');
    return { id, note, el: h('div.oneline-artist', {}, avatar(p), h('b', {}, p.name), h('i', { html: squiggle(colorOf(state, id)) }), note) };
  });
  return { el: h('div.oneline-artists', { 'data-many': rows.length > 7 }, ...rows.map((r) => r.el)), rows };
}

const brief: Scene = (root, first) => {
  const d = data(first);
  const faces = d.order.map((id) => ({ id, el: h('div.oneline-face', {}, avatar(byId(first, id)), h('b', {}, byId(first, id).name)) }));
  const eyes = jury();
  root.append(eyes.el, h('div.oneline-tag', {}, `Drawing ${d.round} of ${d.rounds}`),
    framed('oneline-order', h('small', {}, 'Please draw'), h('b.display', {}, d.subject)),
    h('div.oneline-hint', {}, h('b', {}, 'Hold the card on your phone to read it.'), h('span', {}, 'One of you is a fraud, and only knows what you see here.')),
    h('div.oneline-faces', { 'data-count': faces.length > 6 ? 'many' : faces.length < 5 ? 'few' : 'some' }, ...faces.map((f) => f.el)));
  const clock = timerBadge(root);
  everyFrame(root, (now) => eyes.look(now, undefined));
  return (state) => {
    clock.set(state.view.timer);
    for (const { id, el } of faces) el.classList.toggle('oneline-ready', data(state).ready.includes(id));
  };
};

const PAPER_SIZE = 740;
/** Where the paper starts on the stage. */
const PAPER_AT = [566, 92];

const draw: Scene = (root, first) => {
  const d = data(first);
  const pic = livePicture(PAPER_SIZE, d.lines);
  const pen = hand(PAPER_SIZE);
  const eyes = jury();
  const list = artists(first);
  const now1 = h('div.oneline-now');
  const lap = h('div.oneline-tag');
  root.append(eyes.el, plaque('Please draw', d.subject), framed('oneline-main', pic.el, pen.el), lap, now1, list.el);
  const clock = timerBadge(root);
  let drawing = Boolean(d.artist);
  let lastSound = 0;
  if (d.ink) pic.ink({ ...d.ink, from: 0 });
  stream.listener = (ink: Ink) => {
    pic.ink(ink);
    if (!ink.p.length || performance.now() - lastSound < PENCIL_MS) return;
    lastSound = performance.now();
    sfx('pencil');
  };
  everyFrame(root, (now) => {
    const at = pic.pen();
    const wait = [REST[0] + 6 * Math.sin(now / 420), REST[1] + 8 * Math.sin(now / 310)];
    pen.move(at ?? wait, at ? 0.7 : 0.12);
    const seen = at ?? wait;
    eyes.look(now, drawing ? seen.map((v, i) => PAPER_AT[i] + (v * PAPER_SIZE) / PAPER) : undefined);
  });
  let shown = '';
  return (state) => {
    const v = data(state);
    pic.set(v.lines);
    pen.hold(state, v.artist);
    clock.set(state.view.timer);
    root.classList.toggle('oneline-timed', Boolean(state.view.timer));
    drawing = Boolean(v.artist);
    const key = `${v.artist} ${v.talking}`;
    if (key !== shown) {
      shown = key;
      root.classList.toggle('oneline-talking', v.talking);
      lap.textContent = v.talking ? `Drawing ${v.round} of ${v.rounds}` : `Line ${v.lap} of ${v.laps}`;
      if (v.artist) replace(now1, h('b', {}, byId(state, v.artist).name), h('span', {}, 'is drawing'));
      else replace(now1, h('b', {}, 'Argue!'), h('span', {}, 'Whose line is odd?'));
    }
    for (const { id, el, note } of list.rows) {
      el.classList.toggle('oneline-active', id === v.artist);
      el.classList.toggle('oneline-away', !byId(state, id).connected);
      note.textContent = v.talking ? (v.ready.includes(id) ? 'Ready' : '') : id === v.next && id !== v.artist ? 'Next' : '';
    }
  };
};

const vote: Scene = (root, first) => {
  const board = accuseBoard(first.players);
  const title = h('h2.scene-title.display');
  const { lines, order } = data(first);
  const pictured = order.length <= VOTERS_WITH_PICTURE;
  root.classList.toggle('oneline-pictured', pictured);
  root.append(title, h('div.oneline-board', {}, board.el));
  if (pictured) root.append(framed('oneline-small', picture(lines, 400)));
  const clock = timerBadge(root);
  return (state) => {
    const { vote: votes, accused } = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('oneline-counting', votes!.shown);
    title.textContent = votes!.shown ? 'The votes' : 'Who is the fraud?';
    board.set(votes!, accused);
  };
};

const disguised = (state: TvState, id: string, mood: Mood) =>
  h('div.oneline-disguised', {}, avatar(byId(state, id), mood), h('i', { html: DISGUISE }));

const unmask: Scene = (root) => {
  const stage = h('div.oneline-light');
  const title = h('h2.scene-title.display');
  root.append(h('div.oneline-dark'), h('div.oneline-beam'), title, stage);
  let shown = '';
  return (state) => {
    const { stage: now, accused, fraud, caught } = data(state);
    if (now === shown) return;
    shown = now!;
    root.dataset.stage = now;
    if (now === 'fraud') {
      const { name } = byId(state, fraud!);
      title.textContent = caught ? 'Caught!' : 'The fraud got away!';
      const others = accused.filter((id) => id !== fraud);
      replace(stage, h('div.oneline-suspect.oneline-big', {}, disguised(state, fraud!, caught ? 'panic' : 'happy'), h('b', {}, name),
        h('div.oneline-stamp.display', {}, 'The fraud')));
      if (others.length && caught) stage.append(h('div.oneline-also', {}, `${others.map((id) => byId(state, id).name).join(', ')}: innocent.`));
      if (!caught) confetti(root, 40);
      return;
    }
    title.textContent = now === 'suspense' ? (accused.length > 1 ? 'A tie! Are they frauds?' : 'Is this the fraud?') : accused.length > 1 ? 'All of them are real artists' : 'A real artist';
    const cards = accused.map((id) => {
      const face = avatar(byId(state, id));
      setMood(face, now === 'suspense' ? 'panic' : 'happy');
      return h('div.oneline-suspect', {}, face, h('b', {}, byId(state, id).name), now === 'innocent' && h('div.oneline-stamp.oneline-green.display', {}, 'Innocent'));
    });
    replace(stage, h('div.oneline-suspects', { 'data-count': cards.length > 5 ? 'many' : cards.length > 2 ? 'some' : 'few' }, ...cards));
  };
};

const guess: Scene = (root, first) => {
  const d = data(first);
  const { name } = byId(first, d.fraud!);
  const title = h('div.oneline-ask.display');
  const box = h('div.oneline-answer');
  const face = h('div.oneline-thinker', {}, disguised(first, d.fraud!, 'idle'), h('b', {}, name));
  root.append(framed('oneline-side', picture(d.lines, 660)), title, face, box);
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    const { stage, guess: said, word } = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('oneline-timed', Boolean(state.view.timer));
    if (stage === shown) return;
    shown = stage!;
    if (stage === 'choosing') {
      title.textContent = 'What is it? One guess.';
      replace(box, h('div.oneline-titles', {}, ...Array.from({ length: 8 }, (_, i) => h('i.display', { style: `--i:${i}` }, '?'))), h('p', {}, `${name} chooses one of eight titles.`));
      return;
    }
    const judged = stage !== 'said';
    title.textContent = !judged ? 'And the answer is...' : stage === 'right' ? 'That is right!' : said ? 'That is wrong!' : 'No answer!';
    setMood(face.querySelector<HTMLElement>('.avatar')!, stage === 'right' ? 'happy' : judged ? 'sad' : 'panic');
    replace(box, h('div.oneline-said', { class: `oneline-said ${judged ? `oneline-${stage}` : ''}` }, h('small', {}, `${name} says`), h('b', {}, said ?? '...')),
      judged && h('p', {}, stage === 'right' ? 'Caught, but the points go to the fraud.' : h('span', {}, 'It was: ', h('b', {}, word!))));
    if (stage === 'right') confetti(root, 40);
  };
};

const SHOWN = 620;

/** Draws everything again, one line after another. Returns the line and the point where the pen is. */
function replay(canvas: HTMLCanvasElement, lines: Line[], ms: number) {
  const progress = Math.max(0, ms) / lineMs(lines.length);
  const at = Math.floor(progress);
  if (at >= lines.length) {
    paint(canvas, lines);
    return undefined;
  }
  const line = lines[at];
  const points = Math.max(1, Math.ceil((line.p.length / 2) * Math.min(1, (progress - at) * 1.25)));
  paint(canvas, [...lines.slice(0, at), { ...line, p: line.p.slice(0, points * 2) }]);
  return { by: line.by, at: line.p.slice(points * 2 - 2, points * 2) };
}

const exhibit: Scene = (root, first) => {
  const d = data(first);
  const canvas = () => h('canvas.picture', { width: SHOWN, height: SHOWN }) as HTMLCanvasElement;
  const [all, fakes] = [canvas(), canvas()];
  const pen = hand(SHOWN);
  const list = artists(first);
  const honest = d.order.length - 1;
  const verdict = !d.caught ? 'The fraud got away' : d.guess === d.word ? 'Caught, but clever' : 'The fraud lost';
  root.append(framed('oneline-side.oneline-hung', all, fakes, pen.el),
    h('div.oneline-brass', {}, h('b', {}, d.word!), h('small', {}, `Ink on paper, by ${honest} artists and one fraud`)),
    h('div.oneline-verdict.display', {}, verdict), list.el);
  fakes.classList.add('oneline-fakes');
  paint(fakes, d.lines.filter((l) => l.by === d.fraud));
  let start = 0;
  let over = d.stage === 'done';
  let last = '';
  const mark = (state: TvState, by: string | undefined) => {
    if (by === last) return;
    last = by!;
    pen.hold(state, by);
    for (const { id, el } of list.rows) el.classList.toggle('oneline-active', id === by);
  };
  paint(all, over ? d.lines : []);
  pen.hold(first, undefined);
  everyFrame(root, (now) => {
    start = start || now + 700;
    if (over) return;
    const pos = replay(all, d.lines, now - start);
    mark(first, pos?.by);
    if (pos) pen.move(pos.at, 0.6);
    if (now - start > replayMs(d.lines.length)) over = true;
  });
  return (state) => {
    const { stage, scores } = data(state);
    if (stage !== 'done') return;
    over = true;
    paint(all, d.lines);
    mark(state, undefined);
    pen.hold(state, undefined);
    root.classList.add('oneline-over');
    for (const { id, el, note } of list.rows) {
      const { gained } = scores!.find((s) => s.id === id)!;
      el.classList.toggle('oneline-fraud', id === d.fraud);
      setMood(el.firstChild as HTMLElement, gained ? 'happy' : 'idle');
      replace(note, id === d.fraud && h('em', {}, 'Fraud'), gained ? `+${gained}` : '');
    }
  };
};

export const onelineScenes: Record<string, Scene> = {
  'oneline:intro': introScene('One Line Each', [
    ['Draw', 'Everybody adds one line to the same drawing.'],
    ['Pretend', 'One of you is a fraud, and has no idea what it is.'],
    ['Accuse', 'Vote for the fraud, who gets one guess to escape.'],
  ]),
  'oneline:brief': brief,
  'oneline:draw': draw,
  'oneline:vote': vote,
  'oneline:unmask': unmask,
  'oneline:guess': guess,
  'oneline:exhibit': exhibit,
  'oneline:scores': scoresScene('What the jury thinks'),
  'oneline:final': finalScene,
};
