import { dateOf } from '../../games/desk/guests.ts';
import { MOST_COMPLAINTS, NIGHTS, TIP_MS, type DeskView } from '../../games/desk/view.ts';
import { guestArt } from '../lib/desk.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene, recordScene } from './common.ts';
import type { Scene } from './scenes.ts';
import './desk.css';

const LOBBY = `<svg viewBox="0 0 1000 1080" aria-hidden="true"><path d="M0 0h1000v1080H0z" fill="#6d2f42"/><path d="M60 0v700M180 0v700M300 0v700M420 0v700M540 0v700M660 0v700M780 0v700M900 0v700" stroke="#7d3a4e" stroke-width="44"/>
  <path d="M330 250h340v450H330z" fill="#2b1c33" stroke="#c98a4b" stroke-width="26"/><path d="M500 250v450" stroke="#c98a4b" stroke-width="10"/><circle cx="440" cy="330" r="34" fill="#f4ecd4"/><path d="M344 700l60-110 40 60 60-90 70 100 40-50 44 90z" fill="#3e2a4a"/>
  <path d="M0 690h1000v390H0z" fill="#46222f"/><path d="M90 170h130v170H90z" fill="#c98a4b"/><path d="M106 186h98v138h-98z" fill="#3a4a66"/><path d="M155 210q34 0 30 44t-30 44-30-44 30-44z" fill="#9fb1c4"/><path d="M800 180h120v90H800z" fill="#c98a4b"/><path d="M822 200v40M846 200v40M870 200v40M894 200v40" stroke="#ffc63a" stroke-width="7"/></svg>`;
const DESK = `<svg viewBox="0 0 1000 330" aria-hidden="true"><path d="M20 40h960v290H20z" fill="#8a5a34"/><path d="M0 0h1000v52H0z" fill="#b3743a"/><path d="M80 100h240v230H80zM380 100h240v230H380zM680 100h240v230H680z" fill="#754a2a"/>
  <path d="M760-6h120q-6-50-60-50t-60 50z" fill="#ffc63a" stroke="#1d1a2f" stroke-width="6"/><circle cx="820" cy="-62" r="9" fill="#1d1a2f"/></svg>`;

const night: Scene = (root, first) => {
  const d = first.view.data as DeskView;
  const guest = h('div.desk-guest');
  const bubble = h('div.desk-chat');
  const verdict = h('div.desk-verdict.display');
  const reason = h('div.desk-reason');
  const status = h('div.desk-status');
  const tip = h('div.desk-tip', {}, h('span', {}, 'Tip'), h('div', {}, h('i')));
  const rules = h('ol.desk-rules', { class: `desk-rules ${d.rules.length > 5 ? 'desk-many' : ''}` },
    ...d.rules.map((text, i) => h('li', { class: i === d.rules.length - 1 || !d.night ? 'desk-fresh' : '' }, text)));
  root.append(
    h('div.desk-lobby', { html: LOBBY }), guest, h('div.desk-front', { html: DESK }), bubble, verdict, reason,
    h('div.desk-panel', {}, h('div.round-tag', {}, `Night ${d.night + 1} of ${NIGHTS.length}`), h('div.desk-date', {}, 'Today is ', h('b', {}, dateOf(d.today))), h('h2', {}, 'House rules'), rules),
    tip, status);
  let shown = '';
  return (state) => {
    const now = state.view.data as DeskView;
    replace(status, h('div', {}, 'Guest ', h('b', {}, now.stage === 'rules' ? '0' : String(now.number)), ` of ${now.count}`), h('div', {}, 'Coins ', h('b', {}, String(now.score))),
      h('div', {}, 'Complaints ', h('b', { class: now.complaints > MOST_COMPLAINTS - 2 ? 'desk-hot' : '' }, `${now.complaints} of ${MOST_COMPLAINTS}`)));
    const key = `${now.stage} ${now.number}`;
    if (key === shown) return;
    shown = key;
    const result = now.stage === 'result';
    if (!result) guest.innerHTML = now.guest ? guestArt(now.guest.look) : '';
    guest.className = `desk-guest ${result ? (now.let ? 'desk-in' : 'desk-out') : 'desk-come'}`;
    bubble.textContent = now.stage === 'guest' ? now.guest!.chat : now.stage === 'rules' ? 'Read the rules, and then open the door.' : now.stage === 'end' ? 'The night is over.' : '';
    bubble.hidden = result;
    verdict.textContent = result ? (now.right ? `+${now.points}` : 'Wrong!') : '';
    verdict.classList.toggle('desk-bad', result && !now.right);
    reason.textContent = result ? now.reason ?? (now.right ? '' : 'Everything was in order.') : '';
    reason.hidden = !reason.textContent;
    tip.style.visibility = now.stage === 'guest' ? '' : 'hidden';
    const bar = tip.querySelector('i')!;
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = now.stage === 'guest' ? `desk-tip ${TIP_MS}ms ${-now.late * TIP_MS}ms linear both` : '';
  };
};

export const deskScenes: Record<string, Scene> = {
  'desk:intro': introScene('The Front Desk', [
    ['Look', 'The guest stands on the TV. The papers are on your phone.'],
    ['Check', 'The house rules decide. Every night there is a new one.'],
    ['Stamp', 'Let them in, or send them away. Five mistakes, and you are out.'],
  ]),
  'desk:night': night,
  'desk:final': recordScene('End of the shift'),
};
