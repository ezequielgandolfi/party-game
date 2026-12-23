import { SKILLS_TO_CHOOSE, type HirePhone } from '../../games/hire/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { finalScreen, introScreen, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './hire.css';

const data = (s: PhoneState) => s.view.data as HirePhone;
const nameOf = (s: PhoneState, id: string) => s.players.find((p) => p.id === id)!.name;
const lead = (text: string) => h('p.lead', {}, text);
const job = (d: HirePhone) => h('p.hire-job', {}, h('small', {}, 'The job'), d.job);

const choose: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  root.append(job(d));
  if (d.role !== 'applicant') {
    root.append(lead(d.role === 'boss' ? 'You are the boss. Prepare a very difficult question.' : 'You are the crowd. Later, you choose your favourite.'));
    return (state) => clock.set(state.view.timer);
  }
  let chosen: string[] = [];
  const send = h('button.big.hire-send', { onclick: () => ctx.act('skills', chosen) }) as HTMLButtonElement;
  const options = d.options.map((text) => ({ text, el: h('button.choice', { onclick: () => {
    chosen = chosen.includes(text) ? chosen.filter((c) => c !== text) : [...chosen, text].slice(-SKILLS_TO_CHOOSE);
    draw();
  } }, text) }));
  function draw() {
    const left = SKILLS_TO_CHOOSE - chosen.length;
    for (const { text, el } of options) el.classList.toggle('picked', chosen.includes(text));
    send.disabled = left > 0;
    send.textContent = left ? `Pick ${left} more` : 'Apply';
  }
  draw();
  root.append(h('div.choices', {}, ...options.map((o) => o.el)), send);
  fitScreen(root, '.choices, .choice');
  return (state) => {
    clock.set(state.view.timer);
    if (data(state).skills && root.contains(send)) root.replaceChildren(root.firstChild!, lead('Application sent. Now think about why this makes sense.'), ...data(state).skills!.map((s) => h('div.answer.hire-skill', {}, s)));
  };
};

const talk: Screen = (root, first, ctx) => {
  const d = data(first);
  const mine = d.talking === first.me.id;
  const clock = timeBar(root);
  document.body.classList.add('full');
  const flaw = h('div.hire-flaw');
  const finish = h('button.big.hire-send', { onclick: () => ctx.act('finish') }, mine ? 'I rest my case' : 'Thank you, next!');
  const body = h('div.hire-talk', {}, job(d));
  if (mine) body.append(h('h2', {}, 'Talk! Convince the boss'), ...d.skills!.map((s) => h('div.answer.hire-skill', {}, s)), flaw);
  else body.append(lead(d.role === 'boss' ? `Listen to ${nameOf(first, d.talking!)}. Ask anything you like.` : `${nameOf(first, d.talking!)} is talking. Look very doubtful.`));
  root.append(body);
  fitScreen(root, '.hire-talk');
  return (state) => {
    clock.set(state.view.timer);
    const { flaw: problem } = data(state);
    if (!problem || root.dataset.flaw) return;
    root.dataset.flaw = 'yes';
    if (mine) flaw.append(h('small', {}, 'Explain this'), problem);
    if (mine || d.role === 'boss') root.append(finish);
  };
};

const decide: Screen = (root, first, ctx) => {
  const d = data(first);
  const clock = timeBar(root);
  document.body.classList.add('full');
  if (d.role === 'applicant') {
    root.append(lead(`${nameOf(first, d.boss)} is deciding. Smile.`));
    return (state) => clock.set(state.view.timer);
  }
  const buttons = d.applicants.map((a) => ({ id: a.id, el: h('button.choice', { onclick: () => ctx.act('hire', a.id) }, nameOf(first, a.id), h('small', {}, a.skills.join('. '))) as HTMLButtonElement }));
  root.append(h('h2', {}, d.role === 'boss' ? `Who becomes the ${d.job[0].toLowerCase()}${d.job.slice(1)}?` : 'Who is your favourite?'), h('div.choices', {}, ...buttons.map((b) => b.el)));
  fitScreen(root, '.choices, .choice');
  return (state) => {
    clock.set(state.view.timer);
    const { voted } = data(state);
    if (!voted) return;
    for (const b of buttons) {
      b.el.disabled = true;
      b.el.classList.toggle('picked', b.id === voted);
    }
  };
};

const hired: Screen = (root, first) => {
  const { points } = data(first);
  if (points === undefined) root.append(lead('A fine decision. Probably.'));
  else root.append(h('div.score', {}, h('p', {}, points >= 1000 ? 'You got the job!' : points ? 'The crowd liked you' : 'We will keep your letter. In the bin.'), h('div.display', {}, `+${points}`)));
};

export const hireScreens: Record<string, Screen> = {
  'hire:intro': introScreen,
  'hire:choose': choose,
  'hire:talk': talk,
  'hire:decide': decide,
  'hire:hired': hired,
  'hire:scores': scoresScreen('Still unemployed.'),
  'hire:final': finalScreen('Unemployed, but free.'),
};
