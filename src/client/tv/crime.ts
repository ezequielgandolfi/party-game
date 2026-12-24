import { ESCAPE, STARS, type Accused, type CardView, type CrimeTv, type EndView, type PageView, type Role, type SuspectView } from '../../games/crime/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood, type Mood } from '../lib/avatar.ts';
import { BADGE, CHALK, CONE, DESK_LAMP, icon, portrait, RAINY_WINDOW, ROLE_ICON, RUNNER, STEPS_ART } from '../lib/crime.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './crime.css';

const data = (s: TvState) => s.view.data as CrimeTv;
const art = (cls: string, html: string) => h(`i.${cls}`, { html });

const faceOf = (state: TvState, s: SuspectView, mood: Mood = 'idle') =>
  h('div.crime-face', {}, s.face ? h('i', { html: portrait(s.face) }) : avatar(byId(state, s.id), mood));
const photo = (state: TvState, s: SuspectView, mood?: Mood) => h('div.crime-photo', {}, faceOf(state, s, mood));
const suspectOf = (d: CrimeTv, id: string) => d.suspects.find((s) => s.id === id)!;
const cardsOf = (d: CrimeTv, a: Accused): [CardView, CardView] => {
  const s = suspectOf(d, a.suspect);
  return [s.weapons.find((c) => c.id === a.weapon)!, s.evidence.find((c) => c.id === a.evidence)!];
};
const cardRow = (c: CardView, kind: 'weapon' | 'trace') => h(`div.crime-card.crime-${kind}`, {}, art('crime-icon', icon(c.icon)), h('span', {}, c.name));
const names = (state: TvState, ids: string[]) => ids.map((id) => byId(state, id).name).join(' and ');

const story: Scene = (root, first) => {
  const d = data(first);
  const v = d.victim!;
  root.append(art('crime-window', RAINY_WINDOW), h('div.crime-floor'), art('crime-chalk', CHALK),
    ...[1, 2, 3].map((n) => h(`i.crime-cone.crime-cone-${n}`, { html: CONE(n) })),
    h('div.crime-victim', {}, h('div.crime-photo', {}, h('div.crime-face', { html: portrait(v.face) })), h('b', {}, v.name)),
    h('div.crime-brief', {}, h('small', {}, `Case ${d.case} of ${d.cases}`), h('h2.display', {}, 'The victim'), h('p', {}, v.text), h('p', {}, v.find)));
};

const lineup: Scene = (root, first) => {
  const d = data(first);
  const n = d.suspects.length;
  const expert = byId(first, d.expert);
  root.append(h('div.crime-heights'), h('h2.crime-title.display', {}, 'Everybody had a reason'),
    h('div.crime-expert', {}, avatar(expert, 'happy'), h('div', {}, h('b', {}, expert.name), h('span', {}, 'is the expert')), art('crime-role-icon', ROLE_ICON.expert)),
    h('div.crime-line', { 'data-count': n <= 5 ? n : 'many', style: `--columns:${n <= 5 ? n : Math.ceil(n / 2)}` }, ...d.suspects.map((s, i) =>
      h('div.crime-suspect', { style: `--i:${i}` }, photo(first, s), h('b', {}, s.name), s.job && h('em', {}, s.job), h('p', {}, s.motive)))));
};

const ROLES: Record<Role, [name: string, many: string, text: string]> = {
  expert: ['Expert', 'Experts', 'Knows it all, and may not talk'],
  murderer: ['Murderer', 'Murderers', 'Must not be found'],
  accomplice: ['Accomplice', 'Accomplices', 'Knows it all, and helps the murderer'],
  witness: ['Witness', 'Witnesses', 'Knows who, but not how, and has to hide'],
  detective: ['Detective', 'Detectives', 'Find out who did it, and how'],
};

const role: Scene = (root, first) => {
  const d = data(first);
  const faces = first.players.map((p) => ({ id: p.id, el: h('div.crime-reader', {}, avatar(p), h('b', {}, p.name)) }));
  root.append(h('h2.crime-title.display', {}, 'Who are you?'), h('p.crime-hint', {}, 'Hold the card on your phone to read it. Do not show it to anybody.'),
    h('div.crime-cast', {}, ...d.roles!.map(([r, count]) => {
      const [one, many, text] = ROLES[r];
      return h('div.crime-part', { 'data-role': r }, art('crime-part-icon', ROLE_ICON[r]), h('b', {}, count > 1 ? `${count} ${many}` : one), h('span', {}, text));
    })),
    h('div.crime-readers', {}, ...faces.map((f) => f.el)));
  const clock = timerBadge(root);
  return (state) => {
    clock.set(state.view.timer);
    for (const { id, el } of faces) el.classList.toggle('crime-on', data(state).ready.includes(id));
  };
};

/** One page of the report. All options stay readable, because what the expert did not choose is a hint too. */
function pageCard(page: PageView) {
  const options = page.options.map((text) => h('span', {}, h('u'), text));
  const el = h('div.crime-page', { class: `crime-page ${page.extra ? 'crime-extra' : ''}` }, h('b', {}, page.title), h('div.crime-options', {}, ...options));
  const show = (mark: number | undefined, busy: boolean) => {
    el.classList.toggle('crime-marked', mark !== undefined);
    el.classList.toggle('crime-busy', busy);
    options.forEach((o, i) => o.classList.toggle('crime-tick', i === mark));
  };
  return { id: page.id, el, show };
}

function escapeTrack() {
  const runner = art('crime-runner', RUNNER);
  const el = h('div.crime-track', {}, h('b', {}, 'The murderer is running'), h('div.crime-road', {}, runner,
    ...ESCAPE.map((name, i) => h('div.crime-stop', {}, h('i', { html: STEPS_ART[i] }), h('span', {}, name)))), h('p', {}, 'One step for each new page, and one for each mistake.'));
  return { el, set: (at: number) => void (runner.style.left = `${at * 20}%`) };
}

const ARGUE = ['Argue! What fits?', 'Argue again!', 'Argue one last time!'];
const sizeOf = (n: number) => (n <= 3 ? 'three' : n === 4 ? 'four' : n <= 6 ? 'six' : 'nine');

const board: Scene = (root, first) => {
  const d = data(first);
  const files = d.suspects.map((s) => {
    const badge = !d.coop && art('crime-badge', BADGE);
    const ready = h('em.crime-ready', {}, 'Ready');
    const el = h('div.crime-file', {}, h('i.crime-pin'), h('div.crime-head', {}, photo(first, s), h('div.crime-name', {}, h('b', {}, s.name), h('small', {}, s.job ?? ''), ready), badge),
      h('div.crime-cards', {}, h('div.crime-column', {}, ...s.weapons.map((c) => cardRow(c, 'weapon'))), h('div.crime-column', {}, ...s.evidence.map((c) => cardRow(c, 'trace')))));
    return { id: s.id, el, badge, ready };
  });
  const track = escapeTrack();
  const slip = h('div.crime-slip');
  const note = d.coop ? h('div.crime-file.crime-chase', {}, h('i.crime-pin'), track.el, slip)
    : files.length === 5 && h('div.crime-file.crime-note', {}, h('i.crime-pin'), h('b', {}, 'One person,'), h('b', {}, 'one weapon,'), h('b', {}, 'one piece of evidence.'), h('p', {}, 'All three must be right.'));
  const expert = byId(first, d.expert);
  const report = h('div.crime-report', { 'data-pages': d.pages.length });
  const status = h('b');
  const detail = h('span');
  const tries = h('div.crime-tries');
  root.append(h('div.crime-cork'), h('div.crime-glow'), h('div.crime-wall', { 'data-size': sizeOf(d.suspects.length) }, ...files.map((f) => f.el), note),
    h('div.crime-by', {}, avatar(expert), h('div', {}, h('b', {}, `${expert.name} knows it`), h('span', {}, 'and may not talk')), art('crime-role-icon', ROLE_ICON.expert)),
    report, tries, h('div.crime-status', {}, status, detail));
  const clock = timerBadge(root);
  let pages: ReturnType<typeof pageCard>[] = [];
  let tried = -1;
  return (state) => {
    const v = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('crime-timed', Boolean(state.view.timer));
    if (v.pages.map((p) => p.id).join() !== pages.map((p) => p.id).join()) {
      const old = pages;
      pages = v.pages.map((p) => old.find((o) => o.id === p.id) ?? pageCard(p));
      if (old.length) for (const p of pages) if (!old.includes(p)) p.el.classList.add('crime-arrives');
      replace(report, ...pages.map((p) => p.el));
    }
    v.pages.forEach((p, i) => pages[i].show(p.mark, p.id === v.page));
    const arguing = v.step === 'argue' || v.step === 'last';
    for (const f of files) {
      if (f.badge) f.badge.classList.toggle('crime-used', !v.badges.includes(f.id));
      f.ready.classList.toggle('crime-on', arguing && v.ready.includes(f.id));
    }
    track.set(v.escape);
    const { warrant } = v;
    slip.classList.toggle('crime-on', Boolean(warrant));
    track.el.style.visibility = warrant ? 'hidden' : '';
    if (warrant) {
      const [weapon, trace] = cardsOf(v, warrant);
      replace(slip, h('b', {}, `Arrest ${suspectOf(v, warrant.suspect).name}?`), cardRow(weapon, 'weapon'), cardRow(trace, 'trace'), h('p', {}, `${byId(state, warrant.by).name} signed. Who signs next to it?`));
    }
    status.textContent = v.step === 'pick' ? 'Pick two cards each' : v.step === 'mark' ? 'The report is written'
      : v.step === 'swap' ? 'A new page arrives' : v.step === 'last' ? 'Last chance! Accuse!' : ARGUE[v.round - 1];
    detail.textContent = v.step === 'pick' ? 'For one of you, it is real.' : v.step === 'mark' ? 'Which cards could it mean?'
      : v.step === 'swap' ? 'It replaces an old one.' : v.step === 'last' ? 'No more pages will come.' : v.coop && v.ready.length ? `${names(state, v.ready)} said enough.` : `Round ${v.round} of ${v.rounds}. Accuse by phone.`;
    if (tried !== v.wrong.length) {
      tried = v.wrong.length;
      replace(tries, ...v.wrong.slice(-3).map((w) => {
        const [weapon, trace] = cardsOf(v, w);
        return h('div', {}, h('s', {}, `${suspectOf(v, w.suspect).name}, ${weapon.name}, ${trace.name}`));
      }));
    }
  };
};

const lights = () => h('div.crime-lights', {}, h('i'), h('i'));

const claim: Scene = (root, first) => {
  const d = data(first);
  const c = d.claim!;
  const s = suspectOf(d, c.suspect);
  const [weapon, trace] = cardsOf(d, c);
  const accusers = c.by.map((id) => avatar(byId(first, id), 'happy'));
  const suspect = photo(first, s, 'panic');
  const title = h('h2.crime-title.display');
  const stamp = h('div.crime-verdict.display');
  root.append(h('div.crime-dark'), lights(), title,
    h('div.crime-accuser', { 'data-count': c.by.length }, h('div', {}, ...accusers), h('b', {}, names(first, c.by)), h('span', {}, d.coop ? 'sign the warrant' : 'puts down a badge'), art('crime-big-badge', BADGE)),
    h('div.crime-case', {}, h('div.crime-accused', {}, suspect, h('b', {}, s.name)),
      h('div.crime-proof', {}, h('small', {}, 'with'), cardRow(weapon, 'weapon'), h('small', {}, 'and left behind'), cardRow(trace, 'trace')), stamp));
  let shown = '';
  return (state) => {
    const { stage } = data(state).claim!;
    if (stage === shown) return;
    shown = stage;
    root.dataset.stage = stage;
    title.textContent = stage === 'claim' ? 'An accusation!' : stage === 'suspense' ? 'Is that what happened?' : stage === 'right' ? 'That is exactly it!' : 'Something is not right';
    if (stage !== 'right' && stage !== 'wrong') return;
    stamp.textContent = stage === 'right' ? 'Guilty!' : 'Wrong!';
    for (const a of accusers) setMood(a, stage === 'right' ? 'happy' : 'sad');
    const face = suspect.querySelector<HTMLElement>('.avatar');
    if (face) setMood(face, stage === 'right' ? 'sad' : 'happy');
    if (stage === 'right') confetti(root, 40);
  };
};

const hunt: Scene = (root, first) => {
  const d = data(first).hunt!;
  const murderer = byId(first, d.murderer);
  const title = h('h2.crime-title.display');
  const text = h('p.crime-hint');
  const faces = d.suspects.map((id) => ({ id, el: h('div.crime-hidden', {}, avatar(byId(first, id), 'panic'), h('b', {}, byId(first, id).name)) }));
  root.append(h('div.crime-dark'), title, text,
    h('div.crime-hunter', {}, avatar(murderer, 'idle'), h('b', {}, murderer.name), art('crime-role-icon', ROLE_ICON.murderer)),
    h('div.crime-hiding', { 'data-many': d.suspects.length > 5 }, ...faces.map((f) => f.el)));
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    const v = data(state).hunt!;
    clock.set(state.view.timer);
    root.classList.toggle('crime-timed', Boolean(state.view.timer));
    if (v.stage === shown) return;
    shown = v.stage;
    root.dataset.stage = v.stage;
    title.textContent = v.stage === 'choosing' ? 'Who is the witness?' : v.stage === 'said' ? 'Is it this one?' : v.stage === 'found' ? 'The witness is found!' : v.guess ? 'Wrong person!' : 'No answer!';
    text.textContent = v.stage === 'choosing' ? `${murderer.name} walks free with one right guess.${v.accomplice ? ` ${byId(state, v.accomplice).name} was the accomplice, and may help.` : ''}`
      : v.stage === 'said' ? '' : v.stage === 'found' ? 'Without a witness, there is no trial.' : `The witness was ${byId(state, v.witness!).name}. The case is solved.`;
    for (const { id, el } of faces) {
      el.classList.toggle('crime-aimed', id === v.guess);
      el.classList.toggle('crime-seen', id === v.witness);
      setMood(el.firstChild as HTMLElement, v.stage === 'choosing' || v.stage === 'said' ? 'panic' : v.stage === 'found' ? 'sad' : 'happy');
    }
  };
};

const starRow = (count: number) => h('div.crime-stars', {}, ...Array.from({ length: STARS }, (_, i) =>
  h('i', { class: i < count ? 'crime-on' : '', style: `--i:${i}`, html: '<svg viewBox="0 0 100 96"><path d="M50 4l14 30 33 4-24 23 6 33-29-16-29 16 6-33L3 38l33-4z" stroke="#1d1a2f" stroke-width="5" stroke-linejoin="round"/></svg>' })));

const AT: EndView['stage'][] = ['murderer', 'weapon', 'evidence', 'roles'];

const end: Scene = (root, first) => {
  const d = data(first);
  const s = suspectOf(d, d.end!.solution.suspect);
  const { solved } = d.end!;
  const slot = (cls: string, label: string) => {
    const el = h(`div.crime-shown.${cls}`, {}, h('small', {}, label));
    return { el, set: (c: CardView) => el.classList.contains('crime-on') || (el.classList.add('crime-on'), el.append(art('crime-huge', icon(c.icon)), h('b', {}, c.name))) };
  };
  const [weapon, trace] = [slot('crime-left', 'The weapon'), slot('crime-right', 'Left behind')];
  const last = h('div.crime-last');
  root.append(h('div.crime-dark'), h('div.crime-beam'), lights(), h('h2.crime-title.display', {}, solved ? 'Case solved!' : 'Got away with it!'),
    art('crime-chalk', CHALK), h('div.crime-culprit', {}, photo(first, s, solved ? 'sad' : 'happy'), h('b', {}, s.name), h('span', {}, 'did it')), weapon.el, trace.el, last);
  root.classList.add(solved ? 'crime-solved' : 'crime-free');
  let done = false;
  return (state) => {
    const { end: v } = data(state);
    root.dataset.stage = v!.stage;
    if (AT.indexOf(v!.stage) > 0) weapon.set(v!.solution.weapon!);
    if (AT.indexOf(v!.stage) > 1) trace.set(v!.solution.evidence!);
    if (v!.stage !== 'roles' || done) return;
    done = true;
    if (d.coop) replace(last, starRow(v!.stars ?? 0), h('p', {}, solved ? 'Faster and without mistakes gives more stars.' : 'The train has left, and so has the murderer.'));
    else {
      replace(last, ...v!.roles!.map((r, i) => h('div.crime-was', { style: `--i:${i}`, 'data-role': r.role }, avatar(byId(state, r.id), r.points ? 'happy' : 'idle'), art('crime-role-icon', ROLE_ICON[r.role]),
        h('b', {}, byId(state, r.id).name), h('span', {}, ROLES[r.role][0]), h('em', {}, r.points ? `+${r.points}` : ''))));
    }
    if (solved) confetti(root, 40);
  };
};

const RANKS: [from: number, name: string][] = [[9, 'Legends of the police'], [7, 'Chief inspectors'], [4, 'Decent detectives'], [1, 'Traffic police'], [0, 'Ex-detectives']];

const final: Scene = (root, first) => {
  const { stars } = data(first);
  if (!data(first).coop) return finalScene(root, first);
  const total = stars!.reduce((a, b) => a + b, 0);
  root.append(h('div.crime-cork'), h('div.crime-glow'), h('h2.crime-title.display', {}, RANKS.find(([from]) => total >= from)![1]),
    h('p.crime-hint', {}, `${total} of ${stars!.length * STARS} stars`),
    h('div.crime-folders', {}, ...stars!.map((n, i) => h('div.crime-folder', { style: `--i:${i}` }, h('i.crime-pin'), h('small', {}, `Case ${i + 1}`), starRow(n), h('b', {}, n ? 'Solved' : 'Escaped')))),
    h('div.crime-team', {}, ...first.players.map((p) => h('div', {}, avatar(p, total ? 'happy' : 'sad'), art('crime-badge', BADGE), h('b', {}, p.name)))));
  if (total >= 4) confetti(root);
};

export const crimeScenes: Record<string, Scene> = {
  'crime:intro': (root, first) => {
    root.append(art('crime-lamp', DESK_LAMP));
    return introScene('Crime Scene', [
      ['Read', 'The expert knows the truth, but only ticks boxes in a report.'],
      ['Argue', 'Which weapon and which evidence on the wall fit those hints?'],
      ['Accuse', 'Name the person, the weapon and the evidence. All must be right.'],
    ])(root, first);
  },
  'crime:story': story,
  'crime:lineup': lineup,
  'crime:role': role,
  'crime:board': board,
  'crime:claim': claim,
  'crime:hunt': hunt,
  'crime:end': end,
  'crime:scores': scoresScene('What justice is worth'),
  'crime:final': final,
};
