import { pick, shuffle } from '../../server/random.ts';
import { HEIGHT, isInside, WIDTH, type Point } from './cut.ts';
import { TOPPINGS, type Cake, type Spot } from './view.ts';

const CENTRE: Point = [WIDTH / 2, HEIGHT / 2 - 8];
const RADIUS = 26;
export const KINDS_PER_CAKE = 5;

/** `power` 2 is an ellipse, more is closer to a rectangle, and less to a diamond. `lean` makes one end thinner. */
const blob = (rx: number, ry: number, power = 2, lean = 0): Point[] => Array.from({ length: 44 }, (_, i) => {
  const angle = (i / 44) * 2 * Math.PI;
  const bend = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / power);
  const y = bend(Math.sin(angle));
  return [CENTRE[0] + rx * bend(Math.cos(angle)) * (1 + lean * y), CENTRE[1] + ry * y];
});
const corners = (count: number, r: number, turn: number): Point[] => Array.from({ length: count }, (_, i) => {
  const angle = ((i + turn) / count) * 2 * Math.PI;
  return [CENTRE[0] + r * 1.12 * Math.cos(angle), CENTRE[1] + r * Math.sin(angle)];
});

const SHAPES: Point[][] = [
  blob(215, 205), blob(255, 175), blob(200, 200, 6), blob(250, 165, 6), blob(235, 195, 2, 0.22), blob(235, 195, 2, -0.22), blob(245, 205, 1.35),
  corners(6, 215, 0), corners(8, 215, 0.5), corners(5, 215, -1.25),
];
const ICINGS = ['#fdf0d0', '#8a5a3c', '#f7c6d4', '#c9ecdc', '#d9cdf5', '#cfe6ff', '#ffe08a'];

const near = ([x, y]: Point, spread: number): Point => [x + (Math.random() + Math.random() - 1) * spread, y + (Math.random() + Math.random() - 1) * spread];
const polar = (turn: number, r: number): Point => [CENTRE[0] + 240 * r * Math.cos(turn * 2 * Math.PI), CENTRE[1] + 200 * r * Math.sin(turn * 2 * Math.PI)];

/** Where the baker aimed. `kind` is 0-4, `n` counts the toppings of that kind from 0 to `each`. */
type Pattern = (kind: number, n: number, each: number) => Point;
const PATTERNS: (() => Pattern)[] = [
  () => () => near(CENTRE, 230),
  // Everything in one corner
  () => {
    const heap = polar(Math.random(), 0.5);
    return () => near(heap, 130);
  },
  // Around the edge, and one of each in the middle
  () => (kind, n, each) => (n ? polar((kind + 5 * n) / (5 * each), 0.8) : near(CENTRE, 70)),
  // Every kind has its own corner
  () => {
    const turn = Math.random();
    return (kind) => near(polar(turn + kind / 5, 0.55), 80);
  },
  // Rows
  () => (kind, n, each) => [CENTRE[0] - 180 + 90 * kind, CENTRE[1] - 130 + (260 * n) / (each - 1)],
  // Rays from the centre
  () => {
    const turn = Math.random();
    return (kind, n, each) => polar(turn + kind / 5, 0.22 + (0.62 * n) / (each - 1));
  },
  // Three kinds on the left, two on the right
  () => {
    const side = pick([-1, 1]);
    return (kind) => near([CENTRE[0] + side * (kind < 3 ? 120 : -120), CENTRE[1]], 150);
  },
  // A spiral
  () => {
    const turn = Math.random();
    return (kind, n, each) => {
      const t = (kind * each + n) / (5 * each);
      return polar(turn + t * 2.2, 0.12 + 0.72 * t);
    };
  },
];

const fits = (shape: Point[], [x, y]: Point) => Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).every((a) => isInside(shape, [x + RADIUS * Math.cos(a), y + RADIUS * Math.sin(a)]));

export function bake(name: string, each: number): Cake {
  const shape = pick(SHAPES);
  const aim = pick(PATTERNS)();
  const order = shuffle([0, 1, 2, 3, 4]);
  const spots: Spot[] = [];
  for (let n = 0; n < each; n++) for (const [at, kind] of order.entries()) {
    const wanted = aim(at, n, each);
    for (let tries = 0; ; tries++) {
      const [x, y] = near(tries < 200 ? wanted : CENTRE, Math.min(260, tries * 5));
      const apart = Math.max(30, 48 - tries / 12);
      if (fits(shape, [x, y]) && spots.every((s) => Math.hypot(s.x - x, s.y - y) >= apart)) {
        spots.push({ kind, x: Math.round(x), y: Math.round(y), turn: Math.round(Math.random() * 60 - 30) });
        break;
      }
    }
  }
  return { name, shape: shape.map(([x, y]) => [Math.round(x), Math.round(y)]), icing: pick(ICINGS), spots };
}

const SAMPLES: Point[] = [[0, 0], ...[8, 15, 22].flatMap((r, ring) => Array.from({ length: 6 * (ring + 1) }, (_, i): Point => {
  const angle = (i * Math.PI) / (3 * (ring + 1));
  return [r * Math.cos(angle), r * Math.sin(angle)];
}))];

/** How much of each topping is on each piece, from 0 to 1. */
export function sharesOf(cake: Cake, pieces: Point[][]): number[][] {
  const shares = pieces.map(() => cake.spots.map(() => 0));
  cake.spots.forEach((spot, s) => {
    for (const [dx, dy] of SAMPLES) {
      const piece = pieces.findIndex((p) => isInside(p, [spot.x + dx, spot.y + dy]));
      if (piece >= 0) shares[piece][s] += 1 / SAMPLES.length;
    }
  });
  return shares;
}

export const pointsOf = (cake: Cake, shares: number[], taste: number[]) => Math.round(cake.spots.reduce((sum, spot, i) => sum + shares[i] * taste[spot.kind], 0));

/** Five toppings that nobody can confuse: each one has its own colour. */
export function pickToppings(fresh: { id: string }[]): string[] {
  const colours = new Set<string>();
  return fresh.filter(({ id }) => {
    const { colour } = TOPPINGS[id];
    return !colours.has(colour) && colours.add(colour);
  }).slice(0, KINDS_PER_CAKE).map((t) => t.id);
}

export const NAMES = `
Sorry About Your Cat
Happy Birthday, Whatever Your Name Is
Congratulations on the Divorce
Get Well Soon, or at Least Quietly
It Was on Sale
Grandmother's Revenge
Welcome Back from Prison
Nobody Remembered Your Birthday
The Dentist's Dream
We Ran Out of Sugar
Best Wishes from the Tax Office
Happy Retirement, Finally
The Baker Was Crying
Sorry We Lost Your Luggage
Two Left Hands
Made with Love and One Eye
Better Luck Next Year
The Dog Helped
Good Luck with the New Boss
It Fell on the Way
For the Best Employee, Last Year
Farewell, Goldfish
The Oven Was Not On
You Are Not Invited
Thank You for Leaving
Whatever Was in the Fridge
It Is Not Yours, It Is Mine
Sorry About the Roof
Wedding Number Four
The Recipe Was in Swedish
A Taste of the Garage
From Your Secret Enemy
Happy Easter, in November
Baked by a Committee
Forgive Me, Doris
Do Not Ask About the Middle
Congratulations, It Is a Boy, or Maybe Not
Best Before Last Tuesday
The Inheritance
We Miss You, Please Pay
Aunt Mildred Made It
Aunt Mildred Made Another One
Champion of the Second Division
The Last Will of a Baker
Cheap, but Heavy
The Neighbours Refused It
A Small Apology
A Large Apology
For Science
Happy First Day of School, Teacher
The Cat Walked over It
Get Out of the House, You Are Forty
Congratulations on Your Average Marks
Eat It Before It Wakes Up
The Office Party of 1994
Sorry About the Haircut
Somebody Sat on It
Good News for the Doctor
In Loving Memory of the Oven
A Surprise, Unfortunately
The Consolation Prize
Too Late for the Wedding
The Hamster Would Have Wanted It
It Looked Better in the Photo
Made in the Dark
Please Come Back, Gerald
Gerald, Do Not Come Back
Bon Voyage, and Stay There
The Cheese Was a Mistake
Merry Christmas, Allegedly
Nobody Will Notice
The Health Inspector's Favourite
One Hundred Years of Crumbs
The Glue Held
Happy Anniversary, I Forgot
Low Fat, High Regret
The Wrong Address
A Cry for Help
Thirteen Eggs and a Shoe
The End Is Near, So Is Dessert
`.trim().split('\n').map((id) => ({ id }));
