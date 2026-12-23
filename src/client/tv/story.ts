import { LAUGH, SPOKEN, type CoverView, type GapKind, type PartView, type StoryTv } from '../../games/story/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace, replay } from '../lib/dom.ts';
import { propArt, settingArt } from '../lib/story.ts';
import { finalScene, introScene, roundTag, scoresScene } from './common.ts';
import { byId, confetti, statusRow, timerBadge, voteCount, type Scene } from './scenes.ts';
import './story.css';

const data = (s: TvState) => s.view.data as StoryTv;
const name = (s: TvState, id: string) => byId(s, id).name;
const quoted = (kind: GapKind, answer: string) => (SPOKEN.includes(kind) ? `“${answer}”` : answer);
const PER_PAGE = 2;

/** Every letter has its place from the start, so the lines don't jump while it types. */
const typing = (text: string, msPerLetter: number) =>
  h('span', {}, ...[...text].map((letter, i) => h('span.st-letter', { style: `animation-delay:${i * msPerLetter}ms` }, letter)));

const cover = (c: CoverView, cls = '', withLine = false) =>
  h('div.st-cover', { class: `st-cover ${cls}`, 'data-art': c.art },
    h('div.st-frame', { html: settingArt(c.art) }),
    h('div.st-name.display', { 'data-long': c.title.length > 24 }, c.title),
    withLine && h('div.st-quote.st-ink', { 'data-long': c.line.length > 36 }, c.line));

const ROBOT = '<svg viewBox="0 0 70 74"><path d="M35 16V7" stroke="#5d7186" stroke-width="5"/><circle cx="35" cy="6" r="6" fill="#f2553d"/><rect x="7" y="16" width="56" height="52" rx="11" fill="#8297ab"/><circle cx="23" cy="38" r="10" fill="#fff"/><circle cx="47" cy="38" r="10" fill="#fff"/><path d="M12 28h22v9H12zM36 28h22v9H36z" fill="#5d7186"/><circle cx="23" cy="41" r="4" fill="#1d1a2f"/><circle cx="47" cy="41" r="4" fill="#1d1a2f"/><path d="M22 58h26" stroke="#1d1a2f" stroke-width="5" stroke-linecap="round"/></svg>';
const QUILL = '<svg viewBox="0 0 120 150"><path d="M20 142Q34 70 104 6q18 60-34 96-20 12-38 14l-8 28z" fill="#fff6e0" stroke="#1d1a2f" stroke-width="5" stroke-linejoin="round"/><path d="M24 138Q44 80 92 28M48 92l34-10M62 70l30-10" fill="none" stroke="#1d1a2f" stroke-width="4" stroke-linecap="round"/></svg>';

const write: Scene = (root, first) => {
  const d0 = data(first);
  const books = d0.books.map((b, i) => {
    const pages = Array.from({ length: b.of }, () => h('i'));
    return { pages, el: h('div.st-blank', { style: `--i:${i}` }, h('div.st-mark.display', {}, '?'), h('div.st-quill', { html: QUILL }), h('div.st-pages', {}, ...pages)) };
  });
  const people = statusRow(first);
  const pips = d0.writers.map((w) => {
    const dots = Array.from({ length: w.of }, () => h('i'));
    people.row.querySelector(`[data-id="${w.id}"]`)!.append(h('div.st-pips', {}, ...dots));
    return dots;
  });
  people.row.style.setProperty('--n', String(first.players.length));
  people.row.style.setProperty('--side', `${Math.max(96, 860 - first.players.length * 130)}px`);
  root.append(roundTag(`Round ${d0.round} of ${d0.rounds}`, d0.multiplier),
    h('h2.st-title.display', {}, 'Write! Nobody knows the story'),
    h('p.st-sub', {}, `Your answers disappear into ${d0.books.length} secret stories. Short is fine.`),
    h('div.st-blanks', {}, ...books.map((b) => b.el)), people.row);
  const clock = timerBadge(root);
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    people.update(state, d.done);
    d.books.forEach((b, i) => books[i].pages.forEach((page, n) => page.classList.toggle('full', n < b.written)));
    d.writers.forEach((w, i) => pips[i].forEach((dot, n) => dot.classList.toggle('full', n < w.written)));
  };
};

const STAYS: GapKind[] = ['who', 'with', 'where', 'thing', 'news', 'end'];

/** What stands on the page so far. Whoever speaks or acts is there, even if the story never introduced them. */
function propsOf(parts: PartView[]) {
  const shown = parts.filter((p) => p.answer !== undefined).map((p) => p.kind);
  const latest = shown[shown.length - 1];
  const props = new Set(shown.filter((k) => STAYS.includes(k)));
  if (shown.includes('say') || shown.includes('do')) props.add('who');
  if (shown.includes('reply')) props.add('with');
  if (latest) props.add(latest);
  return { props, latest };
}

const tale: Scene = (root, first) => {
  const { tale: t0 } = data(first);
  if (!t0) return;
  const picture = h('div.st-picture', { html: settingArt(t0.art) });
  const stage = picture.querySelector('.st-props')!;
  const page = h('div.st-page');
  const flip = h('div.st-flip');
  const number = h('div.st-number');
  const laughter = h('div.st-laughter');
  const book = h('div.st-book', {}, h('div.st-left', {}, picture), h('div.st-right', {}, h('div.st-head.display', {}, t0.title), page, number), flip, laughter);
  const readerFace = h('div.st-reader-face');
  const readerText = h('div.st-reader-text');
  const reader = h('div.st-reader', {}, readerFace, readerText);
  root.append(roundTag(`Story ${t0.number} of ${t0.count}`), book, reader);

  const closed = data(first).stage === 'cover';
  const big = h('div.st-closed', {}, cover({ title: t0.title, art: t0.art, line: '', best: false }, 'huge'), h('div.st-by'));
  if (closed) {
    root.classList.add('closed');
    root.append(big);
  }
  const drawn = new Map<GapKind, Element>();
  let open = -1;
  let readBy = '';
  let laughs = 0;
  let blocks: { gap: HTMLElement; ha: HTMLElement; answer?: string }[] = [];

  function draw(parts: PartView[]) {
    const { props, latest } = propsOf(parts);
    for (const [kind, el] of drawn) {
      if (props.has(kind)) continue;
      el.remove();
      drawn.delete(kind);
    }
    for (const kind of props) {
      if (drawn.has(kind)) continue;
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      el.setAttribute('class', `st-prop st-prop-${kind}`);
      el.innerHTML = propArt(kind, t0!.art);
      stage.append(el);
      drawn.set(kind, el);
      if (kind === 'wrong') replay(picture, 'st-shake');
    }
    drawn.get('who')?.classList.toggle('talks', latest === 'say' || latest === 'do');
    drawn.get('with')?.classList.toggle('talks', latest === 'reply');
  }

  function turnTo(spread: number, parts: PartView[]) {
    if (open >= 0) replay(flip, 'turning');
    open = spread;
    blocks = [];
    replace(page);
    add(parts);
  }
  function add(parts: PartView[]) {
    const alone = open * PER_PAGE === t0!.of - 1;
    parts.slice(open * PER_PAGE + blocks.length, (open + 1) * PER_PAGE).forEach((part) => {
      const gap = h('div.st-gap', {}, h('i.st-wait'));
      const ha = h('b.st-ha.display');
      blocks.push({ gap, ha });
      page.append(h('div.st-part', { class: `st-part ${alone ? 'alone' : ''}` }, h('div.st-fixed', {}, typing(part.text, 48)), gap, ha));
    });
  }

  return (state) => {
    const { tale: t, stage: now } = data(state);
    if (!t) return;
    root.dataset.stage = now;
    if (closed && now !== 'cover') root.classList.remove('closed');
    const who = byId(state, t.reader);
    if (readBy !== t.reader) {
      readBy = t.reader;
      replace(readerFace, avatar(who, 'happy'));
      replace(big.lastElementChild!, h('span', {}, 'Read out loud by'), avatar(who, 'happy'), h('b', {}, who.name));
    }
    const reading = now === 'reading' || now === 'shown';
    reader.classList.toggle('live', reading);
    replace(readerText, h('b', {}, reading ? `${who.name}, read it out loud!` : now === 'end' ? `Thank you, ${who.name}` : 'Norbert reads'),
      h('span', {}, reading ? 'The words are on your phone' : now === 'end' ? 'A round of applause, please' : `${who.name} is next`));
    draw(t.parts);
    if (!t.parts.length) return;
    const spread = Math.floor((t.parts.length - 1) / PER_PAGE);
    if (spread !== open) turnTo(spread, t.parts);
    else add(t.parts);
    number.textContent = `Part ${t.parts.length} of ${t.of}`;
    blocks.forEach((block, i) => {
      const part = t.parts[open * PER_PAGE + i];
      if (part.answer !== undefined && block.answer === undefined) {
        block.answer = part.answer;
        block.gap.dataset.size = part.answer.length > 34 ? 'long' : '';
        replace(block.gap, h('span.st-ink', {}, typing(quoted(part.kind, part.answer), 70)));
      }
      block.ha.textContent = part.laughs ? `${LAUGH} x${part.laughs}` : '';
    });
    if (now === 'end' && !page.querySelector('.st-finis') && blocks.length === 1) page.append(h('div.st-finis.display', {}, 'The End', h('i')));
    const all = t.parts.reduce((sum, p) => sum + p.laughs, 0);
    for (; laughs < all; laughs++) {
      const ha = h('b.display', { style: `left:${60 + Math.random() * 760}px;--turn:${Math.random() * 50 - 25}deg` }, LAUGH);
      laughter.append(ha);
      setTimeout(() => ha.remove(), 1500);
    }
  };
};

const vote: Scene = (root, first) => {
  const { covers } = data(first);
  const count = voteCount();
  const title = h('h2.st-title.display', {}, 'Which story was the best?');
  root.append(title, h('p.st-sub', {}, 'Gold for the best, silver for the second. You may vote for any of them.'),
    h('div.st-covers', { 'data-count': covers.length }, ...covers.map((c, i) => h('div.st-spot', { style: `--i:${i}` }, cover(c, '', true)))), count.el);
  const clock = timerBadge(root);
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('counting', d.stage === 'count');
    if (d.stage === 'count') count.el.textContent = 'Counting the medals...';
    else count.set(d.done.length, state.players.length);
  };
};

const medals = (gold: number, silver: number) => h('div.st-medals', {},
  gold > 0 && h('span.st-gold', {}, `${gold} gold`), silver > 0 && h('span.st-silver', {}, `${silver} silver`));

const best: Scene = (root, first) => {
  const { best: b } = data(first);
  if (!b) return;
  root.append(h('div.st-winner', {}, cover(b, 'huge'), h('div.st-ribbon.display', {}, 'Best story'), medals(b.gold, b.silver)),
    h('div.st-credits', {}, h('h2.display', {}, 'And this is who wrote it'), ...b.credits.map((c, i) => h('div.st-credit', { style: `--i:${i}` },
      h('div.st-ink', { 'data-size': c.answer.length > 38 ? 'long' : '' }, quoted(c.kind, c.answer)),
      c.author ? avatar(byId(first, c.author), 'happy') : h('div.st-robot', { html: ROBOT }),
      h('b', {}, c.author ? name(first, c.author) : 'Norbert'), h('div.st-plus.display', {}, c.author ? `+${b.points}` : '')))));
  confetti(root, 40);
};

const lines: Scene = (root, first) => {
  const d0 = data(first);
  const count = voteCount();
  root.append(h('h2.st-title.display', {}, 'Which line was the best?'),
    h('div.st-lines', {}, ...d0.lines.map((l, i) => h('div.st-line', { style: `--i:${i}` }, h('small', {}, l.text),
      h('div.st-ink', { 'data-size': l.answer.length > 38 ? 'long' : '' }, quoted(l.kind, l.answer))))), count.el);
  const clock = timerBadge(root);
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('counting', d.stage === 'count');
    if (d.stage === 'count') count.el.textContent = 'Counting the medals...';
    else count.set(d.done.length, state.players.length);
  };
};

const award: Scene = (root, first) => {
  const favourites = data(first).lines.filter((l) => l.award!.favourite);
  const others = data(first).lines.filter((l) => !l.award!.favourite);
  const credits = favourites.map(() => h('div.st-writer'));
  const rest = h('div.st-rest');
  root.append(h('h2.st-title.display', {}, favourites.length > 1 ? 'The favourite lines' : 'The favourite line'),
    h('div.st-famous', { 'data-count': favourites.length }, ...favourites.map((l, i) => h('div.st-fame', {}, h('small', {}, l.text),
      h('div.st-ink', { 'data-size': l.answer.length > 38 ? 'long' : '' }, quoted(l.kind, l.answer)), medals(l.award!.gold, l.award!.silver), credits[i]))), rest);
  let shown = '';
  return (state) => {
    const d = data(state);
    if (shown === d.stage) return;
    shown = d.stage;
    const written = d.stage === 'author';
    favourites.forEach((l, i) => {
      const { author, points } = d.lines.find((x) => x.id === l.id)!.award!;
      if (!written) replace(credits[i], h('span', {}, 'Written by...'));
      else if (author) replace(credits[i], avatar(byId(state, author), 'happy'), h('b', {}, name(state, author)), h('div.st-plus.display', {}, `+${points}`));
      else replace(credits[i], h('b', {}, 'Norbert. No points for you.'));
    });
    if (!written) return;
    replace(rest, ...others.map((l) => {
      const { author, points } = d.lines.find((x) => x.id === l.id)!.award!;
      return h('div.st-also', {}, h('div.st-ink', {}, quoted(l.kind, l.answer)), h('span', {}, author ? name(state, author) : 'Norbert', !!author && points > 0 && h('b', {}, ` +${points}`)));
    }));
    if (favourites.some((l) => d.lines.find((x) => x.id === l.id)!.award!.author)) confetti(root, 50);
  };
};

const shelf: Scene = (root, first) => {
  const { covers } = data(first);
  root.append(h('h2.st-title.display', {}, 'Your collected works'),
    h('div.st-shelf.small', {}, ...covers.filter((c) => !c.best).map((c, i) => h('div.st-spot', { style: `--i:${i}` }, cover(c, 'small')))),
    h('div.st-shelf', {}, ...covers.filter((c) => c.best).map((c, i) => h('div.st-spot', { style: `--i:${i + 3}` }, cover(c, 'wide', true), h('div.st-ribbon.display', {}, 'Best story')))));
};

export const storyScenes: Record<string, Scene> = {
  'story:intro': introScene('What Happened Next', [
    ['Write', 'Answer small questions. Your answers land in stories that nobody has seen.'],
    ['Read', 'One of you reads them out loud. Press the button when you laugh.'],
    ['Vote', 'The best story and the best line win points for their writers.'],
  ]),
  'story:write': write,
  'story:tale': tale,
  'story:vote': vote,
  'story:best': best,
  'story:lines': lines,
  'story:award': award,
  'story:scores': scoresScene('The bestseller list'),
  'story:shelf': shelf,
  'story:final': finalScene,
};
