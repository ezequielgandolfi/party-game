import '../lib/old.ts';
import '../lib/freeze.ts';
import './tv.css';
import type { FromClient, ToTv, TvState } from '../../shared/protocol.ts';
import { h, sceneName } from '../lib/dom.ts';
import { Socket } from '../lib/socket.ts';
import { matchVersion } from '../lib/version.ts';
import { agentsScenes } from './agents.ts';
import { HILLS, NORBERT } from './art.ts';
import * as audio from './audio.ts';
import { bluffScenes } from './bluff.ts';
import { brainScenes } from './brain.ts';
import { devBar, devMode } from './dev.ts';
import { doodleScenes } from './doodle.ts';
import { dialScenes } from './dial.ts';
import { roomsScenes } from './rooms.ts';
import { countScenes } from './count.ts';
import { diceScenes } from './dice.ts';
import { cluesScenes } from './clues.ts';
import { tasksScenes } from './tasks.ts';
import { defuseScenes } from './defuse.ts';
import { sheepScenes } from './sheep.ts';
import { friendsScenes } from './friends.ts';
import { alibiScenes } from './alibi.ts';
import { hireScenes } from './hire.ts';
import { skullsScenes } from './skulls.ts';
import { closestScenes } from './closest.ts';
import { costumeScenes } from './costume.ts';
import { fiveScenes } from './five.ts';
import { giftsScenes } from './gifts.ts';
import { funeralScenes } from './funeral.ts';
import { queueScenes } from './queue.ts';
import { dungeonScenes } from './dungeon.ts';
import { liftScenes } from './lift.ts';
import { quipScenes } from './quip.ts';
import { storyScenes } from './story.ts';
import { percentScenes } from './percent.ts';
import { trolleyScenes } from './trolley.ts';
import { snailsScenes } from './snails.ts';
import { trainScenes } from './train.ts';
import { waitersScenes } from './waiters.ts';
import { boardScenes } from './board.ts';
import { rentScenes } from './rent.ts';
import { gremlinScenes } from './gremlin.ts';
import { smellScenes } from './smell.ts';
import { grandmaScenes } from './grandma.ts';
import { manorScenes } from './manor.ts';
import { islandScenes } from './island.ts';
import { customsScenes } from './customs.ts';
import { directorsScenes } from './directors.ts';
import { fakeScenes } from './fake.ts';
import { heistScenes } from './heist.ts';
import { telephoneScenes } from './telephone.ts';
import { onelineScenes } from './oneline.ts';
import { shirtsScenes } from './shirts.ts';
import { impostorScenes } from './impostor.ts';
import { badnightScenes } from './badnight.ts';
import { villageScenes } from './village.ts';
import { crimeScenes } from './crime.ts';
import { cellarScenes } from './cellar.ts';
import { brakesScenes } from './brakes.ts';
import { townScenes } from './town.ts';
import { golfScenes } from './golf.ts';
import { spotScenes } from './spot.ts';
import { peaksScenes } from './peaks.ts';
import { geeseScenes } from './geese.ts';
import { rollScenes } from './roll.ts';
import { lettersScenes } from './letters.ts';
import { adventureScenes } from './adventure.ts';
import { houseScenes } from './house.ts';
import { vendingScenes } from './vending.ts';
import { solitaireScenes } from './solitaire.ts';
import { cakeScenes } from './cake.ts';
import { removalsScenes } from './removals.ts';
import { overthrowScenes } from './overthrow.ts';
import { deskScenes } from './desk.ts';
import { afterdarkScenes } from './afterdark.ts';
import { potionsScenes } from './potions.ts';
import { stairsScenes } from './stairs.ts';
import { thinkingScenes } from './thinking.ts';
import { nonsenseScenes } from './nonsense.ts';
import { dogsScenes } from './dogs.ts';
import { disappointScenes } from './disappoint.ts';
import { lockedinScenes } from './lockedin.ts';
import { crumbsScenes } from './crumbs.ts';
import { wordsScenes } from './words.ts';
import { bathScenes } from './bath.ts';
import { offerScenes } from './offer.ts';
import { onewordScenes } from './oneword.ts';
import { surveyScenes } from './survey.ts';
import { sliceScenes } from './slice.ts';
import { tunnelScenes } from './tunnel.ts';
import { ideaScenes } from './idea.ts';
import { knowsScenes } from './knows.ts';
import { lobby } from './lobby.ts';
import { opening } from './opening.ts';
import { monsterScenes } from './monster.ts';
import { logo, stream, type Scene } from './scenes.ts';
import { pauseCover } from './paused.ts';
import { shipClear, shipFly, shipIntro, shipLost, shipWon } from './ship.ts';
import { updatePanel } from './update.ts';

const SCENES: Record<string, Scene> = {
  'lobby:lobby': lobby,
  ...bluffScenes,
  ...brainScenes,
  ...doodleScenes,
  ...agentsScenes,
  ...monsterScenes,
  ...dialScenes,
  ...roomsScenes,
  ...countScenes,
  ...diceScenes,
  ...cluesScenes,
  ...tasksScenes,
  ...defuseScenes,
  ...sheepScenes,
  ...friendsScenes,
  ...alibiScenes,
  ...hireScenes,
  ...skullsScenes,
  ...closestScenes,
  ...costumeScenes,
  ...fiveScenes,
  ...knowsScenes,
  ...crimeScenes,
  ...ideaScenes,
  ...tunnelScenes,
  ...crumbsScenes,
  ...wordsScenes,
  ...bathScenes,
  ...offerScenes,
  ...onewordScenes,
  ...surveyScenes,
  ...sliceScenes,
  ...lockedinScenes,
  ...disappointScenes,
  ...dogsScenes,
  ...nonsenseScenes,
  ...thinkingScenes,
  ...stairsScenes,
  ...potionsScenes,
  ...afterdarkScenes,
  ...deskScenes,
  ...overthrowScenes,
  ...removalsScenes,
  ...cakeScenes,
  ...vendingScenes,
  ...solitaireScenes,
  ...houseScenes,
  ...adventureScenes,
  ...lettersScenes,
  ...rollScenes,
  ...geeseScenes,
  ...peaksScenes,
  ...spotScenes,
  ...golfScenes,
  ...townScenes,
  ...brakesScenes,
  ...cellarScenes,
  ...villageScenes,
  ...badnightScenes,
  ...impostorScenes,
  ...shirtsScenes,
  ...onelineScenes,
  ...telephoneScenes,
  ...heistScenes,
  ...fakeScenes,
  ...directorsScenes,
  ...customsScenes,
  ...islandScenes,
  ...manorScenes,
  ...grandmaScenes,
  ...smellScenes,
  ...gremlinScenes,
  ...rentScenes,
  ...boardScenes,
  ...waitersScenes,
  ...trainScenes,
  ...snailsScenes,
  ...trolleyScenes,
  ...percentScenes,
  ...storyScenes,
  ...quipScenes,
  ...liftScenes,
  ...dungeonScenes,
  ...queueScenes,
  ...funeralScenes,
  ...giftsScenes,
  'ship:intro': shipIntro,
  'ship:fly': shipFly,
  'ship:clear': shipClear,
  'ship:won': shipWon,
  'ship:lost': shipLost,
};
const ROOM_KEY = 'party-room';

const stage = h('div.stage');
const scenes = h('div.scenes.freezes');
const bubble = h('div.bubble');
const host = h('div.host.freezes', {}, h('div.norbert', { html: NORBERT }), bubble);
const offline = h('div.offline', {}, 'Looking for the server...');
const notice = h('div.offline');
const roomTag = h('div.room-tag');
const cover = pauseCover();
const updates = updatePanel(() => socket.send({ t: 'update' }));
stage.append(h('div.hills', { html: HILLS }), scenes, host, roomTag, cover.root, updates.root, notice, offline);
const app = document.getElementById('app')!;
app.append(stage);
const dev = devBar((a, v) => socket.send({ t: 'dev', a, v }));
if (devMode) {
  document.body.classList.add('dev');
  document.body.prepend(dev.root);
}

/**
 * Everything is laid out for 1920x1080 and scaled, so it looks the same on any TV. Measures #app because TV browsers
 * can report an innerWidth as wide as the unscaled stage.
 */
function fit() {
  const { clientWidth: width, clientHeight: height } = app;
  const scale = Math.min(width / 1920, height / 1080);
  stage.style.transform = `translate(${(width - 1920 * scale) / 2}px, ${(height - 1080 * scale) / 2}px) scale(${scale})`;
}
addEventListener('resize', fit);
if (window.ResizeObserver) new ResizeObserver(fit).observe(app);
fit();

let current = '';
let update: ((s: TvState) => void) | void;

function render(state: TvState) {
  stage.dataset.game = state.game;
  document.body.dataset.game = state.game;
  updates.render(state);
  dev.render(state);
  roomTag.textContent = state.game === 'lobby' ? '' : `Room ${state.room}`;
  if (state.view.scene !== current) {
    current = state.view.scene;
    stream.listener = undefined;
    for (const old of [...scenes.children] as HTMLElement[]) {
      old.classList.add('leaving');
      setTimeout(() => old.remove(), 350);
    }
    const name = `${state.game}:${sceneName(current)}`;
    const root = h('section.scene', { 'data-scene': name.replace(':', '-') });
    scenes.append(root);
    const draw = SCENES[name](root, state);
    const wait = state.opening && opening(root);
    update = wait ? (s) => { draw?.(s); wait(s); } : draw;
  }
  update?.(state);
  cover.render(state);
}

const socket = new Socket<ToTv>(
  (): FromClient => ({ t: 'tv', room: sessionStorage.getItem(ROOM_KEY) ?? undefined, dev: devMode }),
  (msg) => {
    if (msg.t === 'state') {
      matchVersion(msg.version);
      sessionStorage.setItem(ROOM_KEY, msg.room);
      render(msg);
    } else if (msg.t === 'sfx') audio.sfx(msg.name);
    else if (msg.t === 'music') audio.music(msg.name);
    else if (msg.t === 'stream') stream.listener?.(msg.data);
    else if (msg.t === 'notice') {
      notice.textContent = msg.message;
      notice.classList.add('show');
      setTimeout(() => notice.classList.remove('show'), 5000);
    } else {
      audio.say(msg.clips, msg.cut, (text) => {
        host.classList.toggle('talking', Boolean(text));
        if (text) bubble.textContent = text;
      });
    }
  },
  (online) => offline.classList.toggle('show', !online),
);

function begin() {
  audio.preload();
  socket.connect();
}

// Browsers stay silent until someone presses something, so ask for one press unless sound is already allowed.
if (audio.unlocked()) begin();
else {
  const start = h('div.unlock', {},
    logo(),
    h('div.norbert-asleep', { html: NORBERT }),
    h('button.display', {}, 'Wake Norbert'),
    h('p', {}, 'Click the button, or press OK on the remote'));
  const wake = () => {
    removeEventListener('click', wake);
    removeEventListener('keydown', wake);
    start.remove();
    // Sound can be slow to start, and Norbert's first line would be lost. Never wait forever, though.
    const giveUp = new Promise((r) => setTimeout(r, 3000));
    Promise.race([audio.unlock(), giveUp]).then(begin, begin);
    if (!devMode) document.documentElement.requestFullscreen?.().catch(() => {});
  };
  // Anywhere on the page counts, in case the remote's pointer misses the button.
  addEventListener('click', wake);
  addEventListener('keydown', wake);
  stage.append(start);
  start.querySelector('button')!.focus();
}
