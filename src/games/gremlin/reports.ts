import type { Player } from '../../server/game.ts';
import { pick, shuffle } from '../../server/random.ts';
import { GUESTS } from './guests.ts';
import { ROOMS, type RoomId } from './view.ts';

type Kind = 'in' | 'notIn' | 'together' | 'apart' | 'alone' | 'trouble' | 'clean';

const TEXTS: Record<Kind, string[]> = {
  in: [
    'I heard {a} sneeze {at}. Twice.',
    '{a} was {at}, singing to a bucket.',
    'I asked {a} for a towel {at}. I got a spoon.',
    'I saw {a} {at}. Very busy, very sweaty.',
    '{a} waved at me {at}. I did not wave back.',
    'Somebody dropped a hammer {at} and said sorry to it. That was {a}.',
    'I followed the smell of cheese. It was {a}, {at}.',
    '{a} was {at}, arguing with a screwdriver.',
    'I took a photo {at}. That is the elbow of {a}.',
  ],
  notIn: [
    'I waited {at} for an hour. No {a}.',
    'I left a note for {a} {at}. Nobody came for it.',
    'If {a} says "I was {at}", do not buy it.',
    'I know the cough of {a}. I did not hear it {at}.',
    'I counted the shoes {at}. None of them belonged to {a}.',
    'I looked for {a} {at}, even behind the curtain.',
    'My parrot shouts when it sees {a}. {At}, it was silent.',
    'I wanted a selfie with {a} {at}. I am alone in it.',
  ],
  together: [
    '{a} and {b} were sharing one sandwich and one room.',
    'I heard {a} laugh, and then {b}, through the same wall.',
    '{a} held the ladder. {b} held the snacks.',
    'Two voices, one door. {a} and {b}.',
    '{a} and {b} got stuck in the same doorway.',
    '{b} said "pass me that", and {a} passed it.',
    '{a} and {b} came out together, covered in the same dust.',
    'I saw {a} hide a biscuit from {b}. In the same room!',
  ],
  apart: [
    '{a} was looking for {b} all hour. In the wrong room.',
    'I met {a}. Two corridors later, I met {b}.',
    '{a} and {b} waved at each other from different windows.',
    '{b} shouted for {a}. Only the echo answered.',
    'One of them went left, one went right. {a} and {b}, that is.',
    '{a} and {b} were not together. One smelled of soap, one of soup.',
    '{b} asked me where {a} was. I pointed at another door.',
    'There was at least one wall between {a} and {b}.',
  ],
  alone: [
    '{a} was talking to somebody. There was nobody there.',
    'I only saw one shadow with {a}. Their own.',
    'Poor {a}. All alone with a broken thing.',
    '{a} played hide and seek alone. And lost.',
    '{a} said "good job" to {a}. Nobody else was in there.',
    'One person, one torch, one sad song. It was {a}.',
    '{a} asked an empty room for help.',
    '{a} had a whole room, and nobody to share it with.',
  ],
  trouble: [
    'There was a bang, and {a} said "that is normal".',
    '{a} walked out. Then something fell off.',
    'I saw {a} leave a room on tiptoe. It was smoking.',
    'Something went wrong in there, and {a} was close to it.',
    '{a} came out with a piece in hand. It looked important.',
    'I heard a crunch, and then {a} whistling.',
    'The door closed behind {a}. The handle stayed on the floor.',
    'Something broke right next to {a}. I spilled my cocoa.',
  ],
  clean: [
    'Where {a} was, everything works. Even the clock.',
    'I went in after {a}. It was almost a nice hotel.',
    '{a} left a room without a single bang. Rare, in here.',
    'I clapped when {a} came out. Nothing fell down.',
    'I checked the room of {a}. I gave it two stars.',
    'No smoke, no screaming. {a} was in there.',
    'I slept well next to the room where {a} worked.',
    'I looked in after {a} left. Boring. Everything was fine.',
  ],
};

export interface Template { id: string; kind: Kind; text: string }
export const TEMPLATES: Template[] = Object.entries(TEXTS).flatMap(([kind, texts]) => texts.map((text) => ({ id: text, kind: kind as Kind, text })));

export interface Place { player: Player; room: RoomId; failed: boolean }
interface Claim { kind: Kind; truth: boolean; a: Player; b?: Player; room?: RoomId }

/** Everything that guests could say. Kinds that could only be true, or only false, would tell nothing new. */
function claims(places: Place[]): Claim[] {
  const visited = [...new Set(places.map((p) => p.room))];
  const inRoom = (room: RoomId) => places.filter((p) => p.room === room);
  const all: Claim[] = [];
  for (const p of places) {
    const a = p.player;
    for (const room of visited) {
      all.push({ kind: 'in', a, room, truth: room === p.room }, { kind: 'notIn', a, room, truth: room !== p.room });
    }
    for (const other of places) {
      if (other === p) continue;
      const same = other.room === p.room;
      all.push({ kind: 'together', a, b: other.player, truth: same }, { kind: 'apart', a, b: other.player, truth: !same });
    }
    const trouble = inRoom(p.room).some((q) => q.failed);
    all.push({ kind: 'alone', a, truth: inRoom(p.room).length === 1 }, { kind: 'trouble', a, truth: trouble }, { kind: 'clean', a, truth: !trouble });
  }
  return all.filter((c) => all.some((d) => d.kind === c.kind && d.truth !== c.truth));
}

const FACTS: Record<Kind, string> = {
  in: '{a} was {at}', notIn: '{a} was not {at}', together: '{a} and {b} were in the same room', apart: '{a} and {b} were in different rooms',
  alone: '{a} worked alone', trouble: '{a} was in a room where a repair failed', clean: '{a} was in a room where every repair worked',
};

export interface Report { guest: number; template: Template; text: string; fact: string; truth: boolean }

/** Guests are wrong as often as they admit, and they talk about everybody equally often. */
export function hearGuests(places: Place[], pool: Template[], count: number): Report[] {
  const reports: Report[] = [];
  const possible = claims(places);
  for (const guest of shuffle(GUESTS.map((_, i) => i)).slice(0, count)) {
    const truth = Math.random() >= 1 / GUESTS[guest].wrongIn;
    const fresh = possible.filter((c) => c.truth === truth && !reports.some((r) => r.template.kind === c.kind));
    const kinds = [...new Set(fresh.map((c) => c.kind))];
    if (!kinds.length) continue;
    const kind = pick(kinds);
    const { a, b, room } = pick(fresh.filter((c) => c.kind === kind));
    const at = room ? ROOMS[room].at : '';
    const fill = (text: string) => text.replaceAll('{a}', () => a.name).replaceAll('{b}', () => b?.name ?? '').replaceAll('{at}', at)
      .replaceAll('{At}', at.charAt(0).toUpperCase() + at.slice(1));
    const template = pool.find((t) => t.kind === kind) ?? pick(TEMPLATES.filter((t) => t.kind === kind));
    if (pool.includes(template)) pool.splice(pool.indexOf(template), 1);
    reports.push({ guest, template, text: fill(template.text), fact: fill(FACTS[kind]), truth });
  }
  return reports;
}
