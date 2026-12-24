import { FLOORS, GADGETS, heartsFor, STEP_MS, WALK_MS, type MuseumTv } from '../../games/afterdark/view.ts';
import { floorArt, gadgetArt, GUARD, lightArt, lightsArt, mapSvg, middle, PAINTING, planArt, thingsArt, TINTS } from '../lib/afterdark.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { HEART } from '../lib/cellar.ts';
import { h } from '../lib/dom.ts';
import * as audio from './audio.ts';
import { introScene, recordScene } from './common.ts';
import { put, walk } from './pieces.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './afterdark.css';

const SCALE = 1.62;
const OVER = { plan: '', act: '', out: 'Out!', late: 'Sunrise!', caught: 'Caught!' };

const floor: Scene = (root, first) => {
  const d = first.view.data as MuseumTv;
  const clock = first.view.timer && timerBadge(root);
  const light = h('div.afterdark-layer');
  const things = h('div.afterdark-layer');
  const plans = h('div.afterdark-layer');
  const spot = (room: number, i?: number) => {
    const { x, y } = middle(room);
    // Up to four thieves share a room, each in a corner.
    return i === undefined ? { x: x * SCALE, y: (y - 6) * SCALE } : { x: (x + (i % 2 ? 25 : -25)) * SCALE, y: (y + (i > 1 ? 26 : -20)) * SCALE };
  };
  const thieves = d.thieves.map((t, i) => {
    const face = avatar(byId(first, t.id));
    const el = h('div.afterdark-thief', { style: `--tint:${TINTS[i]}` }, face, h('i.afterdark-loot', { html: `<svg viewBox="-40 -34 80 68">${PAINTING}</svg>` }));
    put(el, spot(t.at, i));
    return { face, el };
  });
  const guards = d.guards.map((g) => {
    const el = h('div.afterdark-guard', { html: GUARD });
    put(el, spot(g.at));
    return el;
  });
  const map = h('div.afterdark-map', {}, h('div.afterdark-layer', { html: mapSvg(floorArt(d)) }), light, things, plans, ...guards, ...thieves.map((t) => t.el));
  const hearts = Array.from({ length: heartsFor(d.thieves.length) }, () => h('i', { html: HEART }));
  const rounds = h('b.display');
  const roundsText = h('span');
  const todo = h('p.afterdark-todo');
  const over = h('div.afterdark-over.display');
  const rows = d.thieves.map((t, i) => {
    const face = avatar(byId(first, t.id));
    const gadgets = h('span.afterdark-gadgets');
    const state = h('small');
    const score = h('b.display');
    return { face, gadgets, state, score, el: h('div.afterdark-row', { style: `--tint:${TINTS[i]}` }, face, h('div', {}, h('b', {}, byId(first, t.id).nick), state), gadgets, score) };
  });
  root.append(map, over, h('div.afterdark-side', {}, h('div.round-tag', {}, `Floor ${d.floor} of ${FLOORS}`), h('div.afterdark-hearts', {}, ...hearts),
    h('div.afterdark-rounds', {}, rounds, roundsText), todo, ...rows.map((r) => r.el)));

  let playing: MuseumTv['act'];
  let drawn = false;
  const later = (ms: number, fn: () => void) => setTimeout(() => root.isConnected && fn(), ms);

  function play(act: NonNullable<MuseumTv['act']>) {
    const mark = (room: number, text: string) => {
      const el = h('div.afterdark-mark.display', {}, text);
      map.append(el);
      put(el, spot(room));
      later(1400, () => el.remove());
    };
    const spotted = (step: number) => act.seen.filter((s) => s.step === step).forEach((s) => {
      mark(s.room, '!');
      audio.sfx('whistle');
      setMood(thieves[d.thieves.findIndex((t) => t.id === s.id)].face, 'panic');
    });
    act.thieves.forEach(({ path }, i) => void walk(thieves[i].el, path.map((r) => spot(r, i)), { ms: WALK_MS / Math.max(2, path.length - 1), hop: 0 }));
    later(WALK_MS * 0.8, () => {
      act.noises.forEach((room) => mark(room, '?'));
      spotted(0);
    });
    act.guards.forEach((path, i) => later(WALK_MS, () => void walk(guards[i], path.map((r) => spot(r)), { ms: STEP_MS, hop: 12 })));
    act.lights.slice(1).forEach((rooms, i) => later(WALK_MS + (i + 0.7) * STEP_MS, () => {
      light.innerHTML = mapSvg(lightArt(rooms));
      spotted(i + 1);
    }));
  }

  return (state) => {
    clock?.set(state.view.timer);
    const now = state.view.data as MuseumTv;
    const { stage, act, painting } = now;
    if (act) {
      if (playing) return;
      playing = act;
      plans.textContent = '';
      play(act);
      if (drawn) return;
    } else playing = undefined;
    drawn = true;
    light.innerHTML = mapSvg(lightsArt(now));
    things.innerHTML = mapSvg(thingsArt(now));
    plans.innerHTML = mapSvg(planArt(now));
    if (!act) now.guards.forEach((g, i) => put(guards[i], spot(g.at)));
    now.thieves.forEach((t, i) => {
      const { face, gadgets, state: doing, score, el } = rows[i];
      if (!act) put(thieves[i].el, spot(t.at, i));
      thieves[i].el.classList.toggle('afterdark-carries', painting.by === t.id);
      thieves[i].el.classList.toggle('afterdark-boxed', t.plan?.gadget === 'box');
      const mood = stage === 'out' ? 'happy' : stage === 'plan' || act ? 'idle' : 'panic';
      setMood(thieves[i].face, mood);
      setMood(face, mood);
      gadgets.innerHTML = t.gadgets.map((g) => gadgetArt[g]).join('');
      doing.textContent = stage !== 'plan' ? '' : t.ready ? 'Ready' : t.plan ? (t.plan.gadget ? GADGETS[t.plan.gadget].name : t.plan.loud ? 'Will run' : 'Will sneak') : 'Thinking...';
      score.textContent = String(t.score);
      el.classList.toggle('away', !byId(state, t.id).connected);
    });
    hearts.forEach((el, i) => el.classList.toggle('afterdark-lost', i >= now.hearts));
    rounds.textContent = String(now.roundsLeft);
    roundsText.textContent = now.roundsLeft === 1 ? 'round until sunrise' : 'rounds until sunrise';
    const on = now.switches.filter((s) => !s.off).length;
    todo.textContent = stage !== 'plan' && !act ? '' : painting.by ? 'Everybody back to the lift! The guards are faster now.' : now.alarm ? 'Somebody has to pick up the painting again.' : on ? `Turn off ${on} more ${on === 1 ? 'switch' : 'switches'} to stop the lasers.` : 'The lasers are off. Take the painting!';
    over.textContent = OVER[stage];
    if (stage !== 'plan' && !act) root.querySelector('.timer')?.remove();
  };
};

export const afterdarkScenes: Record<string, Scene> = {
  'afterdark:intro': introScene('Museum After Dark', [
    ['Look', 'Guards walk in circles. They see their room and the next one.'],
    ['Sneak', 'One room is silent. Two rooms are loud, and a guard comes to look.'],
    ['Steal', 'Turn off the switches, take the painting, and meet in the lift.'],
  ]),
  'afterdark:floor': floor,
  'afterdark:final': recordScene('The museum is closed'),
};
