import { COLS, GOALS, isTrick, loose, ROWS, waysToDig, type Trick } from '../../games/tunnel/mine.ts';
import { ROUNDS, type RolePhone, type TunnelPhone, type VerdictPhone } from '../../games/tunnel/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { avatar } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { BRIBE_ART, GOAL_NAMES, GOLD_ART, kindArt, MINE, mineArt, SEAL, TRICK_NAMES } from '../lib/tunnel.ts';
import { accuseScreen } from './accuse.ts';
import { finalScreen, introScreen, scoresScreen, timeBar } from './common.ts';
import type { Screen } from './main.ts';
import { mapPicker } from './map.ts';
import { roleScreen, secretCard, type Secret } from './secret.ts';
import './tunnel.css';

const nameOf = (state: PhoneState, id: string) => state.players.find((p) => p.id === id)!.name;

const HOW: Record<Trick, string> = {
  break: 'Whose drill do you break?', fix: 'Whose drill do you repair?', map: 'Which box do you look into?', rock: 'Where does the tunnel fall in?',
};

function secretOf(paid: boolean, known: TunnelPhone['me']['known'] = []): Secret {
  const boxes = known.map(({ cell, gold }) => `${GOAL_NAMES[cell]}: ${gold ? 'GOLD' : 'a stone'}`).join(', ');
  return {
    title: paid ? 'Paid by the competition' : 'Honest digger',
    text: boxes ? `Boxes: ${boxes}` : paid ? 'Nobody may find the gold' : 'Find the gold',
  };
}

const dig: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  let now = first.view.data as TunnelPhone;
  let state = first;
  const map = mapPicker({ ...MINE, art: '', places: [], size: 0, onPick() {} });
  const sheet = map.el.firstElementChild as HTMLElement;
  const art = sheet.firstElementChild!;
  const people = h('div.tunnel-people');
  const text = h('p.tunnel-text');
  const hand = h('div.tunnel-hand');
  const toss = h('button.tunnel-key.tunnel-toss', { onclick: () => chosen !== undefined && act('discard', chosen) }, 'Throw away') as HTMLButtonElement;
  const spin = h('button.tunnel-key', { onclick: () => turnIt() }, 'Turn') as HTMLButtonElement;
  const send = h('button.tunnel-key.tunnel-send', { onclick: () => play() }, 'Play') as HTMLButtonElement;
  const secret = h('div.tunnel-secret');
  root.append(h('div.tunnel-body', {}, h('div.tunnel-view', {}, map.el, people), h('div.tunnel-panel', {}, text, hand, h('div.tunnel-keys', {}, toss, spin, send), secret)));

  let chosen: number | undefined;
  let target: { cell?: number; tile?: string; who?: string } = {};
  let sentAt = -1;
  let whole = '';

  const mine = () => now.diggers.find((d) => d.id === first.me.id)!;
  const myTurn = () => mine().active && sentAt !== (now.last?.n ?? 0);
  const kind = () => now.me.hand.find((c) => c.id === chosen)?.kind;
  const ways = () => {
    const k = kind();
    return k && !isTrick(k) && !mine().stuck ? waysToDig(now.mine, k) : [];
  };
  /** The places on the map where this card can go. */
  function places() {
    const k = kind();
    if (k === 'map') return GOALS.filter((g) => !now.mine[g]);
    if (k === 'rock') return loose(now.mine);
    return [...new Set(ways().map((w) => w.cell))];
  }
  /** Whoever this card can be used on. */
  const victims = () => now.diggers.filter((d) => (kind() === 'fix' ? d.stuck : d.id !== first.me.id && !d.stuck));

  function act(action: string, value: unknown) {
    if (!myTurn()) return;
    sentAt = now.last?.n ?? 0;
    const at = sentAt;
    // In case the connection drops before the server answers.
    setTimeout(() => {
      if (sentAt !== at || (now.last?.n ?? 0) !== at) return;
      sentAt = -1;
      draw();
    }, 2500);
    ctx.act(action, value);
    draw();
  }
  const play = () => act('play', { card: chosen, cell: target.cell, tile: target.tile, target: target.who });
  function choose(id: number) {
    chosen = id;
    target = {};
    const spots = places();
    if (kind() !== 'rock' && kind() !== 'map' && spots.length === 1) pickCell(spots[0]);
    else draw();
  }
  function pickCell(cell: number) {
    const here = ways().filter((w) => w.cell === cell);
    target = { cell, tile: here[0]?.tile };
    draw();
  }
  function turnIt() {
    const other = ways().find((w) => w.cell === target.cell && w.tile !== target.tile);
    if (other) target = { cell: other.cell, tile: other.tile };
    draw();
  }

  sheet.addEventListener('click', (e) => {
    if (chosen === undefined || !myTurn()) return;
    const box = sheet.getBoundingClientRect();
    const cell = Math.floor(((e.clientX - box.left) / box.width) * COLS) + COLS * Math.floor(((e.clientY - box.top) / box.height) * ROWS);
    if (cell === target.cell) turnIt();
    else if (places().includes(cell)) pickCell(cell);
  });

  function hint() {
    const k = kind();
    const active = now.diggers.find((d) => d.active);
    if (now.over) return 'You found the gold!';
    if (!myTurn()) return active && active.id !== first.me.id ? `It is the turn of ${nameOf(state, active.id)}` : !mine().cards ? 'You have no more cards' : 'Look at the TV';
    if (!k) return mine().stuck ? 'Your drill is broken. You cannot dig.' : 'Your turn. Choose a card.';
    if (isTrick(k)) {
      if (k === 'break' || k === 'fix') return victims().length ? HOW[k] : k === 'fix' ? 'No drill is broken' : 'All other drills are broken';
      return places().length ? HOW[k] : 'There is nothing to fall in';
    }
    if (mine().stuck) return 'Your drill is broken. You cannot dig.';
    return !places().length ? 'This fits nowhere' : target.cell === undefined ? 'Tap where to dig' : 'Play it, or tap another place';
  }

  function draw() {
    const mayPlay = myTurn();
    const k = kind();
    art.innerHTML = mineArt(now.mine, {
      stones: now.stones, found: now.found, can: mayPlay && chosen !== undefined ? places() : [], fresh: now.last?.what === 'discard' ? undefined : now.last?.cell,
      ghost: mayPlay && target.cell !== undefined ? { cell: target.cell, tile: target.tile } : undefined,
    });
    const onPeople = mayPlay && (k === 'break' || k === 'fix');
    people.style.display = onPeople ? '' : 'none';
    if (onPeople) {
      people.dataset.many = String(victims().length > 6);
      replace(people, ...victims().map((d) => h('button', { 'aria-pressed': String(target.who === d.id), onclick: () => {
        target = { who: d.id };
        draw();
      } }, avatar(state.players.find((p) => p.id === d.id)!), h('span', {}, d.id === first.me.id ? 'Yourself' : nameOf(state, d.id)))));
    }
    text.textContent = hint();
    [...hand.children].forEach((b, i) => {
      b.setAttribute('aria-pressed', String(now.me.hand[i].id === chosen));
      (b as HTMLButtonElement).disabled = !mayPlay;
    });
    toss.disabled = !mayPlay || chosen === undefined;
    spin.disabled = !mayPlay || ways().filter((w) => w.cell === target.cell).length < 2;
    send.disabled = !mayPlay || (target.cell === undefined && !target.who);
    map.resize();
  }

  return (next) => {
    state = next;
    now = next.view.data as TunnelPhone;
    clock.set(mine().active ? next.view.timer : undefined);
    if (!now.me.hand.some((c) => c.id === chosen)) {
      chosen = undefined;
      target = {};
    }
    if (target.cell !== undefined && !places().includes(target.cell)) target = {};
    replace(hand, ...now.me.hand.map((c) => h('button', { onclick: () => choose(c.id), 'aria-label': isTrick(c.kind) ? TRICK_NAMES[c.kind] : 'Tunnel' }, h('i', { html: kindArt(c.kind) }), isTrick(c.kind) && h('small', {}, TRICK_NAMES[c.kind]))));
    const key = JSON.stringify(now.me.known);
    if (key !== whole) {
      whole = key;
      replace(secret, secretCard(secretOf(now.me.paid, now.me.known), { seal: SEAL }));
    }
    draw();
  };
};

const verdict: Screen = (root, first) => {
  const place = h('div.tunnel-verdict');
  root.append(place);
  return (state) => {
    const now = state.view.data as VerdictPhone;
    replace(place, h('h2', {}, now.won ? 'The gold was found' : 'Nobody found the gold'), now.paid && h('p.lead', {}, comment(now, now.paid, first.me.id)), h('p.lead', {}, 'Look at the TV!'));
  };
};

function comment(now: VerdictPhone, paid: string[], me: string) {
  const mine = paid.includes(me);
  const right = paid.length ? paid.includes(now.vote ?? '') && now.vote !== me : now.vote === 'nobody';
  if (mine) return now.won ? 'The competition wants its money back.' : 'The competition thanks you.';
  return right ? 'You were right.' : now.vote ? 'You were wrong.' : 'You did not vote in time.';
}

export const tunnelScreens: Record<string, Screen> = {
  'tunnel:intro': introScreen,
  'tunnel:role': roleScreen({
    title: 'Who pays you?', seal: SEAL,
    note: (s) => (s.view.scene.endsWith(`-${ROUNDS}`) ? 'The last round. Nobody may see this.' : 'New round, new card. Nobody may see it.'),
    secret: (s) => {
      const { paid } = s.view.data as RolePhone;
      return paid ? { title: 'The competition', text: 'Nobody may find the gold. And nobody may notice you.', art: BRIBE_ART }
        : { title: 'Honest digger', text: 'Find the gold together. But do not trust everybody.', art: GOLD_ART };
    },
  }),
  'tunnel:dig': dig,
  'tunnel:accuse': accuseScreen({ title: 'Who was paid by the competition?', waiting: 'Look at the TV.', nobody: 'Nobody. All are honest' }),
  'tunnel:verdict': verdict,
  'tunnel:scores': scoresScreen('No nuggets this round'),
  'tunnel:final': finalScreen('No nuggets at all'),
};
