import { shuffle } from '../../server/random.ts';
import { ACTIONS, CARRY, FULL, LAB, PANIC, PLACES, ROADS, SAMPLES, TOWNS, type News, type RoleId } from './view.ts';

export const around = (place: number) => ROADS.flatMap(([a, b]) => (a === place ? [b] : b === place ? [a] : []));

/** `DISTANCE[a][b]` in roads. */
export const DISTANCE = PLACES.map((_, from) => {
  const far = PLACES.map(() => Infinity);
  far[from] = 0;
  for (const queue = [from]; queue.length;) {
    const at = queue.shift()!;
    for (const next of around(at)) if (far[next] === Infinity) {
      far[next] = far[at] + 1;
      queue.push(next);
    }
  }
  return far;
});

export interface Person {
  role: RoleId;
  at: number;
  samples: number[];
}

/** Simulated players win 5 to 8 of 10 games with this, whether they are 1 or 4: every turn is a day. */
const DAYS = 24;
const BAD_EVERY = 4;
const START = [3, 3, 2, 1, 1];
const RATE = 2;

/** The rules, without clocks or screens. */
export class Epidemic {
  kinds: number[];
  names: string[];
  towns = PLACES.map(() => [0, 0, 0, 0]);
  lab = [0, 0, 0, 0];
  cured = [false, false, false, false];
  panic = 0;
  day = 0;
  actions = ACTIONS;
  private flew = false;
  news: News[] = [];
  private deck: number[];
  private pile: number[] = [];
  private count = 0;

  constructor(public people: Person[]) {
    const corners = shuffle([0, 1, 2, 3]);
    this.kinds = PLACES.map((_, i) => (i === LAB ? -1 : corners[Math.floor(i / 4)]));
    const names = TOWNS.map((list) => shuffle(list));
    this.names = PLACES.map((_, i) => (i === LAB ? 'Institute' : names[this.kinds[i]][i % 4]));
    this.deck = shuffle(PLACES.map((_, i) => i).filter((i) => i !== LAB));
    for (const amount of START) {
      const town = this.draw();
      this.towns[town][this.kinds[town]] = amount;
    }
  }

  private draw() {
    if (!this.deck.length) this.deck = shuffle(this.pile.splice(0));
    const town = this.deck.pop()!;
    this.pile.push(town);
    return town;
  }

  get daysLeft() {
    return DAYS - this.day;
  }
  get rate() {
    return RATE + (this.day >= BAD_EVERY * 2 ? 1 : 0);
  }
  get badIn() {
    return BAD_EVERY - (this.day % BAD_EVERY);
  }
  get won() {
    return this.cured.every(Boolean);
  }
  get lost() {
    return this.panic >= PANIC;
  }

  cost({ role, at }: Person, to: number) {
    return role === 'pilot' && !this.flew ? Math.min(1, DISTANCE[at][to]) : DISTANCE[at][to];
  }

  move(person: Person, to: number) {
    const cost = this.cost(person, to);
    if (!cost || cost > this.actions) return false;
    if (cost < DISTANCE[person.at][to]) this.flew = true;
    person.at = to;
    this.actions -= cost;
    return true;
  }

  /** Returns how many groups calmed down. One of them gives a sample, or all of them to the nurse. */
  calm(person: Person, kind: number) {
    const town = this.towns[person.at];
    if (!town[kind] || !this.actions) return 0;
    const calmed = person.role === 'nurse' || this.cured[kind] ? town[kind] : 1;
    town[kind] -= calmed;
    this.actions--;
    const room = CARRY - person.samples.reduce((a, b) => a + b);
    if (!this.cured[kind]) person.samples[kind] += Math.min(room, person.role === 'nurse' ? calmed : 1);
    this.tell('calm', person.at, kind);
    return calmed;
  }

  canDeliver = (person: Person) => this.actions > 0 && (person.at === LAB || person.role === 'postie') && person.samples.some(Boolean);

  /** Hands in all samples, and returns how many were useful and which kinds are cured now. */
  deliver(person: Person) {
    if (!this.canDeliver(person)) return undefined;
    this.actions--;
    let useful = 0;
    const cures: number[] = [];
    person.samples.forEach((amount, kind) => {
      const used = Math.min(amount, SAMPLES - this.lab[kind]);
      useful += used;
      this.lab[kind] += used;
      if (!this.cured[kind] && this.lab[kind] >= SAMPLES) {
        this.cured[kind] = true;
        cures.push(kind);
        this.tell('cure', LAB, kind);
      }
    });
    person.samples = [0, 0, 0, 0];
    return { useful, cures };
  }

  /** The night after somebody's turn. */
  endDay() {
    this.day++;
    this.news = [];
    if (this.day % BAD_EVERY === 0) this.badNews();
    for (let i = 0; i < this.rate; i++) this.infect(this.draw(), 1, 'fresh');
    this.actions = ACTIONS;
    this.flew = false;
  }

  /** The bottom town gets very silly, and all towns from before come back first. */
  private badNews() {
    const town = this.deck.shift() ?? this.draw();
    this.infect(town, FULL, 'bad');
    this.deck.push(...shuffle([...this.pile.splice(0).filter((t) => t !== town), town]));
  }

  private infect(town: number, amount: number, type: News['type']) {
    const kind = this.kinds[town];
    if (this.isForgotten(kind) || this.guarded(town)) return;
    this.tell(type, town, kind);
    const room = FULL - this.towns[town][kind];
    this.towns[town][kind] = Math.min(FULL, this.towns[town][kind] + amount);
    if (amount > room) this.spread(town, kind, new Set());
  }

  private spread(town: number, kind: number, done: Set<number>) {
    if (done.has(town) || this.lost) return;
    done.add(town);
    this.panic++;
    this.tell('spread', town, kind);
    for (const next of around(town)) {
      if (next === LAB) continue;
      if (this.towns[next][kind] >= FULL) this.spread(next, kind, done);
      else this.towns[next][kind]++;
    }
  }

  /** Cured, and gone from every town. */
  isForgotten = (kind: number) => this.cured[kind] && this.towns.every((t) => !t[kind]);
  private guarded = (town: number) => this.people.some((p) => p.role === 'librarian' && DISTANCE[p.at][town] <= 1);

  private tell(type: News['type'], town: number, kind: number) {
    this.news.push({ n: ++this.count, type, town, kind });
  }

  /** What a sensible person would do next: the kind to calm, a place to go to, or to deliver. */
  advice(person: Person): { calm: number } | { go: number } | { deliver: true } | undefined {
    if (!this.actions) return undefined;
    const carried = person.samples.reduce((a, b) => a + b);
    const missing = this.lab.map((n, kind) => (this.cured[kind] ? 0 : SAMPLES - n - this.people.reduce((sum, p) => sum + p.samples[kind], 0)));
    const completes = person.samples.some((n, kind) => n && !this.cured[kind] && this.lab[kind] + n >= SAMPLES);
    if (this.canDeliver(person) && (completes || person.at === LAB || carried === CARRY)) return { deliver: true };
    const here = this.towns[person.at].map((n, kind) => ({ kind, value: n && (n === FULL ? 6 : 0) + (missing[kind] > 0 && carried < CARRY ? 4 : 0) + n })).sort((a, b) => b.value - a.value)[0];
    if (here.value >= 3) return { calm: here.kind };
    const home = this.cost(person, LAB);
    if ((completes || carried === CARRY || (carried > 2 && home <= 1)) && person.role !== 'postie') return this.step(person, LAB);
    const targets = this.towns.flatMap((town, place) => town.map((n, kind) => {
      const far = this.cost(person, place);
      const taken = this.people.some((p) => p !== person && p.at === place) ? 2 : 0;
      return { place, value: n ? (n === FULL ? 5 : 0) + (missing[kind] > 0 && carried < CARRY ? 4 : 0) + n - far * 1.6 - taken : -Infinity };
    })).filter((t) => t.place !== person.at).sort((a, b) => b.value - a.value);
    if (here.value && here.value + 1 >= (targets[0]?.value ?? 0)) return { calm: here.kind };
    if (targets[0]?.value > -Infinity) return this.step(person, targets[0].place);
    return carried ? this.step(person, LAB) : undefined;
  }

  private step(person: Person, to: number): { go: number } | undefined {
    if (person.at === to) return undefined;
    if (this.cost(person, to) <= this.actions) return { go: to };
    return { go: PLACES.map((_, i) => i).filter((i) => this.cost(person, i) <= this.actions).reduce((a, b) => (DISTANCE[b][to] < DISTANCE[a][to] ? b : a)) };
  }
}
