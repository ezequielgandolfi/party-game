import {
  REACTIONS, type AwardKind, type AwardView, type PageView, type TelephoneStream, type TelephoneTv,
} from '../../games/telephone/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { picture } from '../lib/drawing.ts';
import { BALL, PENCIL, REACTION_ART, STAMPS, WORDS } from '../lib/telephone.ts';
import { introScene, podiumScene, roundTag } from './common.ts';
import { fly } from './fly.ts';
import { INK, MINT, PAPER, PINK, SKY, SUN, TOMATO } from './palette.ts';
import { byId, confetti, stream, timerBadge, voteCount, type Scene } from './scenes.ts';
import './telephone.css';

const data = (s: TvState) => s.view.data as TelephoneTv;
const nameOf = (s: TvState, id: string) => byId(s, id).name;
const own = (name: string) => `${name}${/s$/i.test(name) ? "'" : "'s"}`;
const sizeOf = (text: string) => (text.length > 52 ? 'long' : text.length > 30 ? 'medium' : 'short');

const note = (x: number, y: number, turn: number, art: string, tape = SUN) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M-56-50H56V60H-56z" fill="${PAPER}"/>${art}<path d="M-24-62h48v22h-48z" fill="${tape}" opacity=".85"/></g>`;
const bulbs = [SUN, TOMATO, SKY, PINK, MINT];

const STUDIO = `<svg viewBox="0 0 1920 1080"><path d="M0 0h1920v1080H0z" fill="#1f8a83"/>
  <path d="M0 0h1920v1080H0z" fill="#0f5c57" opacity=".28"/><path d="M0 700h1920v180H0z" fill="#17655f"/><path d="M0 692h1920v16H0z" fill="#0f4a46"/>
  ${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 170 + 20} 724h130v134h-130z" fill="none" stroke="#0f4a46" stroke-width="6" opacity=".6"/>`).join('')}
  <path d="M0 880h1920v200H0z" fill="#8a5a33"/><path d="M0 880h1920v12H0z" fill="#5c3a1e"/><path d="M0 946h1920M0 1016h1920M340 892v54M980 892v54M1610 892v54M150 946v70M760 946v70M1330 946v70M500 1016v64M1130 1016v64M1740 1016v64" stroke="#70451f" stroke-width="6"/>
  <g opacity=".5">${note(84, 520, -6, `<path d="M-30 30q30-80 60 0" fill="none" stroke="${INK}" stroke-width="6"/><circle cx="-12" cy="-8" r="6"/><circle cx="16" cy="-10" r="6"/>`)}${note(1850, 420, 7, `<path d="M-34 36l24-50 18 26 14-20 20 44z" fill="${MINT}"/>`, PINK)}${note(1840, 600, -5, `<circle cy="4" r="30" fill="${TOMATO}"/><path d="M0-26V-40" stroke="${INK}" stroke-width="6"/>`)}</g>
  <g class="tel-lights"><path d="M0 0Q240 70 480 0T960 0t480 0 480 0" fill="none" stroke="${INK}" stroke-width="5"/>
  ${Array.from({ length: 16 }, (_, i) => `<circle class="tel-bulb" style="animation-delay:${-(i % 5) * 0.7}s" cx="${60 + i * 120}" cy="${[32, 38, 32, 12][i % 4] + ((i >> 2) % 2 ? -22 : 0) + 6}" r="11" fill="${bulbs[i % 5]}"/>`).join('')}</g>
</svg>`;

/** Every scene happens in the same room. */
const inStudio = (scene: Scene): Scene => (root, state) => {
  root.append(h('div.tel-studio', { html: STUDIO }));
  return scene(root, state);
};

const LINES = ['M100 156q12-10 22 0t22 0', 'M96 168q30-12 44 4', 'M150 160l24-10 8 16z', 'M158 176q20-14 44-2', 'M104 178h38', 'M184 156q14 4 14 14'];
const DESK = `<svg viewBox="0 0 300 258">
  <path d="M26 236v22M274 236v22" stroke="#4a2c12" stroke-width="16"/>
  <path d="M34 138h232l30 52H4z" fill="#c98b4e"/><path d="M34 138h232l5 9H29z" fill="#e0a565"/>
  <g class="tel-paper"><path d="M88 144h126l14 40H74z" fill="#fff"/>${LINES.map((d) => `<path class="tel-mark" d="${d}" fill="none" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>
  <g class="tel-pen"><path d="M150 166l24-52 11 5-24 52-13 9z" fill="#ffc63a" stroke="#1d1a2f" stroke-width="3" stroke-linejoin="round"/></g>
  <g class="tel-plane"><path d="M92 176l122-42-52 48-20-6-8 14-4-18z" fill="#fff" stroke="#1d1a2f" stroke-width="4" stroke-linejoin="round"/><path d="M130 172l84-38-72 42" fill="#dfe8e6" stroke="#1d1a2f" stroke-width="4" stroke-linejoin="round"/></g>
  <path d="M236 116h30l-3 46q-12 6-24 0z" fill="#b8c4cc" stroke="#1d1a2f" stroke-width="4"/><ellipse cx="251" cy="116" rx="15" ry="6" fill="#5d7186" stroke="#1d1a2f" stroke-width="4"/><path d="M238 132h26v15h-25z" fill="#f2553d"/>
  <path d="M4 190h292v48H4z" fill="#9a6030"/><path d="M4 190h292v7H4z" fill="#6e3f17"/></svg>`;
/** Where the string leaves the tin on a desk, as a share of its size. */
const TIN = { x: 251 / 300, y: 116 / 258 };

function steps(d: TelephoneTv) {
  return h('div.tel-steps', {}, ...Array.from({ length: d.steps }, (_, i) =>
    h('div.tel-step', { class: `tel-step ${i === d.step ? 'now' : i < d.step ? 'past' : ''}`, html: i % 2 ? WORDS : PENCIL })));
}

const work: Scene = (root, first) => {
  const d0 = data(first);
  const draws = d0.step % 2 === 0;
  root.append(d0.rounds > 1 && roundTag(`Round ${d0.round} of ${d0.rounds}`) || '',
    h('h2.tel-title.display', {}, !d0.step ? 'Choose, then draw' : draws ? 'Draw what you read' : 'Write what you see'),
    h('p.tel-sub', {}, draws ? `${d0.step ? '' : 'Your phone has 3 sentences. '}No letters or numbers.` : 'One short sentence. The next person sees only that.'),
    steps(d0));
  root.dataset.kind = draws ? 'draw' : 'write';

  const n = d0.desks.length;
  const rows = n <= 5 ? [d0.desks] : [d0.desks.slice(0, Math.ceil(n / 2)), d0.desks.slice(Math.ceil(n / 2))];
  const size = rows.length > 1 ? 318 : Math.min(500, 1728 / n);
  const desks = new Map<string, HTMLElement>();
  const height = size * 0.86;
  const room = h('div.tel-room', { class: `tel-room ${rows.length > 1 ? 'two' : ''}` });
  for (const row of rows) {
    const [left, gap] = [(i: number) => (1728 / row.length) * (i + 0.5) - size / 2, 1728 / row.length];
    const strings = row.slice(1).map((_, i) => {
      const [x, y] = [left(i) + TIN.x * size, TIN.y * height];
      const path = `M${x} ${y}q${gap / 2} ${size * 0.22} ${gap} 0`;
      return `<path d="${path}" fill="none" stroke="${PAPER}" stroke-width="5"/><path class="tel-pulse" style="animation-delay:${-i * 0.9}s" d="${path}" fill="none" stroke="${SUN}" stroke-width="11" stroke-linecap="round"/>`;
    }).join('');
    const line = h('div.tel-row', { style: `height:${height}px` }, h('div.tel-strings', { html: `<svg viewBox="0 0 1728 ${height}">${strings}</svg>` }));
    row.forEach(({ id }, i) => {
      const p = byId(first, id);
      const desk = h('div.tel-desk', { style: `left:${left(i)}px;font-size:${size / 10}px;--delay:${-i * 0.37}s` },
        avatar(p), h('div.tel-table', { html: DESK }), h('div.tel-plate', {}, p.name));
      desks.set(id, desk);
      line.append(desk);
    });
    room.append(line);
  }
  root.append(room);
  const clock = timerBadge(root);

  const showLines = (id: string, lines: number) =>
    desks.get(id)!.querySelectorAll('.tel-mark').forEach((mark, i) => mark.classList.toggle('on', lines > i * 2));
  stream.listener = (msg: TelephoneStream) => {
    if ('ink' in msg && desks.has(msg.ink)) showLines(msg.ink, msg.lines);
    if (!('ball' in msg)) return;
    const [from, to] = msg.ball.map((id) => desks.get(id)?.firstElementChild as HTMLElement);
    if (!from || !to) return;
    void fly(root, h('div.tel-ball', { html: BALL }), from, to, 700).then(() => {
      const mood = to.dataset.mood;
      setMood(to, 'panic');
      replay(to, 'tel-hit');
      setTimeout(() => to.dataset.mood === 'panic' && setMood(to, mood === 'happy' ? 'happy' : 'idle'), 900);
    });
  };
  return (state) => {
    clock.set(state.view.timer);
    for (const { id, done, lines } of data(state).desks) {
      const desk = desks.get(id)!;
      desk.classList.toggle('done', done);
      desk.classList.toggle('away', !byId(state, id).connected);
      setMood(desk.firstElementChild as HTMLElement, done ? 'happy' : 'idle');
      if (draws) showLines(id, lines);
    }
  };
};

/** Lets the reactions from the phones float up over the scene. */
function floating(root: HTMLElement, state: TvState, also?: (msg: { at?: number; hearts?: number }) => void) {
  const sky = h('div.tel-sky');
  root.append(sky);
  stream.listener = (msg: TelephoneStream) => {
    if (!('react' in msg) || !REACTIONS.includes(msg.react)) return;
    also?.(msg);
    if (sky.childElementCount > 24) return;
    const turn = Math.random() * 40 - 20;
    const el = h('div.tel-up', { style: `left:${300 + Math.random() * 1360}px;--turn:${turn}deg` },
      h('div', { html: REACTION_ART[msg.react] }), avatar(byId(state, msg.by), 'happy'));
    sky.append(el);
    setTimeout(() => el.remove(), 2600);
  };
}

const typing = (text: string) => h('span', {}, ...text.split(' ').flatMap((word, i, all) => {
  const before = all.slice(0, i).join(' ').length;
  return [h('span.tel-word', {}, ...[...word].map((letter, n) => h('span.tel-letter', { style: `animation-delay:${(before + n) * 45}ms` }, letter))), ' '];
}));

const heartTag = (count: number) => h('div.tel-hearts', { class: `tel-hearts ${count ? '' : 'none'}` }, h('i', { html: REACTION_ART.heart }), h('b.display', {}, String(count)));

const COVERS = [TOMATO, '#2f6fb0', '#8b4fb8', '#d9930f', '#c24b86'];
const COVER_ART = `<svg viewBox="0 0 400 180"><path d="M92 90q108 90 216 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><g transform="rotate(-18 70 80)"><path d="M34 40h72v78q-36 14-72 0z" fill="#b8c4cc" stroke="${INK}" stroke-width="7"/><path d="M36 62h68v32H36z" fill="${SUN}"/></g><g transform="rotate(18 330 80)"><path d="M294 40h72v78q-36 14-72 0z" fill="#b8c4cc" stroke="${INK}" stroke-width="7"/><path d="M296 62h68v32h-68z" fill="${MINT}"/></g></svg>`;

const book: Scene = (root, first) => {
  const { book: b0, stage } = data(first);
  if (!b0) return;
  const owner = byId(first, b0.owner);
  const color = COVERS[(b0.number - 1) % COVERS.length];
  const turner = h('div.tel-turner');
  const left = h('div.tel-page.tel-left');
  const right = h('div.tel-page.tel-right');
  const flip = h('div.tel-flip');
  const spread = h('div.tel-book', { style: `--cover:${color}` }, left, right, h('div.tel-rings', {}, ...Array.from({ length: 9 }, () => h('i'))), flip);
  root.append(h('div.tel-head', {}, `Book ${b0.number} of ${b0.count}`, h('b', {}, `${own(owner.name)} book`)), turner, spread);
  const closed = h('div.tel-closed', { style: `--cover:${color}` }, h('div.tel-cover', {},
    h('div.tel-label', {}, h('b.display', { 'data-size': owner.name.length > 8 ? 'long' : '' }, `${own(owner.name)} book`), h('span', {}, 'Handle with care. It will not help.')),
    h('div', { html: COVER_ART }), h('div.tel-face', {}, avatar(owner, 'happy'))));
  if (stage === 'cover') {
    root.classList.add('tel-shut');
    root.append(closed);
  }
  let hearts = heartTag(0);
  let shownAt = -1;
  let shown = false;
  let by = '';
  let fresh = true;

  const setHearts = (count: number) => {
    hearts.classList.toggle('none', !count);
    hearts.lastElementChild!.textContent = String(count);
  };
  floating(root, first, ({ at, hearts: count }) => {
    if (at !== shownAt || !shown || count === undefined || !at) return;
    setHearts(count);
    replay(hearts, 'tel-beat');
  });

  function credit(p: PageView) {
    if (p.at === 0) return h('div.tel-credit', {}, p.author ? avatar(byId(first, p.author), 'happy') : '', h('span', {}, 'It started with this'));
    const did = p.kind === 'drawing' ? 'drew this' : 'wrote this';
    if (p.author) return h('div.tel-credit', {}, avatar(byId(first, p.author), 'happy'), h('span', {}, h('b', {}, nameOf(first, p.author)), ` ${did}`));
    return h('div.tel-credit', {}, h('span', {}, h('b', {}, 'Norbert'), ` ${did}`, p.asleep && h('small', {}, `for ${nameOf(first, p.asleep)}, who did not`)));
  }
  const content = (p: PageView, animate: boolean) => p.kind === 'drawing'
    ? h('div.tel-drawing', {}, picture(p.strokes!, 580, animate))
    : h('div.tel-text', { 'data-size': sizeOf(p.text!) }, animate ? typing(p.text!) : p.text!);
  const number = (p: PageView) => h('div.tel-number', {}, `${p.at + 1}`);
  function suspense(p: PageView) {
    const who = p.author ?? p.asleep;
    const text = p.at === 0 ? 'It all started with...' : !p.author ? `${nameOf(first, p.asleep!)} left this page empty, so Norbert...`
      : p.kind === 'drawing' ? `${nameOf(first, p.author)} read that, and drew...` : `${nameOf(first, p.author)} looked at that, and wrote...`;
    return h('div.tel-suspense', {}, who ? avatar(byId(first, who), p.author ? 'idle' : 'sad') : h('div.tel-tool', { html: WORDS }),
      p.at > 0 && h('div.tel-tool.busy', { html: p.kind === 'drawing' ? PENCIL : WORDS }), h('p', {}, text));
  }

  return (state) => {
    const { book: b, stage: now } = data(state);
    if (!b) return;
    if (by !== b.turner) {
      by = b.turner;
      const p = byId(state, by);
      replace(turner, h('span', {}, h('b', {}, p.name), ' turns the pages'), avatar(p, 'happy'));
    }
    const page = b.pages[b.pages.length - 1];
    if (!page || now === 'cover') return;
    root.classList.remove('tel-shut');
    const open = now === 'shown';
    if (page.at !== shownAt) {
      const before = b.pages.length > 1 ? b.pages[0] : undefined;
      replace(left, ...(before ? [credit(before), content(before, false), number(before), before.at > 0 && heartTag(before.hearts)]
        : [h('div.tel-suspense', {}, avatar(owner, 'happy'), h('p', {}, 'This book was started by ', h('b', {}, owner.name)))]));
      if (!fresh) replay(flip, 'turning');
      shownAt = page.at;
      shown = false;
      if (!open) replace(right, suspense(page));
    }
    if (open && !shown) {
      shown = true;
      hearts = heartTag(page.hearts);
      replace(right, credit(page), content(page, !fresh), number(page), page.at > 0 && page.author && hearts);
    }
    fresh = false;
    right.classList.toggle('live', open);
  };
};

const card = (label: string, text: string, cls = '') =>
  h('div.tel-card', { class: `tel-card ${cls}`, 'data-size': sizeOf(text) }, h('small', {}, label), h('p', {}, text));

const tin = (x: number, turn: number, fill: string) => `<g transform="translate(${x} 150) rotate(${turn})"><path d="M-66-80H66V70q-66 26-132 0z" fill="#b8c4cc" stroke="${INK}" stroke-width="9"/><path d="M-63-40H63v64H-63z" fill="${fill}"/><ellipse cy="-80" rx="66" ry="20" fill="#5d7186" stroke="${INK}" stroke-width="9"/></g>`;
const LINE = 'M190 130C500 330 600 20 750 170s300 90 560-40';
const LONG_LINE = `<svg viewBox="0 0 1500 300"><path d="${LINE}" fill="none" stroke="${PAPER}" stroke-width="9"/><path class="tel-signal" d="${LINE}" fill="none" stroke="${SUN}" stroke-width="22" stroke-linecap="round"/>${tin(110, -12, TOMATO)}${tin(1390, 12, SUN)}</svg>`;

const verdict: Scene = (root, first) => {
  const { book: b0, verdict: v0 } = data(first);
  if (!b0 || !v0) return;
  const spot = h('div.tel-stamp-spot');
  const count = voteCount();
  const pages = b0.pages.slice(1);
  const tiles = pages.map((p, i) => h('div.tel-tile', { style: `--i:${i};--turn:${[-2, 1.4, -1, 2][i % 4]}deg` },
    h('div.tel-scrap', {}, p.kind === 'drawing' ? picture(p.strokes!, 236) : h('p', { 'data-size': sizeOf(p.text!) }, p.text!)),
    h('div.tel-by', {}, p.author ? avatar(byId(first, p.author), 'happy') : '', h('b', {}, p.author ? nameOf(first, p.author) : 'Norbert')),
    h('div.tel-number', {}, `${p.at + 1}`)));
  const title = h('h2.tel-title.display');
  root.append(title, h('div.tel-ends', {}, card('It started as', v0.first), spot, card('It ended as', v0.last, 'end')),
    h('div.tel-line', { html: LONG_LINE }), h('div.tel-wall', { 'data-count': pages.length }, ...tiles), count.el);
  const clock = timerBadge(root);
  floating(root, first);
  let stamped = '';
  let golden = false;
  return (state) => {
    const { verdict: v, stage } = data(state);
    if (!v) return;
    root.dataset.stage = stage;
    root.classList.toggle('no-timer', !state.view.timer);
    clock.set(state.view.timer);
    title.textContent = stage === 'compare' ? 'Did it get through?' : stage === 'vote' ? 'Your favourite page?' : v.gold ? 'The favourite page' : 'No favourite. Tough crowd.';
    count.el.textContent = stage === 'vote' ? `${v.voted.length} of ${state.players.length} have chosen` : '';
    if (v.kind && stamped !== v.kind) {
      stamped = v.kind;
      replace(spot, h('div.tel-stamp.display', { 'data-kind': v.kind }, STAMPS[v.kind]));
    }
    if (stage !== 'gold' || !v.gold || golden) return;
    golden = true;
    tiles.forEach((tile, i) => {
      const won = pages[i].at === v.gold;
      tile.classList.add(won ? 'won' : 'lost');
      if (won) tile.append(h('div.tel-ribbon.display', {}, h('i', { html: REACTION_ART.heart }), `+${v.votes! * 3}`));
    });
  };
};

const AWARDS: Record<AwardKind, [title: string, why: string]> = {
  lost: ['The most lost book', 'This sentence left home, and never came back'],
  clear: ['The clearest drawing', 'Somebody looked at it, and understood'],
  caption: ['The best description', 'The one that saw the most in a drawing'],
  drawing: ['The best drawing', 'The one with the most hearts'],
};
const ENVELOPE = `<svg viewBox="0 0 400 270"><path d="M10 20h380v240H10z" fill="${PAPER}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M10 260l150-130M390 260L240 130" stroke="${INK}" stroke-width="7"/><path d="M10 20l190 150L390 20z" fill="#ead9b4" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><g transform="translate(152 88)"><path d="M48 91C12 65 3 47 6 31 10 9 37 5 48 26 59 5 86 9 90 31c3 16-6 34-42 60z" fill="${TOMATO}" stroke="${INK}" stroke-width="7"/></g></svg>`;
const CUT_LINE = `<svg viewBox="0 0 600 560"><g fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"><path d="M150 210q40 160 110 170 34 6 22 40M450 330q-50 90-100 60-30-20-20-50" stroke="${PAPER}"/></g><g transform="rotate(-24 150 150)"><path d="M84 70h132v150q-66 26-132 0z" fill="#b8c4cc" stroke="${INK}" stroke-width="10"/><path d="M87 110h126v64H87z" fill="${TOMATO}"/><ellipse cx="150" cy="70" rx="66" ry="20" fill="#5d7186" stroke="${INK}" stroke-width="10"/></g><g transform="rotate(38 450 300)"><path d="M384 220h132v150q-66 26-132 0z" fill="#b8c4cc" stroke="${INK}" stroke-width="10"/><path d="M387 260h126v64H387z" fill="${MINT}"/><ellipse cx="450" cy="220" rx="66" ry="20" fill="#5d7186" stroke="${INK}" stroke-width="10"/></g><path d="M300 440l-14-34M330 430l14-36M316 460v34M270 450l-30 6M360 446l30 10" stroke="${SUN}" stroke-width="10" stroke-linecap="round"/></svg>`;

function awardTexts(a: AwardView) {
  if (a.kind === 'lost') return [card('It started as', a.first!), card('It ended as', a.last!, 'end')];
  if (a.kind === 'clear') return [card('It had to be', a.first!), card('The next person saw', a.last!, 'end')];
  if (a.kind === 'caption') return [card('This is what they saw in it', a.text!, 'end')];
  return [card('It was meant to be', a.first!)];
}

const award: Scene = (root, first) => {
  const { award: a0 } = data(first);
  if (!a0) return;
  const [title, why] = AWARDS[a0.kind];
  const envelope = h('div.tel-envelope', {}, h('small', {}, 'And the prize for'), h('b.display', {}, title), h('div', { html: ENVELOPE }));
  root.append(envelope);
  floating(root, first);
  let open = false;
  return (state) => {
    const { award: a, stage } = data(state);
    if (!a?.player || stage !== 'shown' || open) return;
    open = true;
    const p = byId(state, a.player);
    envelope.remove();
    root.append(h('div.tel-frame', { class: `tel-frame ${a.strokes ? '' : 'bare'}` }, a.strokes ? picture(a.strokes, 640) : h('div', { html: CUT_LINE })),
      h('div.tel-prize', {}, h('h2.display', {}, title), h('p.tel-why', {}, why),
        h('div.tel-winner', {}, avatar(p, 'happy'), h('div', {}, h('b', {}, a.kind === 'lost' ? `${own(p.name)} book` : p.name), h('span', {}, p.nick)),
          a.kind !== 'lost' && a.hearts! > 0 && heartTag(a.hearts!)), ...awardTexts(a)));
    confetti(root, a.kind === 'drawing' ? 60 : 24);
  };
};

export const telephoneScenes: Record<string, Scene> = {
  'telephone:intro': inStudio(introScene('Doodle Telephone', [
    ['Draw', 'Choose a sentence and draw it. The next person sees only your drawing.'],
    ['Describe', 'Write what you see. Somebody draws your words, and so on.'],
    ['Laugh', 'Then we turn the pages together. Send hearts to the best ones.'],
  ])),
  'telephone:work': inStudio(work),
  'telephone:book': inStudio(book),
  'telephone:verdict': inStudio(verdict),
  'telephone:award': inStudio(award),
  'telephone:final': inStudio(podiumScene),
};
