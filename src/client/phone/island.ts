import {
  DEEDS, ITEMS, MOST_LOGS, places, SNAKES, WATER,
  type Bag, type Deed, type IslandPhone, type IslandVotePhone, type ItemId, type Job, type Lack,
} from '../../games/island/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { deedArt, itemArt, jobArt, supplyIcon } from '../lib/island.ts';
import { accuseScreen } from './accuse.ts';
import { introScreen, podiumScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './island.css';

type Rations = keyof Bag;
/** What is open on this phone. */
interface Open { item?: ItemId; deed?: Deed; aiming?: boolean }
interface Draw { state: PhoneState; d: IslandPhone; ctx: PhoneContext; open: Open; redraw(): void }

const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!.name;
const button = (cls: string, text: string, onclick: () => void, disabled = false) => h(`button.${cls}`, { onclick, disabled }, text);
const thing = (what: Rations) => (what === 'food' ? 'fish' : 'water');

const stats = (d: IslandPhone) => h('div.isl-stats', {},
  h('span', {}, supplyIcon('food'), String(d.food)), h('span', {}, supplyIcon('water'), String(d.water)), h('span', {}, `Raft: ${places(d.places)}`), h('span', {}, `${d.people.length} here`));

const missing = (l: Lack) => [l.food && `${l.food} food`, l.water && `${l.water} water`, l.place && places(l.place)].filter(Boolean).join(', ');

const notes = (d: IslandPhone) => d.notes.length > 0 && h('div.isl-notes-box', {}, ...d.notes.map((n) => h('p', {}, n)));

function people({ state, d }: Draw, pick: (id: string) => void) {
  const others = d.people.filter((id) => id !== state.me.id);
  return h('div.isl-people', { 'data-many': others.length > 4 }, ...others.map((id) =>
    h('button.isl-one', { onclick: () => pick(id) }, avatar(state.players.find((p) => p.id === id)!), h('span', {}, nameOf(state, id)))));
}

/** What only this player has. In the evening, a tap opens it. */
function bag(x: Draw, live: boolean): Node[] {
  const { d, open, redraw, ctx } = x;
  const rations = (['food', 'water'] as const).filter((w) => d.bag[w]);
  return [
    h('div.isl-bag', {},
      ...rations.map((w) => h('div.isl-row.isl-secret', {}, supplyIcon(w), h('span', {}, `Hidden ${thing(w)}: ${d.bag[w]}`),
        live && Boolean(d.lack?.[w]) && !d.own[w] && button('isl-mini', 'Eat it', () => ctx.act('eat', w)),
        live && button('isl-mini', 'Give back', () => ctx.act('back', w)))),
      ...d.items.map((id) => h('button.isl-row', { onclick: () => {
        open.item = id;
        open.aiming = false;
        redraw();
      } }, itemArt(id), h('span', {}, ITEMS[id].name))),
      !rations.length && !d.items.length && h('p.isl-empty', {}, 'Your bag is empty. The wreck has more.')),
  ];
}

function itemDetail(x: Draw, id: ItemId, live: boolean): Node[] {
  const { d, open, redraw, ctx } = x;
  const { name, text, aim, food, water } = ITEMS[id];
  const close = () => {
    open.item = undefined;
    open.aiming = false;
    redraw();
  };
  const play = (more: object = {}) => {
    ctx.act('play', { item: id, ...more });
    close();
  };
  if (open.aiming) return [h('h2', {}, `${name}: who?`), people(x, (target) => play({ target })), h('div.isl-buttons', {}, button('isl-back', 'Back', close))];
  const helpsMe = aim === 'share' && d.lack && Boolean((food && d.lack.food && !d.own.food) || (water && d.lack.water && !d.own.water));
  return [
    h('div.isl-card', {}, itemArt(id), h('b', {}, name), h('p', {}, text)),
    h('div.isl-buttons', {}, button('isl-back', 'Back', close),
      live && helpsMe && button('isl-go', 'Only for me', () => play({ me: true })),
      live && button('isl-go', aim === 'share' ? 'For everybody' : aim === 'player' ? 'Choose who' : 'Play it', () => {
        if (aim !== 'player') play();
        else {
          open.aiming = true;
          redraw();
        }
      }),
      !live && h('p.isl-later', {}, 'You can play it in the evening.')),
  ];
}

function choose(x: Draw): Node[] {
  const { d, ctx } = x;
  const { job } = d;
  if (d.resting) return [h('h2', {}, 'You rest today'), h('p.isl-text', {}, 'Lie still, and watch the camp. You will see if the monkey steals something. Tell them tonight, or do not.')];
  if (!job) {
    const full = d.items.length >= 5;
    const jobs: [Job, string, string][] = [
      ['fish', 'Fish', `${1 + d.extra.fish} to ${4 + d.extra.fish} food`],
      ['water', 'Fetch water', `${WATER[d.weather] + d.extra.water} water today`],
      ['wood', 'Chop wood', `${1 + d.extra.wood} to ${MOST_LOGS + d.extra.wood} logs, and snakes`],
      ['wreck', 'Search the wreck', full ? 'Your bag is full' : '1 secret item'],
    ];
    return [h('h2', {}, d.lastDay ? 'The last day. What do you do?' : 'What do you do today?'),
      h('div.isl-jobs', {}, ...jobs.map(([id, name, hint]) => h('button.isl-job', { onclick: () => ctx.act('job', id), disabled: id === 'wreck' && full }, jobArt(id), h('b', {}, name), h('small', {}, hint))))];
  }
  if (job.job === 'wood' && !job.done) {
    const risk = Math.round(SNAKES[job.got - d.extra.wood - 1] * 100);
    return [h('h2', {}, `You have ${job.got} log${job.got > 1 ? 's' : ''}. One more?`), h('div.isl-logs', {}, ...Array.from({ length: job.got }, () => supplyIcon('wood'))),
      h('p.isl-text', {}, d.boots ? 'Your boots laugh at snakes.' : `Risk of a snake: ${risk} in 100. A bite costs you the logs, and tomorrow.`),
      h('div.isl-buttons', {}, button('isl-go', 'One more log', () => ctx.act('more')), button('isl-back', 'Stop', () => ctx.act('enough')))];
  }
  if (!job.done) {
    const what = job.job === 'fish' ? 'fish' : 'water';
    return [h('h2', {}, `You have ${job.got} ${what}. The others see only the total.`), h('div.isl-logs', {}, ...Array.from({ length: job.got }, () => jobArt(job.job))),
      h('div.isl-buttons.isl-tall', {}, button('isl-go', job.got > 1 ? `Bring all ${job.got} to the camp` : 'Bring it to the camp', () => ctx.act('bring', false)),
        button('isl-back', job.got > 1 ? `Hide 1, bring ${job.got - 1}` : 'Hide it, bring nothing', () => ctx.act('bring', true)))];
  }
  if (job.job === 'wreck') {
    return job.item ? [h('h2', {}, 'You found this. Keep it secret.'), h('div.isl-card', {}, itemArt(job.item), h('b', {}, ITEMS[job.item].name), h('p', {}, ITEMS[job.item].text))]
      : [h('h2', {}, 'You found wet socks'), h('p.isl-text', {}, 'The wreck is empty now. They are not even your size.')];
  }
  const said = job.job === 'wood' ? (job.bitten ? 'A snake! You drop most of it, and you rest tomorrow.' : `You bring ${job.got} log${job.got > 1 ? 's' : ''}.`)
    : job.kept ? `You hide 1, and bring ${job.got - 1}. Look innocent.` : `You bring all ${job.got}. How honest.`;
  return [h('h2', {}, 'Done. Waiting for the others.'), h('p.isl-text', {}, said)];
}

function evening(x: Draw): Node[] {
  const { d, ctx, open } = x;
  const item = open.item && d.items.includes(open.item) ? open.item : undefined;
  if (item) return itemDetail(x, item, true);
  const short = d.stage === 'short';
  const title = d.ready ? (d.wantsLeave ? 'You want to leave tonight' : 'Waiting for the others') : short ? (d.safe ? 'You have your own. You are safe tonight.' : missing(d.lack!) ? `Missing: ${missing(d.lack!)}. Can you help?` : 'Nothing is missing now') : 'Your bag. Talk, and play items.';
  return [h('h2', {}, title), notes(d) || h('i'), ...bag(x, true),
    h('div.isl-buttons', {},
      d.canLeave && button(`isl-back${d.wantsLeave ? '.isl-on' : ''}`, 'Leave tonight', () => ctx.act('leave')),
      button(`isl-go${d.ready && !d.wantsLeave ? '.isl-on' : ''}`, short ? (d.ready ? 'Ready' : 'That is all I do') : d.lastDay ? 'To the raft' : d.canLeave ? 'Stay tonight' : 'I am ready', () => ctx.act('ready'), d.ready && (!d.wantsLeave && !d.canLeave)))];
}

function outcast(x: Draw): Node[] {
  const { d, ctx, open, state, redraw } = x;
  const o = d.outcast!;
  if (o.open) {
    return [h('h2', {}, 'You live on the other side now. What do you want? It is a secret.'),
      h('div.isl-goals', {},
        h('button.isl-goal', { onclick: () => ctx.act('goal', 'home') }, h('b', {}, 'I want to go home'), h('span', {}, 'If the raft has a free place, the travellers can choose you. You escape too.')),
        h('button.isl-goal', { onclick: () => ctx.act('goal', 'cult') }, h('b', {}, 'I love the coconut cult'), h('span', {}, 'You get 30 points if at least half of all players do not escape.')))];
  }
  const aim = o.goal === 'cult' ? 'Your secret goal: at least half of you never leave.' : 'Your secret goal: be loved, and get a free place on the raft.';
  const spied = o.seen && h('p.isl-spied', {}, `From the bushes you saw: ${nameOf(state, o.seen.id)} has this: ${ITEMS[o.seen.item].name}.`);
  if (d.stage === 'choose' && !o.deed) {
    if (open.deed) {
      return [h('h2', {}, 'Who gets the coconut?'), people(x, (target) => ctx.act('deed', { deed: open.deed, target })), h('div.isl-buttons', {}, button('isl-back', 'Back', () => {
        open.deed = undefined;
        redraw();
      }))];
    }
    return [h('h2', {}, 'Help them, or haunt them? Nobody knows who it was.'), h('div.isl-deeds', {}, ...(Object.keys(DEEDS) as Deed[]).map((deed) =>
      h('button.isl-deed', { class: `isl-deed ${DEEDS[deed].kind ? 'kind' : ''}`, onclick: () => {
        if (deed !== 'nut') ctx.act('deed', { deed });
        else {
          open.deed = deed;
          redraw();
        }
      } }, deedArt(deed), h('span', {}, h('b', {}, DEEDS[deed].name), h('small', {}, DEEDS[deed].text)))))];
  }
  if (o.messages.length) {
    return [h('h2', {}, 'Send a message in a bottle. It appears on the TV.'), h('div.isl-goals', {}, ...o.messages.map((m) => h('button.isl-goal', { onclick: () => ctx.act('bottle', m) }, h('span', {}, m)))), spied || h('i')];
  }
  return [h('h2', {}, d.stage === 'choose' ? `${DEEDS[o.deed!].name}. It is on its way.` : 'You are with the coconut cult'), h('p.isl-text', {}, aim), spied || h('i')];
}

function body(x: Draw): Node[] {
  const { d, open } = x;
  if (d.escaped !== undefined) return [h('h2', {}, d.escaped ? 'You got off the island!' : 'You are still on the island'), h('p.isl-text', {}, d.stage === 'truth' ? 'And now the bags are opened. Look at the TV.' : 'Look at the TV.')];
  if (d.out) return outcast(x);
  if (d.stage === 'choose') return choose(x);
  if (d.stage === 'talk' || d.stage === 'short') return evening(x);
  const item = open.item && d.items.includes(open.item) ? open.item : undefined;
  return item ? itemDetail(x, item, false) : [h('h2', {}, 'Look at the TV. This is your bag.'), ...bag(x, false)];
}

const beach: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const top = h('div.isl-top');
  const box = h('div.isl-main');
  root.append(top, box);
  document.body.classList.add('full');
  const fit = fitScreen(root, '.isl-main, .isl-bag, .isl-row, .isl-card, .isl-jobs, .isl-job, .isl-goals, .isl-goal, .isl-deeds, .isl-deed, .isl-people, .isl-one, .isl-buttons button');
  const open: Open = {};
  let shown = '';
  let stage = '';
  return (state) => {
    const d = state.view.data as IslandPhone;
    clock.set(state.view.timer);
    root.classList.toggle('isl-idle', !state.view.timer);
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    if (stage !== d.stage) {
      stage = d.stage;
      open.deed = undefined;
      open.aiming = false;
    }
    const redraw = () => {
      replace(top, stats(d));
      replace(box, ...body({ state, d, ctx, open, redraw }));
      fit();
    };
    redraw();
  };
};

const TITLES: Record<IslandVotePhone['why'], [title: string, waiting: string]> = {
  food: ['Who gets nothing, and has to go?', 'You cannot vote tonight. Look at the TV, and hope.'],
  raft: ['Who stays on the island?', 'You cannot vote tonight. Look at the TV, and hope.'],
  tie: ['A tie. You decide who joins you.', 'It is a tie. The outcasts decide.'],
  save: ['Who gets a free place on the raft?', 'The travellers are choosing who to save. Look lovable.'],
};

const vote: Screen = (root, first, ctx) => {
  const [title, waiting] = TITLES[(first.view.data as IslandVotePhone).why];
  return accuseScreen({ title, waiting, nobody: 'Nobody', from: (d: IslandVotePhone) => d.vote })(root, first, ctx);
};

export const islandScreens: Record<string, Screen> = {
  'island:intro': introScreen,
  'island:beach': beach,
  'island:vote': vote,
  'island:final': podiumScreen('The best castaway'),
};
