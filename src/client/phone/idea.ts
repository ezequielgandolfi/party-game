import { minigame, type MinigameId } from '../../games/idea/minigames.ts';
import { ROUNDS, type Gesture, type IdeaFinalPhone, type IdeaPhone, type Result } from '../../games/idea/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { endingText, IDEA, ideaPanel } from '../lib/idea.ts';
import '../lib/idea.css';
import { introScreen, scoresScreen, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import { DRAGS } from './idea/drags.ts';
import { MOVES } from './idea/moves.ts';
import { openStage, type Minigame } from './idea/stage.ts';
import { TAPS } from './idea/taps.ts';
import './idea.css';

const MINIGAMES: Record<MinigameId, Minigame> = { ...TAPS, ...DRAGS, ...MOVES };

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
