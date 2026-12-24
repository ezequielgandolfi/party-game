import { dateOf, type Guest } from '../../games/desk/guests.ts';
import type { DeskView } from '../../games/desk/view.ts';
import { guestArt, stampArt } from '../lib/desk.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, recordScreen } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './desk.css';

const field = (name: string, value: string) => h('p', {}, h('small', {}, name), h('b', {}, value));
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

function papersOf({ passport, booking, luggage, permit }: Guest) {
  return [
    h('div.desk-paper.desk-passport', {}, h('div.desk-photo', { html: guestArt(passport.photo, true) }), h('div', {}, h('h3', {}, 'Passport'), field('Name', passport.name),
      h('div.desk-pair', {}, field('Kind', capital(passport.kind)), field('Age', String(passport.age))), field('From', capital(passport.place)), field('Until', dateOf(passport.until)))),
    h('div.desk-paper.desk-booking', {}, h('div', {}, h('h3', {}, 'Booking'), field('Name', booking.name), h('div.desk-pair', {}, field('Nights', String(booking.nights)), field('Room', String(booking.room)))),
      h('i', { html: stampArt(booking.stamp), role: 'img', 'aria-label': `Stamp: ${booking.stamp}` })),
    luggage && h('div.desk-paper.desk-luggage', {}, h('h3', {}, `Luggage, ${luggage.weight} kilos`), field('Name', luggage.name), field('Inside', capital(luggage.items.join(', ')))),
    permit && h('div.desk-paper.desk-permit', {}, h('h3', {}, capital(permit.title)), field('Name', permit.name)),
  ];
}

const night: Screen = (root, _first, ctx) => {
  document.body.classList.add('full');
  const papers = h('div.desk-papers');
  const text = h('div.desk-text');
  const open = h('button.big', { onclick: () => ctx.act('open') }, 'Open the door');
  const stamps = h('div.desk-stamps', {}, h('button.desk-no', { onclick: () => ctx.act('stamp', false) }, 'Send away'), h('button.desk-yes', { onclick: () => ctx.act('stamp', true) }, 'Let in'));
  root.append(papers, text, open, stamps);
  const fit = fitScreen(root, '.desk-papers, .desk-paper');
  let shown = '';
  return (state) => {
    const d = state.view.data as DeskView;
    const key = `${d.stage} ${d.number}`;
    if (key === shown) return;
    shown = key;
    const waiting = d.stage === 'guest';
    papers.hidden = stamps.hidden = !waiting;
    text.hidden = waiting;
    open.hidden = d.stage !== 'rules';
    if (waiting) {
      replace(papers, ...papersOf(d.guest!));
      papers.dataset.count = String(papers.children.length);
      fit();
    } else if (d.stage === 'rules') replace(text, h('b.display', {}, `Night ${d.night + 1}`), 'The rules are on the TV. ', d.night ? 'One of them is new.' : 'The guests stand there too.');
    else if (d.stage === 'result') replace(text, h('b.display', {}, d.right ? `+${d.points}` : 'Wrong!'), d.reason ?? 'Everything was in order.');
    else replace(text, h('b.display', {}, 'Good morning'), `You have ${d.score} coins.`);
  };
};

export const deskScreens: Record<string, Screen> = {
  'desk:intro': introScreen,
  'desk:night': night,
  'desk:final': recordScreen('The bell is quiet'),
};
