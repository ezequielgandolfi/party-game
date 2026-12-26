import type { PodiumTv } from '../../games/common/view.ts';
import { FAMILIES, GOAL, STRIKES, type SetupView, type Side, type SurveyView, type Wish } from '../../games/survey/view.ts';
import type { TvState } from '../../shared/protocol.ts';
import { avatar, setMood } from '../lib/avatar.ts';
import { h, replace } from '../lib/dom.ts';
import { introScene, podiumScene } from './common.ts';
import { byId, timerBadge, type Scene } from './scenes.ts';
import './survey.css';

const setup: Scene = (root) => {
  const clock = timerBadge(root);
  const column = (wish: Wish, title: string, text: string) => {
    const faces = h('div.survey-faces');
    return { wish, faces, el: h('div', { class: `survey-side survey-f${wish}` }, h('div.display', {}, title), h('p', {}, text), faces) };
  };
  const columns = [column(0, FAMILIES[0], 'A family'), column('host', 'Host', 'Decides which answers count'), column(1, FAMILIES[1], 'The other family')];
  root.append(h('h2.scene-title.display', {}, 'Choose your family'), h('div.survey-sides', {}, ...columns.map((c) => c.el)),
    h('p.survey-choose', {}, 'Both families get the same size, or almost. Without a host, the game compares the answers.'));
  let shown = '';
  return (state) => {
    clock.set(state.view.timer);
    const { wishes } = state.view.data as SetupView;
    const key = JSON.stringify(wishes);
    if (key === shown) return;
    shown = key;
    for (const c of columns) {
      replace(c.faces, ...wishes.filter((w) => w.wish === c.wish).map(({ id }) => h('div', {}, avatar(byId(state, id)), h('div.nick', {}, byId(state, id).nick))));
    }
  };
};

const play: Scene = (root, first) => {
  const d = first.view.data as SurveyView;
  let clock: ReturnType<typeof timerBadge> | undefined;
  const question = h('span');
  const bank = h('b.display');
  const rows = d.rows.map((_, i) => {
    const parts = { fill: h('i'), text: h('div.survey-text'), by: h('div.survey-by'), count: h('b.survey-count.display') };
    return { ...parts, shown: '', el: h('div.survey-row', {}, h('b.survey-rank.display', {}, String(i + 1)), h('div.survey-bar', {}, parts.fill, parts.text), parts.by, parts.count) };
  });
  const families = d.families.map((f, side) => {
    const score = h('div.survey-score.display');
    const members = f.members.map((id) => {
      const face = avatar(byId(first, id));
      return { id, face, el: h('div.survey-member', {}, face, h('div.nick', {}, byId(first, id).nick)) };
    });
    const el = h('div', { class: `survey-family survey-f${side}` }, h('div.survey-name.display', {}, FAMILIES[side]), score, h('div.survey-members', {}, ...members.map((m) => m.el)));
    return { el, score, members };
  });
  const buttons = d.duel.map((id, side) => h('div', { class: `survey-stand survey-f${side}` }, avatar(byId(first, id)), h('div.nick', {}, byId(first, id).nick), h('i.survey-button')));
  const versus = h('div.survey-duel', {}, buttons[0], h('div.survey-wait.display'), buttons[1]);
  const cross = h('div.survey-cross.display');
  const strikes = Array.from({ length: STRIKES }, () => h('i.display', {}, 'X'));
  const status = h('div.survey-status');
  const host = d.host && byId(first, d.host);
  const judge = host && h('span');
  root.append(
    h('div.survey-note', {}, h('b', {}, d.sudden ? 'Sudden death' : `Question ${d.round}`), d.times > 1 && h('em', {}, `Points x${d.times}`), judge),
    h('div.survey-question', {}, question),
    h('div.survey-sheet', { style: `--rows:${Math.max(4, d.rows.length)}` }, h('div.survey-clip'), ...rows.map((r) => r.el), versus, cross),
    h('div.survey-strip', {}, h('div.survey-strikes', {}, ...strikes), status, h('div.survey-bank', {}, h('span', {}, 'At stake'), bank)),
    ...families.map((f) => f.el));
  let crossed = '';
  return (state: TvState) => {
    const now = state.view.data as SurveyView;
    if (state.view.timer) (clock ??= timerBadge(root)).set(state.view.timer);
    else if (clock) {
      root.querySelector('.timer')?.remove();
      clock = undefined;
    }
    const nick = (id?: string) => (id ? byId(state, id).nick : '');
    question.textContent = now.question ?? (now.sudden ? 'Only the top answer counts.' : `First to ${GOAL} points wins.`);
    question.classList.toggle('survey-soon', !now.question);
    versus.hidden = now.stage !== 'ready' && now.stage !== 'button';
    versus.querySelector('.survey-wait')!.textContent = now.stage === 'button' ? 'Press!' : 'Get ready';
    versus.classList.toggle('survey-live', now.stage === 'button');
    rows.forEach((row, i) => {
      const r = now.rows[i];
      const key = JSON.stringify(r);
      if (key === row.shown) return;
      row.shown = key;
      row.el.classList.toggle('survey-open', !!r.text);
      row.el.classList.toggle('survey-missed', !!r.text && !r.by);
      row.text.textContent = r.text ?? '';
      row.count.textContent = r.count ? String(r.count) : '';
      row.fill.style.transform = `scaleX(${Math.min(1, (r.count ?? 0) / 75)})`;
      replace(row.by, r.by && avatar(byId(state, r.by), 'happy'));
    });

    const { said } = now;
    const wrong = now.stage === 'shown' && said?.right === false;
    const key = wrong ? `${said!.id}${said!.text}${now.strikes}` : '';
    if (key !== crossed) {
      crossed = key;
      cross.textContent = wrong ? 'X'.repeat(now.reason === 'play' ? now.strikes : 1) : '';
      cross.classList.toggle('survey-bam', wrong);
    }
    if (host && judge) {
      judge.textContent = now.deciding ? `${host.nick} decides...` : `Host: ${host.nick}`;
      judge.classList.toggle('survey-decides', now.deciding);
    }
    strikes.forEach((el, i) => el.classList.toggle('survey-lit', i < now.strikes));
    bank.textContent = String(now.bank);

    const thief: Side | undefined = now.control === undefined ? undefined : now.control ? 0 : 1;
    const what = now.stage === 'ready' ? 'Two players at the red buttons'
      : now.stage === 'button' ? 'The first to press may answer'
        : now.stage === 'choose' ? `${nick(now.speaker)}: play or pass?`
          : now.stage === 'result' ? (now.won === undefined ? 'Nobody gets the points' : `${now.bank} points for ${FAMILIES[now.won]}`)
            : now.stage === 'answer' ? (now.reason === 'steal' ? `${FAMILIES[thief!]} can steal the points. ${nick(now.speaker)} answers` : `${nick(now.speaker)} answers`)
              : undefined;
    replace(status, ...(what ? [what] : said ? [avatar(byId(state, said.id), said.right ? 'happy' : wrong ? 'sad' : 'idle'), h('q', {}, said.late ? 'Too late' : said.text ?? 'Said it out loud')] : []));

    families.forEach((f, side) => {
      const { score } = now.families[side];
      f.score.textContent = String(score);
      const plays = now.stage === 'result' ? now.won === side : now.reason === 'steal' ? thief === side : now.control === side;
      f.el.classList.toggle('survey-plays', plays);
      for (const m of f.members) {
        m.el.classList.toggle('survey-speaks', m.id === now.speaker);
        m.el.classList.toggle('away', !byId(state, m.id).connected);
        setMood(m.face, now.stage === 'result' && now.won !== undefined ? (now.won === side ? 'happy' : 'sad') : 'idle');
      }
    });
  };
};

const final: Scene = (root, first, ...rest) => {
  const update = podiumScene(root, first, ...rest);
  const { places } = first.view.data as PodiumTv;
  root.classList.toggle('survey-crowd', places.length > 6);
  const draw = places.every((p) => p.place === 1);
  root.querySelector('.scene-title')!.textContent = draw ? 'It is a draw!' : `${places[0].note} win!`;
  return update;
};

export const surveyScenes: Record<string, Scene> = {
  'survey:intro': introScene('Ask Anybody', [
    ['Press', 'Two families. The first to press the red button may answer.'],
    ['Play', 'Find what most people said. Three wrong answers, and it is over.'],
    ['Steal', 'Then the others have one try to take all the points.'],
  ]),
  'survey:setup': setup,
  'survey:play': play,
  'survey:final': final,
};
