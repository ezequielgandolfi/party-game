import type { CreditsView, FighterView, Job, RingView, ShirtsTv, Task } from '../../games/shirts/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { modelArt, tee, teeIcon } from '../lib/shirts.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { fly } from './fly.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './shirts.css';

const data = (s: TvState) => s.view.data as ShirtsTv;
const art = (cls: string, html: string) => h(`div.${cls}`, { html });
const INK = '#1d1a2f';

const FACTORY = `<svg viewBox="0 0 1920 1080" aria-hidden="true">
  <path d="M0 0h1920v700H0z" fill="#8d3d22"/><path d="M0 100h1920M0 200h1920M0 300h1920M0 400h1920M0 500h1920" stroke="#7a3119" stroke-width="6"/>
  <path d="M120 0v100M420 0v100M720 0v100M1020 0v100M1320 0v100M1620 0v100M270 100v100M570 100v100M870 100v100M1170 100v100M1470 100v100M1770 100v100M120 200v100M420 200v100M1320 200v100M1620 200v100M270 300v100M1470 300v100M1770 300v100" stroke="#7a3119" stroke-width="6"/>
  <g stroke="${INK}" stroke-width="8"><path d="M716 214h300v180H716zM1064 214h250v180h-250z" fill="#8fd3e8"/><path d="M866 214v180M716 304h300M1189 214v180M1064 304h250" fill="none"/></g>
  <path d="M732 380l70-80 40 40 60-70 98 110zM1080 380l60-50 50 30 60-60 50 80z" fill="#5e8fa3"/>
  <path d="M0 214h70q40 0 40 40v180M1920 150h-90q-50 0-50 50v90" fill="none" stroke="${INK}" stroke-width="52"/><path d="M0 214h70q40 0 40 40v180M1920 150h-90q-50 0-50 50v90" fill="none" stroke="#6c8097" stroke-width="36"/>
  <path d="M0 640h1920v440H0z" fill="#5a2a1c"/><path d="M0 640h1920v16H0z" fill="#3d1a10"/><path d="M0 860h1920M260 660l-160 420M760 660l-60 420M1240 660l60 420M1700 660l160 420" stroke="#4a2115" stroke-width="6"/>
</svg>`;

const BELT = `<svg viewBox="0 0 1920 120" aria-hidden="true"><path d="M-20 6h1960v64H-20z" fill="#3a3560" stroke="${INK}" stroke-width="8"/>
  ${Array.from({ length: 17 }, (_, i) => `<g class="shirts-roller" style="transform-origin:${i * 120}px 38px"><circle cx="${i * 120}" cy="38" r="24" fill="#8297ab" stroke="${INK}" stroke-width="7"/><path d="M${i * 120 - 13} 38h26" stroke="${INK}" stroke-width="7"/></g>`).join('')}</svg>`;

/** Ink tanks that bubble, with the funnel for the drawings. */
const TANKS = `<svg viewBox="0 0 520 380" aria-hidden="true"><g stroke="${INK}" stroke-width="8" stroke-linejoin="round">
  <path d="M30 380v-60h460v60z" fill="#6c8097"/>${[['#e0402a', 40], ['#f0a800', 190], ['#2f7fd6', 340]].map(([c, x], i) => `<rect x="${x}" y="70" width="130" height="250" rx="26" fill="#dcefF7"/><path d="M${Number(x) + 5} ${150 + i * 26}q32-18 62 0t58 0v${132 - i * 26}q0 32-26 32h-68q-26 0-26-32z" fill="${c}" stroke="none"/><rect x="${x}" y="70" width="130" height="250" rx="26" fill="none"/><path d="M${Number(x) + 24} 100v70" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`).join('')}
  <path d="M200 6h110l-30 44v22h-50V50z" fill="#ffc63a"/></g>
  ${[90, 120, 230, 270, 390, 420].map((x, i) => `<circle class="shirts-bubble" style="animation-delay:${-i * 0.55}s" cx="${x}" cy="290" r="${7 + (i % 3) * 3}" fill="#fff" opacity=".6"/>`).join('')}</svg>`;

/** A sewing machine with a tired face. */
const SEWER = `<svg viewBox="0 0 620 420" aria-hidden="true"><g stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
  <path d="M60 420v-46h500v46z" fill="#8f2f3f"/><path d="M420 374V190H190v70H96V130q0-70 70-70h330q54 0 54 54v260z" fill="#f2553d"/><path d="M96 130q0-70 70-70h330q54 0 54 54v14H96z" fill="#ff8a6b" stroke="none"/>
  <path d="M120 260h50v26h-50z" fill="#c9d6e2"/><g class="shirts-needle"><path d="M145 262v84" stroke-width="12"/><path d="M145 262v84" stroke="#e8f4fa" stroke-width="5"/><path d="M122 344h46v12h-46z" fill="#c9d6e2"/></g>
  <circle cx="486" cy="240" r="46" fill="#ffc63a"/><g class="shirts-wheel"><path d="M486 200v80M446 240h80"/></g>
  <path d="M286 60V28h52v32z" fill="#3fc7a0"/><path d="M286 38h52M286 50h52" stroke-width="4"/><path d="M286 44Q180 10 145 130" fill="none" stroke="#3fc7a0" stroke-width="5"/>
  <circle cx="250" cy="124" r="30" fill="#fff"/><circle cx="340" cy="124" r="30" fill="#fff"/><circle cx="246" cy="132" r="11" fill="${INK}"/><circle cx="336" cy="132" r="11" fill="${INK}"/><path d="M216 112q34-24 68 0M306 112q34-24 68 0" fill="#d9432c"/><path d="M274 176q22-12 44 0" fill="none"/></g></svg>`;

const PRESS = `<svg viewBox="0 0 420 420" aria-hidden="true"><g stroke="${INK}" stroke-width="8" stroke-linejoin="round">
  <path d="M30 420V60h60v360zM330 420V60h60v360z" fill="#6c8097"/><path d="M10 20h400v66H10z" fill="#ffc63a"/><path d="M40 86l40-66M120 86l40-66M200 86l40-66M280 86l40-66M360 86l40-66" stroke-width="16"/>
  <g class="shirts-stamp"><path d="M184 86h52v130h-52z" fill="#c9d6e2"/><path d="M100 210h220v56H100z" fill="#3fc7a0"/><circle cx="170" cy="238" r="9" fill="${INK}"/><circle cx="250" cy="238" r="9" fill="${INK}"/><path d="M196 248q14 8 28 0" fill="none" stroke-width="6"/></g></g></svg>`;

const BOX = `<svg viewBox="0 0 160 130" aria-hidden="true"><path d="M8 34h144v90H8z" fill="#d9a066" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M8 34L30 8h100l22 26z" fill="#eabf8c" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M66 8h28v64H66z" fill="#f2553d"/><path d="M66 34h28" stroke="${INK}" stroke-width="5"/></svg>`;
const PAGE = `<svg viewBox="0 0 90 110" aria-hidden="true"><path d="M8 8h56l18 18v76H8z" fill="#fff6e0" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="M22 72q12-34 24-12t22-10" fill="none" stroke="#f2553d" stroke-width="7" stroke-linecap="round"/></svg>`;

const HEADLINES: Record<Task, [string, string]> = {
  draw: ['Draw pictures for shirts', 'Anything you like. Somebody else will use them.'],
  write: ['Now write some slogans', 'Short, silly, and good under any picture'],
  mix: ['Sew a shirt together', 'Your phone has pictures and slogans by the others'],
};

const factory = (task: Task): Scene => (root, first) => {
  const d0 = data(first);
  const [headline, hint] = HEADLINES[task];
  const title = d0.theme && task === 'draw' ? d0.theme : headline;
  const mixing = task === 'mix';
  // Nobody should recognise a colour, so the belt always shows the same shirts.
  const riders = [0, 3, 1, 5, 2, 4].map((color, i) => h('div.shirts-rider', { html: teeIcon(color), style: `animation-delay:${-i * 4}s` }));
  const target = art(mixing ? 'shirts-sewer' : 'shirts-tanks', mixing ? SEWER : TANKS);
  const boxes = h('div.shirts-boxes');
  root.append(art('shirts-wall', FACTORY), h('div.shirts-line', {}, ...riders), art('shirts-belt', BELT), boxes,
    mixing ? art('shirts-tanks', TANKS) : art('shirts-sewer', SEWER), target, art('shirts-press', PRESS),
    h('div.shirts-sign', {}, h('div.display', { 'data-long': title.length > 28 }, title), h('div', {}, d0.theme ? (task === 'draw' ? 'One new drawing each. More if you are quick.' : d0.theme) : hint)));
  const desks = first.players.map((p) => {
    const face = avatar(p);
    const pips = h('div.shirts-pips');
    return { id: p.id, face, pips, count: d0.workers!.find((w) => w.id === p.id)!.count,
      el: h('div.shirts-desk', {}, face, h('div.shirts-top', {}, h('b', {}, p.name), pips)) };
  });
  root.append(h('div.shirts-desks', { 'data-crowd': desks.length > 6 }, ...desks.map((d) => d.el)));
  const clock = timerBadge(root);
  const deliver = async (from: HTMLElement) => {
    await fly(root, art(mixing ? 'shirts-parcel' : 'shirts-page', mixing ? teeIcon(0) : PAGE), from, target, 800);
    if (!mixing || !root.isConnected) return;
    const box = h('div.shirts-box', { html: BOX, onanimationend: () => box.remove() });
    boxes.append(box);
  };
  return (state) => {
    clock.set(state.view.timer);
    const { workers, of } = data(state);
    for (const desk of desks) {
      const { count, done } = workers!.find((w) => w.id === desk.id)!;
      if (count > desk.count) void deliver(desk.face);
      if (count !== desk.count || !desk.pips.childElementCount) {
        replace(desk.pips, ...Array.from({ length: Math.max(of!, count) }, (_, i) => h('i', { class: i < count ? 'on' : '' })));
      }
      desk.count = count;
      setMood(desk.face, done ? 'happy' : 'idle');
      desk.el.classList.toggle('done', done);
      desk.el.classList.toggle('away', !byId(state, desk.id).connected);
    }
  };
};

const FORM = `<svg viewBox="0 0 900 640" aria-hidden="true"><path d="M20 20h860v560l-43 34-43-34-43 34-43-34-43 34-43-34-43 34-43-34-43 34-43-34-43 34-43-34-43 34-43-34-43 34-43-34-43 34-43-34-43 34-43-34z" fill="#fff6e0" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
  <path d="M70 150h760M70 440h420" stroke="#d8c9a4" stroke-width="7"/><path d="M70 480h300M70 516h360" stroke="#d8c9a4" stroke-width="7" stroke-dasharray="40 16"/></svg>`;
const PHONE = `<svg viewBox="0 0 420 420" aria-hidden="true"><g stroke="${INK}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><path d="M70 380q-10-150 90-190h100q100 40 90 190z" fill="#f2553d"/><circle cx="210" cy="290" r="62" fill="#fff6e0"/><circle cx="190" cy="282" r="8" fill="${INK}"/><circle cx="232" cy="282" r="8" fill="${INK}"/><path d="M190 316q20-12 42 0" fill="none"/>
  <g class="shirts-horn"><path d="M40 170q-10-90 170-90t170 90q-40 24-90 6-6-40-80-40t-80 40q-50 18-90-6z" fill="#c93f34"/><path d="M20 60l30 24M210 14v34M400 60l-30 24" stroke="#ffc63a" stroke-width="14"/></g></g></svg>`;

const order: Scene = (root, first) => {
  root.append(art('shirts-wall', FACTORY), art('shirts-belt', BELT), art('shirts-ringer', PHONE),
    h('div.shirts-order', {}, art('shirts-form', FORM), h('div.shirts-order-title.display', {}, 'New order'),
      h('div.shirts-order-text', {}, data(first).theme!), h('div.shirts-urgent.display', {}, 'Urgent')),
    h('div.shirts-order-how', {}, 'One more drawing each, and some more slogans'));
};

// The ring

const RING = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><path d="M0 0h1920v1080H0z" fill="#2b1a33"/>
  ${Array.from({ length: 34 }, (_, i) => { const [x, y] = [(i * 59 + (i % 2) * 24) % 1960, 470 + (i % 3) * 66]; return `<path d="M${x - 40} ${y + 150}q0-96 40-96t40 96z" fill="${['#4b2f57', '#40284c', '#56385f'][i % 3]}"/><circle cx="${x}" cy="${y + 36}" r="27" fill="${['#4b2f57', '#40284c', '#56385f'][i % 3]}"/>`; }).join('')}
  <path d="M0 780h1920v300H0z" fill="#1d1a2f"/><path d="M170 690h1580l170 260H0z" fill="#dfe9ee"/><path d="M170 690h1580l24 38H146z" fill="#b9cbd6"/><path d="M0 950h1920v130H0z" fill="#b8552f"/><path d="M0 950h1920v16H0z" fill="#7a3119"/>
  <ellipse cx="960" cy="830" rx="420" ry="74" fill="none" stroke="#b8552f" stroke-width="14" opacity=".35"/>
  <path d="M150 400q810 26 1620 0" stroke="#f2553d" stroke-width="13" fill="none"/><path d="M150 500q810 26 1620 0" stroke="#fff6e0" stroke-width="13" fill="none"/><path d="M150 600q810 26 1620 0" stroke="#5cb8ff" stroke-width="13" fill="none"/>
  <g stroke="${INK}" stroke-width="8"><path d="M124 350h44v360h-44z" fill="#f2553d"/><path d="M1752 350h44v360h-44z" fill="#5cb8ff"/><path d="M116 336h60v34h-60zM1744 336h60v34h-60z" fill="#ffc63a"/></g></svg>`;
const ROSETTE = `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M34 62L18 114l20-10 12 14 12-14 20 10-16-52z" fill="#c93f34" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M50 4l12 9 15-2 6 14 14 6-2 15 7 12-10 11 0 15-15 3-9 12-14-6-14 6-9-12-15-3 0-15L6 58l7-12-2-15 14-6 6-14 15 2z" fill="#ffc63a" stroke="${INK}" stroke-width="5" stroke-linejoin="round" transform="translate(4 3) scale(.92)"/><path d="M50 32l7 14 16 2-11 11 3 15-15-7-14 7 3-15-12-11 16-2z" fill="#fff6e0"/></svg>`;
const BELL = `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 8v14" stroke="${INK}" stroke-width="10"/><path d="M14 88q12-14 12-34 0-34 34-34t34 34q0 20 12 34z" fill="#ffc63a" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><circle cx="60" cy="98" r="11" fill="#c93f34" stroke="${INK}" stroke-width="6"/></svg>`;

const JOB_TITLES: Record<Job, string> = { drew: 'Drawn by', wrote: 'Words by', made: 'Designed by' };
const JOBS: Job[] = ['drew', 'wrote', 'made'];

/** Who did what, for the first `known` of the three. */
const creditList = (state: TvState, credits: CreditsView, known = JOBS.length) => h('div.shirts-credits', {}, ...JOBS.map((job, i) => {
  const p = credits[job] ? byId(state, credits[job]!) : undefined;
  const isKnown = i < known;
  return h('div.shirts-credit', { class: `shirts-credit ${isKnown ? 'known' : ''}` },
    isKnown && p ? avatar(p, 'happy') : h('div.shirts-nobody.display', {}, isKnown ? 'N' : '?'),
    h('div', {}, h('small', {}, JOB_TITLES[job]), h('b', {}, isKnown ? p?.name ?? 'Norbert' : '...')));
}));

const figure = (fighter: FighterView, pixels: number) =>
  h('div.shirts-figure', {}, art('shirts-model', modelArt(fighter.model, fighter.shirt.color)), tee(pixels, fighter.shirt, true).el);

function corner(name: string) {
  const spot = h('div.shirts-spot');
  const votes = h('div.shirts-votes');
  const wins = h('div.shirts-wins');
  const el = h('div.shirts-corner', { class: `shirts-corner ${name}` }, spot, votes, wins);
  let id = 0;
  let shown = -1;
  return {
    el,
    update(f: FighterView | undefined, stage: string) {
      if (!f) return;
      if (f.id !== id) {
        for (const old of [...spot.children] as HTMLElement[]) {
          old.classList.add('gone');
          setTimeout(() => old.remove(), 600);
        }
        id = f.id;
        shown = -1;
        spot.append(figure(f, 640));
      }
      if ((f.votes ?? -1) !== shown) {
        shown = f.votes ?? -1;
        replace(votes, ...Array.from({ length: Math.max(0, shown) }, (_, i) => h('div.shirts-vote', { html: ROSETTE, style: `animation-delay:${0.2 + i * 0.22}s` })));
      }
      const streak = f.won && stage !== 'result' && stage !== 'out' ? 0 : f.streak;
      wins.textContent = streak ? `${streak} ${streak === 1 ? 'win' : 'wins'}` : '';
      wins.classList.toggle('on', streak > 0);
      el.classList.toggle('won', !!f.won);
      el.classList.toggle('lost', f.won === false);
      el.classList.toggle('out', stage === 'out' && f.won === false);
    },
  };
}

function boutTitle(ring: RingView, round: number) {
  if (ring.kind === 'final') return 'The grand final';
  return `Tournament ${round + 1}`;
}

function middle(state: TvState, ring: RingView): (Node | string | false)[] {
  const [left] = ring.fighters;
  switch (ring.stage) {
    case 'open': return [];
    case 'show': return [h('div.shirts-vs.display', {}, 'VS')];
    case 'vote': return [h('div.shirts-call.display', {}, 'Vote!'), h('div.shirts-note', {}, 'Which one is better?'),
      h('div.shirts-ballots', {}, ...Array.from({ length: ring.voters }, (_, i) => h('i', { class: i < ring.voted ? 'on' : '' })))];
    case 'count': return [h('div.shirts-call.display', {}, 'The votes')];
    case 'judge': return [h('div.shirts-call.display', {}, left.votes ? 'A tie!' : 'No votes!'), h('div.shirts-note', {}, 'Norbert has to decide')];
    case 'result': return [h('div.shirts-arrow', { class: `shirts-arrow ${left.won ? '' : 'flip'}` }), h('div.shirts-call.display', {}, ring.kind === 'final' ? 'Champion!' : 'Winner!')];
    case 'out': {
      const loser = left.won ? ring.fighters[1] : left;
      return [h('div.shirts-sheet', { class: `shirts-sheet ${left.won ? 'flip' : ''}` }, h('div.shirts-sheet-title', {}, 'Who made the loser?'), creditList(state, loser.credits!),
        h('div.shirts-paid', {}, loser.points ? `+${loser.points} for each job` : 'No points at all'))];
    }
  }
}

const ringScene: Scene = (root, first) => {
  const { round, theme } = data(first);
  const [left, right] = [corner('left'), corner('right')];
  const title = h('b.display');
  const line = h('span');
  const centre = h('div.shirts-centre');
  const welcome = h('div.shirts-welcome', {}, art('shirts-bell', BELL), h('div.display', {}, `Tournament ${round + 1}`), h('p', {}, theme ?? 'First every shirt fights once. Then the winners fight until one is left.'));
  root.append(art('shirts-ring', RING), h('div.shirts-beam.left'), h('div.shirts-beam.right'), left.el, right.el,
    h('div.shirts-board', {}, title, line), centre, welcome);
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    const ring = data(state).ring!;
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    root.classList.toggle('waiting', ring.stage === 'open');
    left.update(ring.fighters[0], ring.stage);
    right.update(ring.fighters[1], ring.stage);
    title.textContent = boutTitle(ring, round);
    line.textContent = ring.kind === 'final' ? '500 points for each job' : ring.number ? `Fight ${ring.number} of ${ring.of}${ring.kind === 'belt' ? ': winner stays' : ''}` : '';
    const key = `${ring.number}${ring.stage}${ring.voted}`;
    if (key === shown) return;
    const fresh = !shown.startsWith(`${ring.number}${ring.stage}`);
    shown = key;
    replace(centre, ...middle(state, ring));
    centre.classList.toggle('still', !fresh);
    if (fresh && ring.stage === 'result') confetti(root, ring.kind === 'final' ? 80 : 24);
    if (ring.stage === 'show') root.querySelectorAll('.confetti').forEach((c) => c.remove());
  };
};

const PODIUM = `<svg viewBox="0 0 700 150" aria-hidden="true"><path d="M60 40h580l50 110H10z" fill="#ffc63a" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><ellipse cx="350" cy="40" rx="292" ry="30" fill="#ffe28a" stroke="${INK}" stroke-width="9"/></svg>`;

const champion: Scene = (root, first) => {
  const { champion: winner, round } = data(first);
  const list = h('div.shirts-label');
  root.append(art('shirts-ring', RING), h('div.shirts-beam.middle'), art('shirts-podium', PODIUM), h('div.shirts-hero', {}, figure(winner!, 700)),
    h('div.shirts-hero-title.display', {}, `Champion of tournament ${round + 1}`), list);
  confetti(root, 50);
  let shown = -1;
  return (state) => {
    const { champion: now, known } = data(state);
    if (known === shown) return;
    shown = known!;
    replace(list, creditList(state, now!.credits!, known), now!.points !== undefined && h('div.shirts-paid', {}, `+${now!.points} for each job`));
    const latest = list.querySelectorAll('.known');
    latest[latest.length - 1]?.classList.add('fresh');
  };
};

const GALLERY = `<svg viewBox="0 0 1920 1080" aria-hidden="true"><path d="M0 0h1920v860H0z" fill="#7b2d3b"/><path d="M0 0h1920v860H0z" fill="none"/>
  ${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 120 + 60} 0v860" stroke="#6b2331" stroke-width="46"/>`).join('')}<path d="M0 800h1920v60H0z" fill="#4a1722"/><path d="M0 860h1920v220H0z" fill="#a3693a"/><path d="M0 940h1920M0 1010h1920" stroke="#8a5529" stroke-width="6"/>
  <path d="M470 0h400l170 860H300z" fill="#fff6e0" opacity=".13"/></svg>`;
const FRAME = `<svg viewBox="0 0 800 800" aria-hidden="true"><g stroke="${INK}" stroke-width="8" stroke-linejoin="round"><path d="M20 20h760v760H20z" fill="#d9a441"/><path d="M64 64h672v672H64z" fill="#f7dc8a"/><path d="M92 92h616v616H92z" fill="#35506b"/></g>
  ${[[42, 42], [758, 42], [42, 758], [758, 758]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="36" fill="#ffc63a" stroke="${INK}" stroke-width="8"/><circle cx="${x}" cy="${y}" r="13" fill="#d9a441"/>`).join('')}</svg>`;

const hall: Scene = (root, first) => {
  const { champion: winner } = data(first);
  root.append(art('shirts-ring', GALLERY), h('div.shirts-framed', {}, art('shirts-frame', FRAME), h('div.shirts-hung', {}, tee(760, winner!.shirt).el)),
    h('div.shirts-plaque', {}, h('div.shirts-plaque-title.display', {}, 'Hall of fame'), h('p', {}, 'Shirt of the year'), creditList(first, winner!.credits!)),
    h('div.shirts-visitors', {}, ...first.players.map((p) => avatar(p, Object.values(winner!.credits!).includes(p.id) ? 'happy' : 'idle'))));
  confetti(root, 50);
};

export const shirtsScenes: Record<string, Scene> = {
  'shirts:intro': introScene('Shirt Factory', [
    ['Create', 'Draw pictures and write slogans for shirts. Anything you like.'],
    ['Sew', 'Combine a picture and a slogan by the others into one shirt.'],
    ['Fight', 'Shirts fight in the ring, and you vote. All who helped get points.'],
  ]),
  'shirts:draw': factory('draw'),
  'shirts:write': factory('write'),
  'shirts:mix': factory('mix'),
  'shirts:ring': ringScene,
  'shirts:champion': champion,
  'shirts:order': order,
  'shirts:hall': hall,
  'shirts:scores': scoresScene('The payroll'),
  'shirts:final': finalScene,
};
