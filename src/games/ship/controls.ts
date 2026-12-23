import { pick, shuffle } from '../../server/random.ts';

export type Control = { id: string; name: string } & (
  | { kind: 'button'; verb: string }
  | { kind: 'switch'; on: boolean }
  | { kind: 'dial'; value: number; max: number }
  | { kind: 'choice'; value: string; choices: string[] }
);

export type Target = boolean | number | string;

const EASY_NAMES = [
  'Noodle', 'Banana', 'Laser', 'Robot', 'Pizza', 'Rocket', 'Monkey', 'Cheese', 'Pickle', 'Magnet', 'Turbo', 'Donut',
  'Penguin', 'Bubble', 'Trumpet', 'Jelly',
];
const ADJECTIVES = [
  'Quantum', 'Soggy', 'Turbo', 'Wobbly', 'Emergency', 'Invisible', 'Cosmic', 'Angry', 'Backup', 'Gravity', 'Plasma',
  'Sticky', 'Nervous', 'Orbital', 'Fluffy', 'Upside-down',
];
const NOUNS = [
  'Noodle', 'Toaster', 'Flange', 'Sprocket', 'Pickle', 'Trousers', 'Teapot', 'Engine', 'Hamster', 'Valve', 'Umbrella',
  'Laser', 'Doorbell', 'Blender', 'Antenna', 'Sock', 'Trombone', 'Reactor', 'Bathtub', 'Moustache',
];
const VERBS = ['Press', 'Poke', 'Slap', 'Boop', 'Tickle', 'Punch'];
const CHOICES = [
  ['Mild', 'Spicy', 'Lava'], ['Walk', 'Run', 'Panic'], ['Moo', 'Quack', 'Oink'], ['Snack', 'Lunch', 'Feast'],
  ['Tiny', 'Big', 'Huge'], ['Calm', 'Grumpy', 'Furious'],
];

export function buildPanels(sizes: { count: number; easy: boolean }[]): Control[][] {
  const easy = shuffle(EASY_NAMES);
  const adjectives = shuffle(ADJECTIVES);
  const nouns = shuffle(NOUNS.filter((n) => !EASY_NAMES.includes(n)));
  let n = 0;
  return sizes.map((size) => {
    const kinds = shuffle(['button', 'switch', 'dial', 'choice', 'button', 'switch'] as const).slice(0, size.count);
    return kinds.map((kind) => {
      const name = size.easy
        ? easy.pop()!
        : `${adjectives[n % adjectives.length]} ${nouns[n % nouns.length]}`;
      return makeControl(`c${n++}`, name, kind, size.easy);
    });
  });
}

function makeControl(id: string, name: string, kind: Control['kind'], easy: boolean): Control {
  switch (kind) {
    case 'button':
      return { id, name, kind, verb: pick(VERBS) };
    case 'switch':
      return { id, name, kind, on: Math.random() < 0.5 };
    case 'dial': {
      const max = easy ? 3 : 4;
      return { id, name, kind, max, value: Math.floor(Math.random() * (max + 1)) };
    }
    case 'choice': {
      const choices = pick(CHOICES);
      return { id, name, kind, choices, value: pick(choices) };
    }
  }
}

/** A target that always requires someone to touch the control. */
export function newTarget(c: Control): Target {
  switch (c.kind) {
    case 'button':
      return true;
    case 'switch':
      return !c.on;
    case 'dial':
      return pick(Array.from({ length: c.max + 1 }, (_, i) => i).filter((v) => v !== c.value));
    case 'choice':
      return pick(c.choices.filter((v) => v !== c.value));
  }
}

export function orderText(c: Control, target: Target): string {
  switch (c.kind) {
    case 'button':
      return `${c.verb} the ${c.name}`;
    case 'switch':
      return `Turn ${target ? 'ON' : 'OFF'} the ${c.name}`;
    case 'dial':
      return `Set the ${c.name} to ${target}`;
    case 'choice':
      return `Set the ${c.name} to ${String(target).toUpperCase()}`;
  }
}

/** Applies a player's input and returns the resulting value, or undefined if the input is invalid. */
export function operate(c: Control, value: unknown): Target | undefined {
  switch (c.kind) {
    case 'button':
      return true;
    case 'switch':
      if (typeof value !== 'boolean') return undefined;
      return (c.on = value);
    case 'dial':
      if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > c.max) return undefined;
      return (c.value = value as number);
    case 'choice':
      if (!c.choices.includes(value as string)) return undefined;
      return (c.value = value as string);
  }
}
