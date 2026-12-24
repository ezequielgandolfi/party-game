import { IDEA } from '../../lib/idea-art.ts';
import { INK, PAPER, SKY, SUN, TOMATO } from '../../tv/palette.ts';
import { band, between, box, H, words, type Minigame } from './stage.ts';

const WAGON = 250;
const train: Minigame = ({ w, ms, end, each, touch, draw, person, random }) => {
  const edge = 268;
  const x = w / 2;
  draw(band(w, 0, H, '#e9e2d0') + band(w, 26, 20, TOMATO));
  const count = Math.ceil(w / WAGON) + 2;
  const wagon = (i: number) => box(i * WAGON, 70, WAGON - 8, 186, '#3f7fb8', 'rx="12"') + box(i * WAGON, 206, WAGON - 8, 16, SUN)
    + box(i * WAGON + 14, 98, 54, 64, '#cfe6f5', 'rx="6"') + box(i * WAGON + 174, 98, 54, 64, '#cfe6f5', 'rx="6"')
    + box(i * WAGON + 76, 86, 90, 170, '#1d1a2f') + box(i * WAGON + 82, 92, 78, 164, '#ffe9ad');
  const cars = draw(Array.from({ length: count }, (_, i) => wagon(i)).join(''));
  draw(band(w, edge - 12, 12, INK) + band(w, edge, 132, '#b9b3a6') + band(w, edge, 10, SUN));
  const me = person(92, x, 316);
  const speed = 104 / between(ms * 0.087, 300, 540);
  // From the player to the middle of the nearest door.
  const start = WAGON * (0.5 + random(1) * 0.4) + speed * ms * 0.2;
  const away = (at: number) => ((((start - speed * at) % WAGON) + WAGON * 1.5) % WAGON) - WAGON / 2;
  let boarding: number | undefined;
  let now = 0;
  touch({
    down() {
      if (boarding !== undefined) return;
      boarding = 0;
      if (Math.abs(away(now)) > 52) end('fail');
    },
  });
  each((at, dt) => {
    now = at;
    if (boarding === undefined) {
      cars.to(((x + away(at) - 121) % WAGON) - WAGON, 0);
      me.to(x, 316 + Math.sin(at / 130) * 4);
      return;
    }
    boarding += dt;
    me.to(x, 316 - boarding * 0.55, 0, 1 - boarding / 900);
    if (boarding > 180) end('win');
  });
};

const cannon: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  const sea = 270;
  const goal = w * 0.68;
  const mouth = { x: 74, y: 218 };
  draw(band(w, 0, H, '#9edcff'));
  const ship = draw(IDEA.ship, goal, sea - 24, 1.35);
  draw(band(w, sea, H, '#2f86c9'));
  draw(`<g fill="none" stroke="${PAPER}" stroke-width="6"><ellipse cx="${goal}" cy="${sea + 22}" rx="46" ry="15"/><path d="M${goal} ${sea - 6}v56M${goal - 62} ${sea + 22}h124"/></g>`);
  draw(`<path d="M-760 ${sea - 6}H118l14 30-20 110H-760z" fill="#8a6a4a"/>`);
  const me = person(62, -2000, 0);
  const gun = draw(IDEA.cannon, 48, sea - 34, 1.1);
  const window = between(ms * 0.1, 340, 600);
  const cycle = window / 0.142;
  const from = random(1) < 0.5 ? 1 : -1;
  const wide = 130;
  let flown: number | undefined;
  touch({ down: () => (flown ??= 0) });
  const shipAt = (at: number) => goal + from * wide * Math.cos((at / cycle) * 2 * Math.PI);
  each((at, dt) => {
    const x = shipAt(at);
    ship.to(x, sea - 24 + Math.sin(at / 200) * 4, Math.sin(at / 260) * 4);
    gun.to(48, sea - 34, flown === undefined ? Math.sin(at / 90) * 2 : -6, flown === undefined ? 1.1 : 1.18);
    if (flown === undefined) return;
    flown = Math.min(1, flown + dt / 300);
    me.to(mouth.x + (goal - mouth.x) * flown, mouth.y + (sea - 40 - mouth.y) * flown - Math.sin(Math.PI * flown) * (100 + turn.level * 4), flown * 400);
    if (flown === 1) end(Math.abs(x - goal) < 66 ? 'win' : 'fail');
  });
};

const brake: Minigame = ({ turn, w, ms, end, each, touch, draw, person, random }) => {
  const road = 270;
  const cliff = w - 40;
  const wide = between(w * 0.34, 96, 180);
  const sign = cliff - wide;
  const skid = 24;
  draw(band(w, 0, H, '#9fd3f2') + `<path d="M-760 ${road}H${cliff}l10 30-14 30 16 30-8 60H-760z" fill="#8a6a4a"/>` + box(-760, road, 760 + cliff, 16, '#4a5160')
    + box(sign, road, wide, 16, '#6bbf59') + box(sign - 4, 150, 8, road - 150, '#c9d3da') + `<circle cx="${sign}" cy="140" r="30" fill="${TOMATO}"/>${words(sign, 147, 19, 'STOP', PAPER)}`);
  const speed = wide / between(ms * 0.1, 330, 560);
  const from = -70 - speed * ms * (0.08 + random(1) * 0.22);
  const car = draw(IDEA.car);
  const me = person(46, 0, 0);
  let braked: number | undefined;
  let nose = from;
  touch({ down: () => nose > 20 && (braked ??= nose) });
  const show = (y: number, tilt: number) => {
    car.to(nose - 60, y, tilt);
    me.to(nose - 62 + tilt * 0.4, y - 40, tilt);
  };
  each((at, dt) => {
    if (braked === undefined) nose += speed * dt;
    else nose += (braked + skid - nose) * Math.min(1, dt / 70);
    me.mood = braked === undefined && nose > sign ? 'panic' : 'idle';
    show(road - 38 + Math.sin(at / 30) * (braked === undefined ? 1.5 : 0), braked === undefined ? 0 : 5);
    if (braked !== undefined && nose > braked + skid - 1.5) end(nose >= sign && nose <= cliff + 14 ? 'win' : 'fail');
    else if (nose > cliff + 40 + turn.level) end('fail');
  });
};

const photo: Minigame = ({ turn, w, ms, end, each, touch, draw, random }) => {
  draw(band(w, 0, H, '#bfe3c0') + Array.from({ length: Math.ceil(w / 90) + 1 }, (_, i) => `<g transform="translate(${i * 90 + 10} 120) scale(1.7)" opacity=".45">${IDEA.tree}</g>`).join('') + band(w, 210, 190, '#4b8b3f'));
  const spots = [0.2, 0.5, 0.8].map((x) => x * w);
  const guests = [IDEA.bear, IDEA.goose, IDEA.panda];
  const first = Math.floor(random(2) * 3);
  const peeks = Array.from({ length: turn.n + 1 }, (_, i) => ({
    moose: i === turn.n, x: spots[(first + i * (random(3) < 0.5 ? 1 : 2)) % 3], el: draw(i === turn.n ? IDEA.moose : guests[(first + i) % 3], -2000, 0, 1.25),
  }));
  draw(spots.map((x) => `<path d="M${x - 62} 330q-20-40 14-56 6-34 40-26 34-20 50 14 34 6 22 68z" fill="#2f6b3c"/><path d="M${x - 40} 330q-6-26 16-34 14-18 34 0 26 4 22 34z" fill="#3c8a4c"/>`).join('') + band(w, 326, 80, '#3c7432'));
  draw(`<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M24 64V24h44M${w - 68} 24h44v40M24 336v40h44M${w - 68} 376h44v-40"/></g><circle cx="${w / 2}" cy="368" r="17" fill="${TOMATO}" stroke="#fff" stroke-width="5"/>`);
  const look = between(ms * 0.17, 580, 950);
  const start = ms * (0.08 + random(5) * 0.1);
  const step = look + 170;
  let now = 0;
  const moose = start + turn.n * step;
  touch({
    down: () => end(now > moose + 60 && now < moose + look + 80 ? 'win' : 'fail'),
  });
  each((at) => {
    now = at;
    for (const [i, p] of peeks.entries()) {
      const t = (at - start - i * step) / look;
      const up = t < 0 || t > 1 ? 0 : Math.min(1, Math.sin(Math.PI * t) * 2.2);
      p.el.shown = up > 0;
      p.el.to(p.x, 300 - up * 92, Math.sin(at / 120) * 4 * up);
    }
    if (at > moose + look + 80) end('fail');
  });
};

const goose: Minigame = ({ turn, w, ms, end, each, touch, draw, person }) => {
  const ground = 312;
  draw(band(w, 0, H, '#a7dcff') + band(w, ground, 90, '#6cb04a') + box(w - 34, ground - 130, 8, 130, INK) + `<path d="M${w - 30} ${ground - 130}l-40 16 40 16z" fill="${TOMATO}"/>`);
  const bird = draw(IDEA.goose, w * 0.6, 116, 1.5);
  const alarm = draw(words(0, 0, 60, '!', TOMATO), w * 0.6 + 88, 90);
  const sign = draw('', w / 2, 366);
  const me = person(84, 44, ground - 40);
  const free = between(ms * 0.27, 900, 1500);
  const watch = between(ms * 0.15, 460, 850);
  const WARNING = 300;
  const GRACE = 200;
  let steps = 0;
  let now = 0;
  const phase = () => now % (free + watch);
  touch({
    down() {
      if (phase() > free + GRACE) {
        end('fail');
        return;
      }
      steps++;
      if (steps >= turn.n) end('win');
    },
  });
  let run = 0;
  let said = '';
  each((at) => {
    now = at;
    const looks = phase() > free;
    alarm.shown = !looks && phase() > free - WARNING;
    bird.to(w * 0.6, 116 + (looks ? 0 : Math.sin(at / 160) * 4), 0, 1.5);
    bird.el.setAttribute('transform', `${bird.el.getAttribute('transform')} scale(${looks ? -1 : 1} 1)`);
    run += (steps / turn.n - run) * 0.2;
    me.to(44 + (w - 90) * run, ground - 40 - Math.abs(Math.sin(run * turn.n * Math.PI)) * 14, 0);
    me.mood = looks ? 'panic' : 'idle';
    const word = looks ? 'FREEZE' : 'WALK';
    if (word === said) return;
    said = word;
    sign.html = box(-88, -30, 176, 54, looks ? TOMATO : SKY, 'rx="18"') + words(0, 9, 28, word, looks ? PAPER : INK);
  });
};

export const MOMENTS = { train, cannon, brake, photo, goose };
