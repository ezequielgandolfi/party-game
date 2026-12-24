import { minigame, type MinigameId } from '../../games/idea/minigames.ts';
import { ROUNDS, type Gesture, type IdeaFinalPhone, type IdeaPhone, type Result } from '../../games/idea/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { IDEA } from '../lib/idea-art.ts';
import { endingText, ideaPanel } from '../lib/idea.ts';
import '../lib/idea.css';
import { introScreen, scoresScreen, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { CHORES } from './idea/chores.ts';
import { CRAFTS } from './idea/crafts.ts';
import { DRAGS } from './idea/drags.ts';
import { FLOATS } from './idea/floats.ts';
import { MOMENTS } from './idea/moments.ts';
import { MOVES } from './idea/moves.ts';
import { PICKS } from './idea/picks.ts';
import { PUZZLES } from './idea/puzzles.ts';
import { openStage, type Minigame } from './idea/stage.ts';
import { TAPS } from './idea/taps.ts';
import { RUBS } from './idea/rubs.ts';
import { SPORTS } from './idea/sports.ts';
import { TASKS } from './idea/tasks.ts';
import { TIMING } from './idea/timing.ts';
import { TRAVEL } from './idea/travel.ts';
import './idea.css';

const MINIGAMES: Record<MinigameId, Minigame> = { ...TAPS, ...DRAGS, ...MOVES, ...MOMENTS, ...PICKS, ...CRAFTS, ...FLOATS, ...PUZZLES, ...TIMING, ...TASKS, ...TRAVEL, ...CHORES, ...RUBS, ...SPORTS };

const HINTS: Record<MinigameId, string> = {
  bear: 'Tap anywhere, as fast as you can',
  scissors: 'Tap left and right in turn',
  button: 'Hands off until the time is over',
  pole: 'Hands off until the time is over',
  duck: 'Tap when you see the !',
  sharks: 'Tap just before each shark',
  pool: 'Tap only when it says STEP',
  wasps: 'Tap each wasp twice',
  avalanche: 'Tap every window',
  sick: 'Rub with your finger',
  mustard: 'Drag along the dotted line',
  toast: 'Drag the toast out. Touch no wall',
  edge: 'Drag everybody over the line',
  dynamite: 'Drag it to the goose, not to a friend',
  balloons: 'Drag every ring to the circle',
  fish: 'Flick each fish away, quickly',
  leaks: 'Hold a finger on every hole at once',
  dive: 'Hold, and let go when the arrow is over the pool',
  marshmallow: 'Hold to heat. Stay in the yellow',
  hammer: 'Draw circles around yourself',
  salmon: 'Drag the basket under each fish',
  downhill: 'Drag left and right, between the trees',
  piano: 'Drag yourself out of the shadow',
  dolphin: 'Hold the side you want to lean to',
  hair: 'Tap anywhere, as fast as you can',
  tower: 'Tap left and right in turn',
  coin: 'Hands off until the time is over',
  popups: 'Hands off until the time is over',
  hurdles: 'Tap just before each fence',
  train: 'Tap when a door is in front of you',
  cannon: 'Tap when the ship is over the target',
  brake: 'Tap when the car is in the green part',
  photo: 'Tap when the moose looks out. Nobody else',
  goose: 'Tap to walk. Stop when the goose turns around',
  burgers: 'Tap each burger that smokes',
  meteors: 'Tap each meteor before it lands',
  eggs: 'Tap the white eggs, never the green ones',
  key: 'Tap the key with the shape on the door',
  corks: 'Tap each cork that moves',
  doors: 'See where the panda is, then tap that door',
  chests: 'Watch where the coin goes, then tap that chest',
  potions: 'Watch which ones light up, then tap them in order',
  torch: 'Move the light until you find your friend',
  lawn: 'Move over all of the grass. Not the flowers',
  campfire: 'Rub left and right, as fast as you can',
  laces: 'Drag along the dotted line',
  heart: 'Drag along the dotted line',
  laser: 'Drag yourself up, through the gaps',
  wires: 'Drag from the left to the same colour',
  snowman: 'Drag each part to its circle',
  vase: 'Drag every piece to the rug',
  steak: 'Flick the steak into the open mouth',
  stale: 'Flick away the food with green hair',
  mines: 'Hold to go down, let go to go up',
  sneeze: 'Hold while the feather is there, then breathe',
  pump: 'Drag the handle up and down',
  dryer: 'Draw circles the other way, like the arrow',
  sweets: 'Drag the basket. Miss the green bottles',
  plane: 'Tap to go up. Stay between clouds and ground',
  waiter: 'Hold the side you want to lean to',
  says: 'Tap only when Norbert himself says so',
  letters: 'Tap the missing letters, in order',
  switches: 'Tap everything that is on. Not the fridge',
  pipes: 'Tap a pipe to turn it',
  cable: 'Drag the round parts until nothing crosses',
  chop: 'Swipe across the vegetables. Not the toaster',
  traffic: 'Each tap crosses one lane',
  belt: 'Tap when there is food in front of you',
  melons: 'Tap to swing, just before each melon',
  vault: 'Swipe up when the mark is on yellow',
  engine: 'Tap to add coal. Stay in the green part',
  sleigh: 'Tap to drop each present on the pile',
  sink: 'Drag them back, again and again',
  bones: 'Drag each bone to its shadow',
  ladder: 'Drag a step into every gap',
  biscuits: 'Dip each one for a moment, then to the plate',
  candles: 'Hold the match on each candle until it burns',
  roll: 'Flick everybody away from the paper',
  snowballs: 'Tap everybody who looks out. Not the goose',
  bigfish: 'Draw circles. Stop when the fish pulls',
  pedal: 'Draw circles, as fast as you can',
  umbrella: 'Drag the umbrella and stay under it',
  rescue: 'Drag the trampoline. Everybody jumps three times',
  lanes: 'Touch the free lane',
  hoops: 'Hold to go up, let go to go down',
  penguin: 'Tap the penguin before it lands',
  tightrope: 'Hold the side you want to lean to',
  straw: 'Drag it up the straw. Do not touch the sides',
  heavy: 'Tap anywhere, faster than it sinks',
  turkey: 'Tap the turkey. Each tap is a bite',
  wetpaint: 'Hands off until the time is over',
  tiptoe: 'One tap for each snore. Never in between',
  spikes: 'Tap each one while it is calm',
  ghosts: 'Tap the ghosts, and then the halves',
  helmet: 'Rub until you can see again',
  suncream: 'Rub everywhere. Lift your finger for more cream',
  fizz: 'Rub up and down. Let go when it says so',
  whale: 'Rub the green teeth. Lift your finger when it closes',
  polar: 'Stroke it, not too fast and not too slow',
  paintegg: 'Rub the egg while it turns',
  badge: 'Drag along the dotted line',
  knife: 'Swipe down on each mark, away from the paw',
  bicycle: 'Drag on what is safe. Leave the rest',
  petals: 'Flick the petals. Never the one with the bee',
  hare: 'Flick the leaves away',
  screws: 'Hold each screw, and let go on green',
  gluecap: 'Draw circles, like the arrow',
  bulbs: 'Draw a circle around each bulb',
  bulls: 'Drag yourself out of the red row',
  canoe: 'Drag left and right. Touch nothing',
  dishes: 'Drag to catch every plate',
  glider: 'Drag up and down, through the gaps',
  spoon: 'Hold the side where the egg should go',
  surf: 'Hold the side you want to lean to',
  weights: 'Tap the side that is too low',
  pisa: 'Hold to push, let go to rest. Stay on green',
};

const data = (s: PhoneState) => s.view.data as IdeaPhone;

/** A hand that shows how a gesture goes. */
const demo = (gesture: Gesture) => h('div.idea-demo', { 'data-gesture': gesture, html: `<svg viewBox="-110 -80 220 170"><g class="idea-hand">${IDEA.hand}</g></svg>` });

const ready: Screen = (root, first) => {
  const d = data(first);
  document.body.classList.add('full');
  root.append(h('div.idea-ready', {}, d.double && h('b', {}, 'Double points'), h('div.display', {}, d.shout), demo(d.gesture), h('p', {}, HINTS[d.kind])));
  fitScreen(root, '.idea-ready');
};

const play: Screen = (root, first, ctx) => {
  const d = data(first);
  document.body.classList.add('full');
  const fill = h('i');
  const arena = h('div.idea-arena');
  const text = h('div.idea-text', {}, d.shout);
  root.append(h('div.idea-fuse', {}, fill), text, arena);
  const points = h('b.display');
  let stage: ReturnType<typeof openStage> | undefined;
  let ended = false;
  const finish = (result: Result) => {
    if (ended) return;
    ended = true;
    stage?.stop();
    text.hidden = true;
    const panel = ideaPanel(d.kind, first.me.look);
    panel.show(result, d.ending, false);
    root.append(h('div.idea-verdict', { class: `idea-verdict ${result}` }, points, panel.el, h('p', {}, endingText(d.kind, result, d.ending))));
    if (result !== 'win') navigator.vibrate?.(150);
  };
  if (d.result) finish(d.result);
  else {
    stage = openStage(arena, MINIGAMES[d.kind], {
      turn: d, look: first.me.look, ms: d.ms, late: minigame(d.kind).steady ? 'win' : 'fail',
      tick: (left) => (fill.style.transform = `scaleX(${left})`),
      finished(result, left) {
        finish(result);
        ctx.act('result', { result, left });
      },
    });
  }
  return (state) => {
    const { result, gained } = data(state);
    if (!result) return;
    finish(result);
    points.textContent = gained ? `${gained > 0 ? '+' : ''}${gained}` : 'No points';
  };
};

const final: Screen = (root, first, ctx) => {
  const { best, alone, score } = first.view.data as IdeaFinalPhone;
  if (alone) root.append(h('div.score', {}, h('p', {}, best.beaten ? 'A new record' : 'You finished with'), h('div.display', {}, String(score))));
  else scoresScreen('The goose will remember you')(root, first, ctx);
  root.append(h('p.lead', {}, `You survived ${best.saved} of ${ROUNDS}.${best.beaten && !alone ? ' Your new record!' : best.best > score ? ` Your record is ${best.best}.` : ''}`));
  if (first.me.vip) root.append(toLobby(ctx));
};

export const ideaScreens: Record<string, Screen> = {
  'idea:intro': introScreen,
  'idea:ready': ready,
  'idea:play': play,
  'idea:final': final,
};
