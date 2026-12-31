import '../lib/old.ts';
import { real } from '../lib/freeze.ts';
import './phone.css';
import { LOOK_COUNT, type PhoneState, type ToPhone } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace, replay, sceneName } from '../lib/dom.ts';
import { Socket } from '../lib/socket.ts';
import { matchVersion } from '../lib/version.ts';
import { agentsScreens } from './agents.ts';
import { bluffScreens } from './bluff.ts';
import { brainScreens } from './brain.ts';
import { doodleScreens } from './doodle.ts';
import { dialScreens } from './dial.ts';
import { roomsScreens } from './rooms.ts';
import { countScreens } from './count.ts';
import { diceScreens } from './dice.ts';
import { cluesScreens } from './clues.ts';
import { tasksScreens } from './tasks.ts';
import { defuseScreens } from './defuse.ts';
import { sheepScreens } from './sheep.ts';
import { friendsScreens } from './friends.ts';
import { alibiScreens } from './alibi.ts';
import { hireScreens } from './hire.ts';
import { skullsScreens } from './skulls.ts';
import { closestScreens } from './closest.ts';
import { costumeScreens } from './costume.ts';
import { fiveScreens } from './five.ts';
import { giftsScreens } from './gifts.ts';
import { funeralScreens } from './funeral.ts';
import { queueScreens } from './queue.ts';
import { dungeonScreens } from './dungeon.ts';
import { liftScreens } from './lift.ts';
import { quipScreens } from './quip.ts';
import { storyScreens } from './story.ts';
import { percentScreens } from './percent.ts';
import { trolleyScreens } from './trolley.ts';
import { snailsScreens } from './snails.ts';
import { trainScreens } from './train.ts';
import { waitersScreens } from './waiters.ts';
import { boardScreens } from './board.ts';
import { rentScreens } from './rent.ts';
import { gremlinScreens } from './gremlin.ts';
import { smellScreens } from './smell.ts';
import { grandmaScreens } from './grandma.ts';
import { manorScreens } from './manor.ts';
import { islandScreens } from './island.ts';
import { customsScreens } from './customs.ts';
import { directorsScreens } from './directors.ts';
import { fakeScreens } from './fake.ts';
import { heistScreens } from './heist.ts';
import { telephoneScreens } from './telephone.ts';
import { onelineScreens } from './oneline.ts';
import { shirtsScreens } from './shirts.ts';
import { impostorScreens } from './impostor.ts';
import { badnightScreens } from './badnight.ts';
import { villageScreens } from './village.ts';
import { crimeScreens } from './crime.ts';
import { cellarScreens } from './cellar.ts';
import { brakesScreens } from './brakes.ts';
import { townScreens } from './town.ts';
import { golfScreens } from './golf.ts';
import { spotScreens } from './spot.ts';
import { peaksScreens } from './peaks.ts';
import { geeseScreens } from './geese.ts';
import { rollScreens } from './roll.ts';
import { lettersScreens } from './letters.ts';
import { adventureScreens } from './adventure.ts';
import { houseScreens } from './house.ts';
import { vendingScreens } from './vending.ts';
import { solitaireScreens } from './solitaire.ts';
import { cakeScreens } from './cake.ts';
import { removalsScreens } from './removals.ts';
import { overthrowScreens } from './overthrow.ts';
import { deskScreens } from './desk.ts';
import { afterdarkScreens } from './afterdark.ts';
import { potionsScreens } from './potions.ts';
import { stairsScreens } from './stairs.ts';
import { thinkingScreens } from './thinking.ts';
import { nonsenseScreens } from './nonsense.ts';
import { dogsScreens } from './dogs.ts';
import { disappointScreens } from './disappoint.ts';
import { lockedinScreens } from './lockedin.ts';
import { crumbsScreens } from './crumbs.ts';
import { wordsScreens } from './words.ts';
import { bathScreens } from './bath.ts';
import { offerScreens } from './offer.ts';
import { onewordScreens } from './oneword.ts';
import { surveyScreens } from './survey.ts';
import { sliceScreens } from './slice.ts';
import { tunnelScreens } from './tunnel.ts';
import { ideaScreens } from './idea.ts';
import { knowsScreens } from './knows.ts';
import { lobby, waiting } from './lobby.ts';
import { opening } from './opening.ts';
import { lookPicker } from './looks.ts';
import { endButton, PAUSE, pauseCover } from './paused.ts';
import { monsterScreens } from './monster.ts';
import { shipScreens } from './ship.ts';

export interface PhoneContext {
  act(a: string, v?: unknown): void;
  /** Sends a JPEG to the game, and returns whether it arrived. */
  upload(photo: Blob): Promise<boolean>;
}
export type Screen = (root: HTMLElement, state: PhoneState, ctx: PhoneContext) => ((state: PhoneState) => void) | void;

export const store = {
  get: (key: string) => localStorage.getItem(`party:${key}`) ?? '',
  set: (key: string, value: string) => localStorage.setItem(`party:${key}`, value),
};
const app = document.getElementById('app')!;
app.classList.add('freezes');
const toast = h('div.toast');
document.body.append(toast);

let room = /^\/([a-z]{4})$/i.exec(location.pathname)?.[1].toUpperCase() ?? '';
let name = store.get('name');
let look = store.get('look') ? Number(store.get('look')) : Math.floor(Math.random() * LOOK_COUNT);
let joined = false;
let current = '';
let update: ((s: PhoneState) => void) | void;
let toastTimer = 0;

const tokenKey = () => `token:${room}`;

function showToast(message: string, sticky = false) {
  toast.textContent = message;
  replay(toast, 'show');
  real.clearTimeout(toastTimer);
  if (!sticky) toastTimer = real.setTimeout(() => toast.classList.remove('show'), 3500);
}

const socket = new Socket<ToPhone>(
  () => (room && (name || store.get(tokenKey())) ? { t: 'join', room, name, token: store.get(tokenKey()) || undefined, look } : undefined),
  (msg) => {
    if (msg.t === 'state') {
      matchVersion(msg.version);
      render(msg);
    } else if (msg.t === 'joined') {
      joined = true;
      room = msg.room;
      store.set(tokenKey(), msg.token);
      history.replaceState(null, '', `/${room}`);
    } else if (msg.t === 'buzz') navigator.vibrate?.(msg.ms);
    else {
      showToast(msg.message);
      if (msg.code !== 'rejected') joinForm();
    }
  },
  (online, code) => {
    if (online) {
      if (joined) toast.classList.remove('show');
      return;
    }
    if (code === 4000 || code === 4001) {
      socket.stop();
      joined = false;
      joinForm();
      showToast(code === 4000 ? 'You are playing in another tab.' : 'You were removed from the room.');
    } else if (joined) showToast('Reconnecting...', true);
  },
);

const ctx: PhoneContext = {
  act: (a, v) => socket.send({ t: 'act', a, v }),
  upload: (photo) =>
    fetch(`/photo/${room}`, { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-token': store.get(tokenKey()) }, body: photo })
      .then((r) => r.ok, () => false),
};

const cover = pauseCover(ctx);
toast.before(cover.root);

function joinForm() {
  cover.update();
  current = 'join';
  document.body.classList.remove('full');
  document.body.dataset.game = 'lobby';
  const code = h('input', { value: room, maxlength: 4, autocapitalize: 'characters', autocomplete: 'off', id: 'code', required: true }) as HTMLInputElement;
  const who = h('input', { value: name, maxlength: 12, autocomplete: 'off', id: 'name', required: true }) as HTMLInputElement;
  const looks = lookPicker((chosen) => {
    look = chosen;
    store.set('look', String(look));
    looks.update(look);
  });
  looks.update(look);
  const form = h('form.join', {},
    h('h1.display', {}, "Gandolfi's Game Night"),
    h('p.join-label', {}, 'Pick your avatar'), looks.el,
    h('label', { for: 'name' }, 'Your name'), who,
    h('label', { for: 'code' }, 'Room code'), code,
    h('button.big', { type: 'submit' }, 'Join'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    room = code.value.trim().toUpperCase();
    name = who.value.trim();
    store.set('name', name);
    socket.connect();
  });
  replace(app, form);
}

const SCREENS: Record<string, Screen> = {
  'lobby:lobby': lobby,
  'waiting:waiting': waiting,
  ...bluffScreens,
  ...shipScreens,
  ...brainScreens,
  ...doodleScreens,
  ...agentsScreens,
  ...monsterScreens,
  ...dialScreens,
  ...roomsScreens,
  ...countScreens,
  ...diceScreens,
  ...cluesScreens,
  ...tasksScreens,
  ...defuseScreens,
  ...sheepScreens,
  ...friendsScreens,
  ...alibiScreens,
  ...hireScreens,
  ...skullsScreens,
  ...closestScreens,
  ...costumeScreens,
  ...fiveScreens,
  ...knowsScreens,
  ...crimeScreens,
  ...ideaScreens,
  ...tunnelScreens,
  ...crumbsScreens,
  ...wordsScreens,
  ...bathScreens,
  ...offerScreens,
  ...onewordScreens,
  ...surveyScreens,
  ...sliceScreens,
  ...lockedinScreens,
  ...disappointScreens,
  ...dogsScreens,
  ...nonsenseScreens,
  ...thinkingScreens,
  ...stairsScreens,
  ...potionsScreens,
  ...afterdarkScreens,
  ...deskScreens,
  ...overthrowScreens,
  ...removalsScreens,
  ...cakeScreens,
  ...vendingScreens,
  ...solitaireScreens,
  ...houseScreens,
  ...adventureScreens,
  ...lettersScreens,
  ...rollScreens,
  ...geeseScreens,
  ...peaksScreens,
  ...spotScreens,
  ...golfScreens,
  ...townScreens,
  ...brakesScreens,
  ...cellarScreens,
  ...villageScreens,
  ...badnightScreens,
  ...impostorScreens,
  ...shirtsScreens,
  ...onelineScreens,
  ...telephoneScreens,
  ...heistScreens,
  ...fakeScreens,
  ...directorsScreens,
  ...customsScreens,
  ...islandScreens,
  ...manorScreens,
  ...grandmaScreens,
  ...smellScreens,
  ...gremlinScreens,
  ...rentScreens,
  ...boardScreens,
  ...waitersScreens,
  ...trainScreens,
  ...snailsScreens,
  ...trolleyScreens,
  ...percentScreens,
  ...storyScreens,
  ...quipScreens,
  ...liftScreens,
  ...dungeonScreens,
  ...queueScreens,
  ...funeralScreens,
  ...giftsScreens,
};

function header(state: PhoneState) {
  const { me } = state;
  return h('header', {}, avatar(me), h('div', {}, h('b', {}, me.nick), h('small', {}, me.name)), h('div.menu-spot'));
}

function vipMenu(state: PhoneState, spot: Element) {
  const wanted = !state.me.vip || state.game === 'lobby' || state.opening ? '' : state.canSkip ? 'skip' : 'end';
  if ((spot as HTMLElement).dataset.kind === wanted) return;
  (spot as HTMLElement).dataset.kind = wanted;
  if (!wanted) return replace(spot);
  replace(spot, h('button.chip.pause', { 'aria-label': 'Pause the game', html: PAUSE, onclick: () => ctx.act('room:pause') }),
    wanted === 'skip' ? h('button.chip', { onclick: () => ctx.act('room:skip') }, 'Skip') : endButton('button.chip', ctx));
}

function render(state: PhoneState) {
  document.body.dataset.game = state.game;
  const isOpening = state.opening && (state.game !== 'waiting' || state.me.vip);
  const scene = isOpening ? 'opening' : sceneName(state.view.scene);
  const key = `${state.game}:${isOpening ? scene : state.view.scene}`;
  if (key !== current) {
    current = key;
    toast.classList.remove('show');
    document.body.classList.remove('full');
    const main = h('main');
    replace(app, header(state), main);
    main.dataset.scene = `${state.game}-${scene}`;
    update = (isOpening ? opening : SCREENS[`${state.game}:${scene}`])(main, state, ctx);
    scrollTo(0, 0);
  }
  vipMenu(state, app.querySelector('.menu-spot')!);
  update?.(state);
  cover.update(state);
}

joinForm();
if (room && store.get(tokenKey())) socket.connect();
