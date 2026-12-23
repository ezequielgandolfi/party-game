import { escapes, rides, runs, type Gadget, type Trick } from '../../games/grandma/chase.ts';
import { DISTRICTS, distance, hopsFrom, stopAt, STOPS, type District, type Hop } from '../../games/grandma/town.ts';
import {
  GADGET_INFO, MODES, TRICKS, type Chase, type GrandmaPhone, type MeetPhone, type VolunteerPhone,
} from '../../games/grandma/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatarSvg } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { dogArt, grandmaFace, icon, iconArt, lines, stopArt, TINTS } from '../lib/grandma.ts';
import { finalScreen, introScreen, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './grandma.css';

interface Way { to: number; by: Chase['by'] | 'dog' }

const at = (n: number, art: string, dx = 0, dy = 0) => `<g transform="translate(${stopAt(n).x + dx} ${stopAt(n).y + dy})">${art}</g>`;
const LINES = lines(1.2);
const DISCS = new Map(STOPS.map((s) => [s.n, stopArt(s.n, 32)]));

/** The part of the town around a stop, with everything that can be reached from there. */
function around(state: PhoneState, d: GrandmaPhone, from: number, ways: Way[], picked: number | undefined, box: { width: number; height: number }) {
  const spots = (picked ? [from, picked] : [from, ...ways.map((w) => w.to)]).map(stopAt);
  const middle = (all: number[]) => (Math.min(...all) + Math.max(...all)) / 2;
  const spread = (all: number[]) => Math.max(...all) - Math.min(...all);
  const [xs, ys] = [spots.map((s) => s.x), spots.map((s) => s.y - 14)];
  const wanted = Math.min(box.width / (spread(xs) + 120), box.height / (spread(ys) + 150), 0.85);
  // Too far apart to read, so only the streets around are shown.
  const scale = Math.max(wanted, 0.44);
  const [w, tall] = [box.width / scale, box.height / scale];
  const [x0, y0] = [(wanted < scale ? stopAt(from).x : middle(xs)) - w / 2, (wanted < scale ? stopAt(from).y - 14 : middle(ys)) - tall / 2];
  /** Nothing is drawn in part, so that every number can be read. */
  const seen = (n: number, r = 34) => stopAt(n).x > x0 + r && stopAt(n).x < x0 + w - r && stopAt(n).y > y0 + r && stopAt(n).y < y0 + tall - r;
  const player = (id: string) => state.players.findIndex((p) => p.id === id);
  const pin = (id: string, n: number, i: number) => at(n, `<path d="M0 0L-22 -24a28 28 0 1 1 44 0z" fill="${TINTS[player(id)]}" stroke="#1d1a2f" stroke-width="4"/><svg x="-19" y="-65" width="38" height="40" viewBox="0 0 200 210" data-mood="idle">${avatarSvg(state.players[player(id)].look)}</svg>`, i * 30, -26);
  return `<svg viewBox="${x0} ${y0} ${w} ${tall}">${LINES}
    ${d.known.filter((n) => seen(n)).map((n) => at(n, '<circle r="48" fill="#ffc63a"/>')).join('')}
    ${ways.filter((v) => seen(v.to)).map(({ to }) => at(to, `<circle class="gmp-can" r="41" fill="none" stroke="#fff" stroke-width="7"/>`)).join('')}
    ${STOPS.filter((s) => seen(s.n)).map((s) => at(s.n, DISCS.get(s.n)!)).join('')}
    ${at(from, '<circle r="42" fill="none" stroke="#3fc7a0" stroke-width="11"/>')}
    ${picked && seen(picked) ? at(picked, '<circle r="43" fill="none" stroke="#f2553d" stroke-width="13"/>') : ''}
    ${d.things.map((t) => at(t.stop, `<g transform="scale(.8)">${iconArt(t.kind)}</g>`, -34, 34)).join('')}
    ${d.dog ? at(d.dog, `<g transform="scale(.85)">${dogArt()}</g>`, 64, 20) : ''}
    ${d.family.map((f, i) => pin(f.id, f.at, d.family.slice(0, i).filter((o) => o.at === f.at).length)).join('')}
    ${ways.map(({ to }) => at(to, `<circle r="52" fill="transparent" data-stop="${to}"/>`)).join('')}</svg>`;
}

const town: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const map = h('div.gmp-map');
  const note = h('p.gmp-note');
  const grid = h('div.gmp-grid');
  const tools = h('div.gmp-tools');
  const calm = h('div.gmp-calm');
  const play = h('div.gmp-play', {}, map, h('div.gmp-side', {}, note, grid, tools, calm));
  root.append(play);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.gmp-play, .gmp-side, .gmp-grid, .gmp-tools, .gmp-tool, .gmp-go, .gmp-calm, .gmp-note');

  let state = first;
  let turn = '';
  let open = false;
  let path: Way[] = [];
  let trick: Trick | undefined;
  let gadget: Gadget | undefined;
  let district: District | undefined;
  let asking = false;
  let dogs = false;
  let dog: number | undefined;

  const data = () => state.view.data as GrandmaPhone;
  const name = (id: string) => state.players.find((p) => p.id === id)!.name;
  const streets = (d: GrandmaPhone) => ({ blocked: d.things.filter((t) => t.kind === 'block').map((t) => t.stop), strike: d.strike });

  /** What can be chosen now, and from where. */
  function choices(d: GrandmaPhone): { from: number; ways: Way[] } {
    if (d.role === 'grandma') {
      const from = trick === 'double' && path.length ? path[0].to : d.at;
      return { from, ways: escapes(from, streets(d)).map(({ to, mode }) => ({ to, by: mode })) };
    }
    if (dogs) return { from: d.dog!, ways: runs(d.dog!).map((to) => ({ to, by: 'dog' })) };
    if (gadget === 'bike') return { from: d.at, ways: rides(d.at).map((to) => ({ to, by: 'bike' })) };
    return { from: d.at, ways: [...hopsFrom(d.at).map(({ to, mode }): Way => ({ to, by: mode })), { to: d.at, by: 'wait' }] };
  }

  /** A few words of help on each button. */
  function hint(d: GrandmaPhone, w: Way): [string, string] {
    if (d.role === 'grandma') {
      const near = [...d.family.map((f) => f.at)].filter((n) => n === w.to || distance(n, w.to) === 1).length;
      return near ? [`${near} near`, 'risk'] : ['quiet', 'calm'];
    }
    const mate = d.plans!.find((p) => p.to === w.to || p.dog === w.to);
    if (mate) return [name(mate.id), 'mate'];
    const soon = d.known.some((n) => escapes(n, streets(d)).some((hop) => hop.to === w.to));
    return soon ? ['maybe her', 'calm'] : ['not her', ''];
  }

  const same = (a: Way | undefined, b: Way) => a?.to === b.to && a.by === b.by;
  const current = () => (dogs ? dog && { to: dog, by: 'dog' as const } : path[path.length - 1]) || undefined;
  function choose(way: Way) {
    if (dogs) dog = way.to;
    else if (trick === 'double') path = path.length === 1 ? [path[0], way] : [way];
    else path = [way];
    draw();
  }

  function useTool(kind: Trick | Gadget) {
    if (kind in TRICKS) trick = trick === kind ? undefined : kind as Trick;
    else gadget = gadget === kind ? undefined : kind as Gadget;
    if (kind === 'double' || kind === 'bike') path = [];
    district = undefined;
    asking = gadget === 'neighbour';
    draw();
  }

  function send(d: GrandmaPhone) {
    if (d.role === 'grandma') ctx.act('go', { path: path.map(({ to, by }) => ({ to, mode: by as Hop['mode'] })), trick });
    else if (d.leader === state.me.id && !dogs) {
      dogs = true;
      draw();
    } else ctx.act('go', { ...path[0], gadget, district, dog });
  }

  function message(d: GrandmaPhone, complete: boolean): string {
    if (dogs) return dog ? 'Good boy! Send him?' : 'Now the dog. Where does he run?';
    if (asking) return 'Which part of town do you ask about?';
    if (d.role === 'grandma') {
      if (trick === 'double' && !complete) return path.length ? `First to ${path[0].to}. And then?` : 'Two moves. Where to first?';
      if (trick) return TRICKS[trick].hint;
      if (complete) return `To ${path[0].to}, ${MODES[path[0].by as Hop['mode']].by}?`;
      return d.shows ? `You are at ${d.at}. After this move, they see you!` : `You are at ${d.at}. Where to?`;
    }
    if (gadget === 'neighbour' && district) return `You ask about ${DISTRICTS[district].replace('The', 'the')}.`;
    if (gadget) return GADGET_INFO[gadget].hint;
    if (complete) return path[0].by === 'wait' ? `Stay at ${d.at}?` : `To ${path[0].to}, ${MODES[path[0].by as Hop['mode']].by}?`;
    return `You are at ${d.at}. Where do you go?`;
  }

  function drawMap(d: GrandmaPhone, from: number, ways: Way[], picked?: number) {
    const box = { width: Math.max(120, map.clientWidth), height: Math.max(80, map.clientHeight) };
    map.innerHTML = around(state, d, from, ways, picked, box);
    for (const el of map.querySelectorAll('[data-stop]')) el.addEventListener('click', () => {
      const way = ways.find((w) => w.to === Number(el.getAttribute('data-stop')));
      if (way && state.view.timer) choose(way);
    });
  }

  function rest(d: GrandmaPhone) {
    replace(grid);
    replace(tools);
    replace(note);
    const sent = d.phase === 'choose';
    play.classList.toggle('closed', d.role === 'grandma');
    if (d.role === 'grandma') {
      const place = h('b.gmp-place', {}, 'Hold to see where you are');
      const show = (on: boolean) => () => void (place.textContent = on ? `You ${sent ? 'leave' : 'are at'} ${d.at}` : 'Hold to see where you are');
      place.addEventListener('pointerdown', show(true));
      for (const end of ['pointerup', 'pointerleave', 'pointercancel']) place.addEventListener(end, show(false));
      const text = sent ? 'Your move is ready. Look innocent.' : ({ caught: 'They got you!', free: 'You are free!', crumbs: 'Those biscuits were good.', seen: 'They can see you now!', dog: 'Do not move. The dog is listening.' } as Record<string, string>)[d.news ?? ''] ?? 'Look at the TV. Keep a straight face.';
      replace(calm, h('div.gmp-face', { html: `<svg viewBox="-60 -68 120 124">${grandmaFace(d.news === 'caught' ? 'shock' : 'smug')}</svg>` }), h('p.gmp-text', {}, text), place, sent && h('button.gmp-undo', { onclick: () => ctx.act('undo') }, 'Change it'));
      return;
    }
    const c = d.chase;
    const plan = c && (c.by === 'wait' ? `You stay at ${c.to}.` : `You go to ${c.to}, ${MODES[c.by].by}.`);
    const text = sent ? `${plan} ${c?.dog ? `The dog runs to ${c.dog}.` : ''}` : d.news === 'caught' ? 'She has been caught!' : d.news === 'free' ? 'She got away!' : `You are at ${d.at}. Look at the TV!`;
    const mates = d.plans!.map((p) => `${name(p.id)}: ${p.to}`).join(', ');
    replace(calm, h('p.gmp-text', {}, text), sent && h('p.gmp-mates', {}, mates ? `The others: ${mates}` : 'Tell the others what they should do.'), sent && h('button.gmp-undo', { onclick: () => ctx.act('undo') }, 'Change it'));
    drawMap(d, d.at, [], sent && c?.to !== d.at ? c?.to : undefined);
  }

  function draw() {
    const d = data();
    const mine = d.role === 'grandma';
    const waiting = d.phase === 'choose' && !(mine ? d.flight : d.chase);
    play.classList.remove('closed');
    if (!waiting) {
      rest(d);
      fit();
      return;
    }
    if (mine && !open) {
      play.classList.add('closed');
      replace(note);
      replace(grid);
      replace(tools);
      replace(calm, h('div.gmp-face', { html: `<svg viewBox="-60 -68 120 124">${grandmaFace()}</svg>` }), h('p.gmp-text', {}, 'Your turn, Grandma. Is nobody looking at your phone?'),
        h('button.big.gmp-open', { onclick: () => { open = true; draw(); } }, 'Open my map'));
      fit();
      return;
    }
    replace(calm);
    const { from, ways } = choices(d);
    const complete = dogs ? !!dog : path.length === (trick === 'double' ? 2 : 1);
    note.textContent = message(d, complete);
    if (asking) {
      replace(grid, ...(Object.keys(DISTRICTS) as District[]).map((k) => h('button.gmp-way.gmp-part', { onclick: () => { district = k; asking = false; draw(); } }, DISTRICTS[k])));
      grid.dataset.many = '';
    } else {
      replace(grid, ...ways.map((w) => {
        const [text, tone] = hint(d, w);
        const by = w.by === 'dog' ? undefined : MODES[w.by];
        return h('button', { class: `gmp-way ${w.by} ${same(current(), w) ? 'picked' : ''}`, style: `--m:${by?.color ?? '#e8c79a'}`, 'aria-label': `${by?.label ?? 'Dog'} ${w.to}`, onclick: () => choose(w) },
          h('i', { html: w.by === 'dog' ? `<svg viewBox="-50 -46 114 90">${dogArt()}</svg>` : icon(w.by) }), h('b.display', {}, String(w.to)), h('small', { class: tone }, text));
      }));
      grid.dataset.many = ways.length > 9 ? 'yes' : '';
    }
    const kinds = dogs ? [] : mine ? (Object.keys(TRICKS) as Trick[]) : d.gadgets!;
    const send2 = dogs || !(d.leader === state.me.id);
    replace(tools,
      dogs && h('button.gmp-tool', { onclick: () => { dogs = false; draw(); } }, h('span', {}, 'Back')),
      ...kinds.map((k) => {
        const left = mine ? d.tricks![k as Trick] : 1;
        const off = !left || (k === 'disguise' && !d.shows);
        return h('button', { class: `gmp-tool ${k === trick || k === gadget ? 'on' : ''} ${k}`, disabled: off, 'aria-label': mine ? TRICKS[k as Trick].label : GADGET_INFO[k as Gadget].label, onclick: () => useTool(k) },
          h('i', { html: icon(k) }), mine ? h('small', {}, `x${left}`) : h('span', {}, GADGET_INFO[k as Gadget].label));
      }),
      h('button.gmp-go', { disabled: !complete || (gadget === 'neighbour' && !district), onclick: () => send(d) }, send2 ? 'Go!' : 'Next: dog'));
    fit();
    drawMap(d, from, ways, complete && current()?.to !== from ? current()?.to : undefined);
  }

  const resize = () => (root.isConnected ? draw() : removeEventListener('resize', resize));
  addEventListener('resize', resize);
  requestAnimationFrame(() => root.isConnected && draw());

  let shown = '';
  return (next) => {
    state = next;
    const d = data();
    clock.set(next.view.timer);
    root.classList.toggle('gmp-idle', !next.view.timer);
    if (turn !== `${d.turn}`) {
      turn = `${d.turn}`;
      open = dogs = asking = false;
      path = [];
      trick = gadget = district = dog = undefined;
    }
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    if (d.flight || d.chase) dogs = asking = false;
    draw();
  };
};

const meet: Screen = (root, first) => {
  const d = first.view.data as MeetPhone;
  const [g] = d.gadgets ?? [];
  root.append(h('div.gmp-meet', {}, ...(d.role === 'grandma' ? [
    h('div.gmp-face', { html: `<svg viewBox="-60 -68 120 124">${grandmaFace('glad')}</svg>` }),
    h('b.gmp-big', {}, 'You are Grandma!'), h('p', {}, 'Hide from your family, and stay free until the last turn.'), h('p', {}, 'Nobody may see your phone.'),
  ] : [
    h('b.gmp-big', {}, `Catch ${d.name}!`), h('p', {}, 'End your move on the same stop as Grandma. Talk to the others.'),
    g && h('div.gmp-gift', {}, h('i', { html: icon(g) }), h('span', {}, h('b', {}, `You have: ${GADGET_INFO[g].label}`), h('small', {}, GADGET_INFO[g].hint), h('small', {}, 'Once in this round.'))),
  ])));
};

const volunteer: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const box = h('div.gmp-meet');
  root.append(box);
  return (state) => {
    clock.set(state.view.timer);
    const { candidate, answer } = state.view.data as VolunteerPhone;
    if (!candidate) replace(box, h('b.gmp-big', {}, 'You have been Grandma already'), h('p', {}, 'Now somebody else has to run.'));
    else if (answer !== undefined) replace(box, h('b.gmp-big', {}, answer ? 'You are ready to run' : 'You would rather hunt'), h('p', {}, 'Look at the TV.'));
    else replace(box, h('b.gmp-big', {}, 'Do you want to be Grandma?'), h('p', {}, 'She hides alone from everybody else.'), h('button.big', { onclick: () => ctx.act('answer', true) }, 'Yes, let me run!'), h('button.quiet', { onclick: () => ctx.act('answer', false) }, 'No, I want to hunt'));
  };
};

const recap: Screen = (root, first) => {
  const { points } = first.view.data as { points: number };
  root.append(h('div.gmp-meet', {}, h('b.gmp-big', {}, 'Look at the TV!'), h('p', {}, 'That is where she really was.'), h('b.gmp-big', {}, points ? `+${points} points` : 'No points this time')));
};

export const grandmaScreens: Record<string, Screen> = {
  'grandma:intro': introScreen,
  'grandma:volunteer': volunteer,
  'grandma:meet': meet,
  'grandma:town': town,
  'grandma:recap': recap,
  'grandma:scores': scoresScreen('Nothing this round'),
  'grandma:final': finalScreen('She will never let you forget it'),
};
