import type { HireTv } from '../../games/hire/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScene, introScene, scoresScene } from './common.ts';
import { byId, confetti, timerBadge, type Scene } from './scenes.ts';
import './hire.css';

const data = (s: TvState) => s.view.data as HireTv;
const size = (text: string) => (text.length > 31 ? 'tiny' : text.length > 21 ? 'small' : '');

function headline(state: TvState, d: HireTv) {
  const boss = byId(state, d.boss).name;
  switch (d.stage) {
    case 'choose': return 'Applicants, choose two things for your application';
    case 'talk': return `${byId(state, d.talking!).name}, why should ${boss} hire you?`;
    case 'decide': return `${boss} is thinking`;
    case 'hired': return `${byId(state, d.applicants.find((a) => a.hired)!.id).name} gets the job!`;
  }
}

const round: Scene = (root, first) => {
  const d0 = data(first);
  const boss = byId(first, d0.boss);
  const title = h('div.hire-title');
  const cards = d0.applicants.map((a, i) => {
    const p = byId(first, a.id);
    const face = avatar(p);
    const skills = h('ul');
    const flaw = h('div.hire-flaw');
    const stamp = h('div.hire-stamp.display');
    return { id: a.id, face, skills, flaw, stamp, el: h('div.hire-card', { style: `--i:${i}` }, h('div.hire-head', {}, face, h('div', {}, h('b', {}, p.name), h('span', {}, p.nick))), skills, flaw, stamp) };
  });
  root.append(h('div.round-tag', {}, `Job ${d0.number} of ${d0.of}`), h('div.hire-job.display', { 'data-size': size(d0.job) }, d0.job), title,
    h('div.hire-boss', {}, avatar(boss), h('div', {}, h('span', {}, 'The boss'), h('b', {}, boss.name))),
    h('div.hire-cards', { style: `--n:${cards.length}` }, ...cards.map((c) => c.el)));
  const clock = timerBadge(root);
  let shown = '';
  return (state) => {
    const d = data(state);
    clock.set(state.view.timer);
    root.classList.toggle('timed', !!state.view.timer);
    title.textContent = headline(state, d);
    d.applicants.forEach((a, i) => {
      const { el, face, skills, flaw, stamp } = cards[i];
      el.classList.toggle('talking', d.talking === a.id);
      el.classList.toggle('waiting', d.stage === 'talk' && d.talking !== a.id);
      el.classList.toggle('hired', !!a.hired);
      el.classList.toggle('rejected', d.stage === 'hired' && !a.hired);
      setMood(face, d.stage === 'hired' ? (a.hired ? 'happy' : 'sad') : d.talking === a.id ? (a.flaw ? 'panic' : 'happy') : 'idle');
      const ready = d.stage === 'choose' && d.done.includes(a.id);
      const key = JSON.stringify([a.skills, ready]);
      if (skills.dataset.shown !== key) {
        skills.dataset.shown = key;
        replace(skills, ...(a.skills.length ? a.skills.map((s) => h('li', {}, s)) : [h('li.hire-secret', {}, ready ? 'Application sent' : d.stage === 'choose' ? 'Still writing...' : 'Up soon')]));
      }
      if (flaw.dataset.shown !== a.flaw && a.flaw) {
        flaw.dataset.shown = a.flaw;
        replace(flaw, h('small', {}, 'Small problem'), a.flaw);
      }
      stamp.textContent = a.hired ? 'Hired!' : a.favourite ? 'Crowd favourite' : '';
      stamp.classList.toggle('crowd', !a.hired && !!a.favourite);
    });
    if (d.stage === 'hired' && shown !== 'hired') confetti(root, 50);
    shown = d.stage;
  };
};

export const hireScenes: Record<string, Scene> = {
  'hire:intro': introScene('Terrible Hire', [
    ['Apply', 'You want the job. Choose two of your strange talents.'],
    ['Talk', 'Convince the boss, out loud. A small problem will come up.'],
    ['Hire', 'The boss picks the least terrible one. Then somebody else is the boss.'],
  ]),
  'hire:round': round,
  'hire:scores': scoresScene('The job market'),
  'hire:final': finalScene,
};
