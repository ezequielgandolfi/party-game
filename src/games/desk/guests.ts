import { pick, shuffle } from '../../server/random.ts';

export const KINDS = {
  vampire: 'vampires', ghost: 'ghosts', werewolf: 'werewolves', mummy: 'mummies', witch: 'witches', skeleton: 'skeletons', zombie: 'zombies', robot: 'robots', alien: 'aliens', troll: 'trolls',
} as const;
export type Kind = keyof typeof KINDS;
const ALL_KINDS = Object.keys(KINDS) as Kind[];

export const COLORS = ['#e2553d', '#ffc63a', '#5fb053', '#4f9be8', '#ff9cc4', '#f4f1e6', '#8a5ad0'];
export const STAMPS = ['moon', 'star', 'skull', 'crown'] as const;
type Stamp = (typeof STAMPS)[number];
const PLACES = ['the Swamp', 'the Moon', 'the Old Castle', 'the Attic', 'the North Pole', 'Transylvania', 'the Cemetery', 'Belgium'];
const ITEMS = ['candles', 'soup', 'a sword', 'bones', 'a trumpet', 'two geese', 'socks', 'cheese', 'a coffin', 'a mirror', 'old fish', 'a crystal ball', 'pyjamas', 'a ladder', 'garlic', 'some teeth'];
const PERMITS = ['flea certificate', 'swimming diploma', 'fire permit', 'dentist letter', 'silence contract', 'broom licence'];

const FIRST = ['Boris', 'Gertrude', 'Igor', 'Mildred', 'Vlad', 'Agnes', 'Fergus', 'Olga', 'Humphrey', 'Edna', 'Otto', 'Winifred', 'Bruno', 'Hilda', 'Cuthbert', 'Doris', 'Egon', 'Prudence', 'Ivan', 'Beryl', 'Norris', 'Ursula', 'Walter', 'Zelda', 'Barnaby', 'Greta', 'Horace', 'Lucretia', 'Mortimer', 'Petunia'];
/** In pairs that look alike, for guests who cannot remember their own name. */
const LAST = [
  ['Grimble', 'Grumble'], ['Fangston', 'Fangstein'], ['Mossrick', 'Mosswick'], ['Dreadful', 'Dreadhill'], ['Bonecup', 'Bonecap'], ['Howler', 'Howlett'], ['Cobwell', 'Cobwall'], ['Slimeby', 'Slimely'], ['Gravely', 'Gravesby'],
  ['Crumbs', 'Crumble'], ['Batworth', 'Bathworth'], ['Shudder', 'Shutter'], ['Molding', 'Molten'], ['Ghastly', 'Ghostly'], ['Rattle', 'Rattler'], ['Nightcap', 'Nightcup'], ['Wormsley', 'Wormsby'], ['Pickle', 'Prickle'], ['Tombson', 'Thomson'], ['Fogg', 'Frogg'],
];

const CHATS = [
  'Is breakfast alive?', 'I have no luggage. I ate it.', 'I was here in 1742. The soup has not changed.', 'Please hurry. My arm is falling off.', 'I would like a room without a view.', 'Do you have a bigger coffin?', 'My cousin is in the wall. He says hello.', 'I am completely normal.',
  'Which floor is the least haunted?', 'I only sleep on Tuesdays.', 'The papers are real. I made them myself.', 'I am on my honeymoon. Alone.', 'Is it true that the pool bites?', 'I will be very quiet after midnight.', 'You look delicious. I mean, friendly.', 'My taxi is a broom. Where can I park?',
  'I booked with the moustache man.', 'I am here for the conference on screaming.', 'Somebody is following me. It is my shadow.', 'Are pillows included?', 'I need a room near the cemetery.', 'My mother says that I should be polite. Hello.', 'It is raining frogs again.', 'Do not look at my feet.',
  'I had a haircut. Can you tell?', 'I left my head in the taxi once. Never again.', 'I lost my ticket, my hat and my patience.', 'What time is dinner, and who is it?', 'I travel for work. I scare people.', 'I have been waiting for ninety years.', 'The review said two stars. I am brave.', 'I would like to complain in advance.',
  'Is there a discount for the dead?', 'I am not on the list of dangerous guests. I checked.', 'My lawyer is in the suitcase.', 'I am allergic to daylight and to children.', 'Can you wake me in a hundred years?', 'I heard that the lift is haunted. Lovely.', 'Everything in my bag is legal somewhere.', 'I used to be taller.',
  'Please do not ring the bell. My ears are new.', 'I came on foot. It is not my foot.', 'Do you take payment in teeth?', 'That robot on the ceiling is staring at me.',
];

export interface Look {
  kind: Kind;
  color: number;
  eyes: 1 | 2 | 3;
  horns: boolean;
  hat: boolean;
  moustache: boolean;
}

/** Everything about a guest is shown to the player, so everything can be judged. */
export interface Guest {
  look: Look;
  chat: string;
  /** `until` counts days since 1970. */
  passport: { name: string; kind: Kind; place: string; age: number; until: number; photo: Look };
  booking: { name: string; nights: number; room: number; stamp: Stamp };
  luggage?: { name: string; weight: number; items: string[] };
  permit?: { title: string; name: string };
}

export type Rule =
  | { id: 'valid' | 'name' | 'photo' }
  | { id: 'kind'; kind: Kind }
  | { id: 'place'; place: string }
  | { id: 'nights'; most: number }
  | { id: 'age'; least: number }
  | { id: 'weight'; most: number }
  | { id: 'item'; item: string }
  | { id: 'look'; what: 'hat' | 'horns' | 'moustache' | 'eyes' }
  | { id: 'permit'; kind: Kind; title: string }
  | { id: 'floor'; floor: number }
  | { id: 'stamp'; stamp: Stamp };

const LOOKS = { hat: 'hats', horns: 'horns', moustache: 'moustaches', eyes: 'three eyes' };

/** What the rule says on the TV. Norbert reads it too. */
export function textOf(rule: Rule): string {
  switch (rule.id) {
    case 'valid': return 'The passport must still be valid today.';
    case 'name': return 'The name must be the same on every paper.';
    case 'photo': return 'The photo must look exactly like the guest.';
    case 'kind': return `No ${KINDS[rule.kind]}.`;
    case 'place': return `Nobody from ${rule.place}.`;
    case 'nights': return `Nobody stays longer than ${rule.most} nights.`;
    case 'age': return `Nobody younger than ${rule.least} years.`;
    case 'weight': return `No luggage above ${rule.most} kilos.`;
    case 'item': return `Nobody with ${rule.item} in the luggage.`;
    case 'look': return `Nobody with ${rule.what === 'hat' ? 'a hat' : rule.what === 'moustache' ? 'a moustache' : LOOKS[rule.what]}.`;
    case 'permit': return `All ${KINDS[rule.kind]} need a ${rule.title}.`;
    case 'floor': return `Nobody in rooms ${rule.floor}00 to ${rule.floor}99.`;
    case 'stamp': return `Every booking needs a stamp with a ${rule.stamp}.`;
  }
}

export const sameLook = (a: Look, b: Look) => (Object.keys(a) as (keyof Look)[]).every((k) => a[k] === b[k]);
const has = (look: Look, what: 'hat' | 'horns' | 'moustache' | 'eyes') => (what === 'eyes' ? look.eyes === 3 : look[what]);
export const namesOn = ({ passport, booking, luggage, permit }: Guest) => [passport.name, booking.name, luggage?.name, permit?.name].filter((n) => n !== undefined);

/** Why this rule keeps the guest out, or nothing if it doesn't. */
export function problem(rule: Rule, guest: Guest, today: number): string | undefined {
  const { look, passport, booking, luggage, permit } = guest;
  switch (rule.id) {
    case 'valid': return passport.until < today ? 'The passport is too old.' : undefined;
    case 'name': return new Set(namesOn(guest)).size > 1 ? 'The names are not the same.' : undefined;
    case 'photo': return sameLook(look, passport.photo) ? undefined : 'The photo shows somebody else.';
    case 'kind': return passport.kind === rule.kind ? `No ${KINDS[rule.kind]} allowed.` : undefined;
    case 'place': return passport.place === rule.place ? `Nobody from ${rule.place}.` : undefined;
    case 'nights': return booking.nights > rule.most ? `${booking.nights} nights are too many.` : undefined;
    case 'age': return passport.age < rule.least ? `${passport.age} years is too young.` : undefined;
    case 'weight': return (luggage?.weight ?? 0) > rule.most ? `${luggage!.weight} kilos are too heavy.` : undefined;
    case 'item': return luggage?.items.includes(rule.item) ? `The luggage has ${rule.item} in it.` : undefined;
    case 'look': return has(look, rule.what) ? `No ${LOOKS[rule.what]} allowed.` : undefined;
    case 'permit': return passport.kind === rule.kind && permit?.title !== rule.title ? `There was no ${rule.title}.` : undefined;
    case 'floor': return Math.floor(booking.room / 100) === rule.floor ? `Nobody may have room ${booking.room}.` : undefined;
    case 'stamp': return booking.stamp === rule.stamp ? undefined : 'The stamp on the booking is wrong.';
  }
}
export const problemsOf = (guest: Guest, rules: Rule[], today: number) => rules.flatMap((r) => problem(r, guest, today) ?? []);

const between = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
const other = <T>(list: readonly T[], not: T) => pick(list.filter((x) => x !== not));

function anybody(rules: Rule[], today: number): Guest {
  const kind = pick(ALL_KINDS);
  const look: Look = { kind, color: between(0, COLORS.length - 1), eyes: pick([1, 2, 2, 3]), horns: Math.random() < 0.35, hat: Math.random() < 0.35, moustache: Math.random() < 0.35 };
  const name = `${pick(FIRST)} ${pick(pick(LAST))}`;
  const permit = rules.find((r) => r.id === 'permit');
  const packed = rules.some((r) => r.id === 'weight' || r.id === 'item');
  const wanted = rules.find((r) => r.id === 'stamp');
  return {
    look, chat: '',
    passport: { name, kind, place: pick(PLACES), age: between(20, 900), until: today + pick([between(1, 20), between(20, 900)]), photo: { ...look } },
    booking: { name, nights: between(1, 14), room: between(1, 6) * 100 + between(1, 40), stamp: wanted && Math.random() < 0.8 ? wanted.stamp : pick(STAMPS) },
    luggage: packed ? { name, weight: between(3, 60), items: shuffle(ITEMS).slice(0, 3) } : undefined,
    permit: permit && (permit.kind === kind || Math.random() < 0.3) ? { title: permit.title, name } : undefined,
  };
}

/** Makes a good guest break this rule. */
function spoil(guest: Guest, rule: Rule, today: number): Guest {
  const { look, passport, booking, luggage } = guest;
  const looking = (change: Partial<Look>): Guest => ({ ...guest, look: { ...look, ...change }, passport: { ...passport, photo: { ...look, ...change } } });
  switch (rule.id) {
    case 'valid': return { ...guest, passport: { ...passport, until: today - pick([between(1, 20), between(20, 700), 365]) } };
    case 'name': {
      const [first, last] = passport.name.split(' ');
      const wrong = Math.random() < 0.5 ? `${other(FIRST, first)} ${last}` : `${first} ${LAST.find((p) => p.includes(last))!.find((l) => l !== last)}`;
      const papers = (['booking', 'luggage', 'permit'] as const).filter((p) => guest[p]);
      const paper = pick(papers);
      return { ...guest, [paper]: { ...guest[paper], name: wrong } };
    }
    case 'photo': {
      const change = pick<Partial<Look>>([{ eyes: other([1, 2, 3] as const, look.eyes) }, { horns: !look.horns }, { hat: !look.hat }, { moustache: !look.moustache }, { color: other(COLORS.map((_, i) => i), look.color) }]);
      return { ...guest, passport: { ...passport, photo: { ...look, ...change } } };
    }
    case 'kind': return { ...looking({ kind: rule.kind }), passport: { ...passport, kind: rule.kind, photo: { ...look, kind: rule.kind } } };
    case 'place': return { ...guest, passport: { ...passport, place: rule.place } };
    case 'nights': return { ...guest, booking: { ...booking, nights: rule.most + between(1, 6) } };
    case 'age': return { ...guest, passport: { ...passport, age: rule.least - between(1, rule.least - 10) } };
    case 'weight': return { ...guest, luggage: { ...luggage!, weight: rule.most + between(1, 25) } };
    case 'item': return { ...guest, luggage: { ...luggage!, items: shuffle([rule.item, ...luggage!.items.slice(1)]) } };
    case 'look': return looking(rule.what === 'eyes' ? { eyes: 3 } : { [rule.what]: true });
    case 'permit': return { ...looking({ kind: rule.kind }), permit: undefined, passport: { ...passport, kind: rule.kind, photo: { ...look, kind: rule.kind } } };
    case 'floor': return { ...guest, booking: { ...booking, room: rule.floor * 100 + between(1, 40) } };
    case 'stamp': return { ...guest, booking: { ...booking, stamp: other(STAMPS, rule.stamp) } };
  }
}

/** Somebody who follows all rules, or breaks exactly one of them. */
export function newGuest(rules: Rule[], today: number, broken?: Rule): Guest {
  for (;;) {
    const good = anybody(rules, today);
    if (problemsOf(good, rules, today).length) continue;
    const guest = broken ? spoil(good, broken, today) : good;
    if (problemsOf(guest, rules, today).length === (broken ? 1 : 0)) return guest;
  }
}

/** The guests of a night. The newest rule comes up most, and about half of them have to go. */
export function newQueue(count: number, rules: Rule[], today: number, chats: string[]): Guest[] {
  const bad = Math.round(count / 2) + (Math.random() < 0.5 ? 0 : -1);
  const newest = rules[rules.length - 1];
  const broken = Array.from({ length: Math.max(2, bad) }, (_, i) => (i === 0 ? newest : pick(rules)));
  return shuffle([...broken, ...Array<undefined>(count - broken.length).fill(undefined)]).map((rule, i) => ({ ...newGuest(rules, today, rule), chat: chats[i] }));
}
export const newChats = () => shuffle(CHATS);

/** The rules of a whole game. Each only sends people away, so they cannot contradict each other. */
export function newRules(more: number): Rule[] {
  const [banned, needy] = shuffle(ALL_KINDS);
  const pool: Rule[] = [
    { id: 'kind', kind: banned }, { id: 'permit', kind: needy, title: pick(PERMITS) }, { id: 'place', place: pick(PLACES) }, { id: 'nights', most: between(4, 9) }, { id: 'age', least: pick([50, 100, 150, 200]) },
    { id: 'weight', most: pick([20, 25, 30, 35]) }, { id: 'item', item: pick(ITEMS) }, { id: 'look', what: pick(['hat', 'horns', 'moustache', 'eyes']) }, { id: 'floor', floor: between(2, 6) }, { id: 'stamp', stamp: pick(STAMPS) },
  ];
  return [{ id: 'valid' }, { id: 'name' }, { id: 'photo' }, ...shuffle(pool).slice(0, more)];
}

/** Every rule that can come up, for the recordings. */
export const ALL_RULES: Rule[] = [
  { id: 'valid' }, { id: 'name' }, { id: 'photo' }, ...ALL_KINDS.map((kind): Rule => ({ id: 'kind', kind })), ...ALL_KINDS.flatMap((kind) => PERMITS.map((title): Rule => ({ id: 'permit', kind, title }))),
  ...PLACES.map((place): Rule => ({ id: 'place', place })), ...[4, 5, 6, 7, 8, 9].map((most): Rule => ({ id: 'nights', most })), ...[50, 100, 150, 200].map((least): Rule => ({ id: 'age', least })),
  ...[20, 25, 30, 35].map((most): Rule => ({ id: 'weight', most })), ...ITEMS.map((item): Rule => ({ id: 'item', item })), ...(['hat', 'horns', 'moustache', 'eyes'] as const).map((what): Rule => ({ id: 'look', what })),
  ...[2, 3, 4, 5, 6].map((floor): Rule => ({ id: 'floor', floor })), ...STAMPS.map((stamp): Rule => ({ id: 'stamp', stamp })),
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function dateOf(day: number) {
  const date = new Date(day * 86_400_000);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
