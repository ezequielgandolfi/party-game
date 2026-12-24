import { pick, shuffle } from '../../server/random.ts';
import { CHANGE_KINDS, COLORS, FLOOR, KINDS, VISITORS, WIDTH, type Change, type Kind, type Room, type Thing, type Visitor } from './rooms.ts';

export interface Trouble {
  kind: Change;
  /** The thing as it is now. Without it, the thing is gone. */
  now?: Thing;
  /** The thing that changed. Not for something new. */
  id?: number;
}

const infoOf = (kind: Thing['kind']) => (kind in KINDS ? KINDS[kind as Kind] : { ...VISITORS[kind as Visitor], layer: 'floor' as const });

/** The hotel as it should be tonight. The colours are different every time. */
export function furnish({ places, tops }: Room): Thing[] {
  let id = 0;
  const things: Thing[] = [];
  for (const [kind, x, y] of places) things.push({ id: id++, kind, x, y, color: pick(COLORS), size: 1 });
  for (const [kind, on, dx] of tops) {
    const under = places[on];
    things.push({ id: id++, kind, x: under[1] + dx, y: under[2] - KINDS[under[0]].h + (KINDS[under[0]].holds ?? 0), color: pick(COLORS), size: 1 });
  }
  return things;
}

function box({ kind, x, y, size }: Thing) {
  const { w, h } = infoOf(kind);
  return { left: x - (w * size) / 2, right: x + (w * size) / 2, top: y - h * size, bottom: y };
}

/** How much of the smaller one is behind or in front of the other. */
export function overlap(a: Thing, b: Thing) {
  const [p, q] = [box(a), box(b)];
  const width = Math.min(p.right, q.right) - Math.max(p.left, q.left);
  const height = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
  if (width <= 0 || height <= 0) return 0;
  return (width * height) / Math.min((p.right - p.left) * (p.bottom - p.top), (q.right - q.left) * (q.bottom - q.top));
}

function isFree(thing: Thing, others: Thing[], most = 0.12) {
  const { left, right, top } = box(thing);
  if (left < 20 || right > WIDTH - 20 || top < 70) return false;
  return others.every((o) => o.id === thing.id || infoOf(o.kind).layer === 'rug' || overlap(thing, o) <= most);
}

const holder = (small: Thing, things: Thing[]) =>
  things.find((t) => infoOf(t.kind).layer !== 'small' && box(t).top === small.y && Math.abs(t.x - small.x) < infoOf(t.kind).w / 2);

function firstFree(make: () => Thing, others: Thing[], most?: number) {
  for (let i = 0; i < 60; i++) {
    const thing = make();
    if (isFree(thing, others, most)) return thing;
  }
  return undefined;
}

const between = (from: number, to: number) => Math.round(from + Math.random() * (to - from));

function moved(thing: Thing, things: Thing[]) {
  const { layer, w } = infoOf(thing.kind);
  if (layer === 'small') {
    const under = holder(thing, things)!;
    const room = infoOf(under.kind).w / 2 - w / 2;
    // Too close to where it was, nobody can see it.
    return firstFree(() => ({ ...thing, x: under.x + between(-room, room) }), [...things, { ...thing, id: -1, size: 0.75 }], 0);
  }
  const old = { ...thing, id: -1 };
  return firstFree(() => ({ ...thing, x: thing.x + pick([-1, 1]) * between(120, 420), y: layer === 'wall' ? thing.y + between(-40, 60) : thing.y }), layer === 'wall' ? [...things, old] : things, 0.15);
}

function change(thing: Thing, kind: Change, things: Thing[]): Trouble | undefined {
  const { layer, plain, round, h, w } = infoOf(thing.kind) as (typeof KINDS)[Kind];
  const holding = things.some((t) => t !== thing && infoOf(t.kind).layer === 'small' && holder(t, things) === thing);
  const done = (now?: Thing): Trouble => ({ kind, now, id: thing.id });
  if (kind === 'color') return plain ? undefined : done({ ...thing, color: pick(COLORS.filter((c) => c !== thing.color)) });
  if (holding || layer === 'rug') return undefined;
  if (kind === 'gone') return done();
  if (kind === 'turned') return round ? undefined : done({ ...thing, turned: true });
  if (kind === 'moved') {
    const now = moved(thing, things);
    return now && done(now);
  }
  const size = [Math.max(w, h) < 200 ? 1.7 : 1.4, 0.58].find((s) => isFree({ ...thing, size: s }, things, 0.2) && (s < 1 || layer !== 'wall' || thing.y < FLOOR));
  return size ? done({ ...thing, size }) : undefined;
}

const NEW_KINDS = (Object.keys(KINDS) as Kind[]).filter((k) => KINDS[k].layer === 'wall' || (KINDS[k].layer === 'floor' && KINDS[k].w < 240));

/** Something that is wrong with a room from now on, if there is a place for it. */
export function makeTrouble(things: Thing[], troubles: Trouble[]): Trouble | undefined {
  const now = apply(things, troubles);
  const used = troubles.map((t) => t.kind);
  for (const kind of shuffle(CHANGE_KINDS.filter((k) => !used.includes(k)))) {
    const id = 1000 + troubles.length;
    if (kind === 'visitor') {
      const visitor = firstFree(() => ({ id, kind: pick(Object.keys(VISITORS) as Visitor[]), x: between(100, 1400), y: between(560, 780), color: '', size: 1 }), now, 0.35);
      if (visitor) return { kind, now: visitor };
    } else if (kind === 'new') {
      const kinds = NEW_KINDS.filter((k) => !things.some((t) => t.kind === k));
      const extra = firstFree(() => {
        const which = pick(kinds);
        return { id, kind: which, x: between(100, 1400), y: KINDS[which].layer === 'wall' ? between(200, 400) : between(570, 770), color: pick(COLORS), size: 1 };
      }, now);
      if (extra) return { kind, now: extra };
    } else {
      const untouched = things.filter((t) => !troubles.some((trouble) => trouble.id === t.id));
      for (const thing of shuffle(untouched)) {
        const trouble = change(thing, kind, now);
        if (trouble) return trouble;
      }
    }
  }
  return undefined;
}

/** How the room looks with everything that is wrong with it. */
export function apply(things: Thing[], troubles: Trouble[]): Thing[] {
  const kept = things.flatMap((thing) => {
    const trouble = troubles.find((t) => t.id === thing.id);
    return trouble ? (trouble.now ? [trouble.now] : []) : [thing];
  });
  return [...kept, ...troubles.flatMap((t) => (t.id === undefined && t.now ? [t.now] : []))];
}

const NAMES: Partial<Record<Thing['kind'], string>> = {
  sconce: 'wall lamp', moose: 'moose', keys: 'key rack', towel: 'towels', dummy: 'mannequin', longclock: 'tall clock', vending: 'vending machine', armour: 'suit of armour', ring: 'swimming ring',
  tablelamp: 'small lamp', basin: 'sink', washer: 'washing machine', bones: 'skeleton', shadow: 'tall man without a face', twin: 'second Norbert',
};
const nameOf = (kind: Thing['kind']) => NAMES[kind] ?? kind;

/** What the players missed, such as "The teapot was gone". */
export function describe({ kind, now, id }: Trouble, things: Thing[]) {
  const what = nameOf((now ?? things.find((t) => t.id === id)!).kind);
  const the = `The ${what}`;
  const are = what === 'towels' || what === 'books' || what === 'pipes' ? 'were' : 'was';
  if (kind === 'visitor') return `A ${what} stood there`.replace('A a', 'An a');
  if (kind === 'new') return `${the} ${are} new`;
  if (kind === 'gone') return `${the} ${are} gone`;
  if (kind === 'moved') return `${the} moved`;
  if (kind === 'color') return `${the} changed colour`;
  if (kind === 'turned') return `${the} ${are} upside down`;
  return `${the} ${now!.size > 1 ? 'grew' : 'shrank'}`;
}
