import { FAMILIES, MAX_ANSWER, NOWHERE, type GuessPhone, type HostPhone, type SetupPhone, type Wish } from '../../games/survey/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { introScreen, podiumScreen, timeBar, toLobby } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';
import './survey.css';

const setup: Screen = (root, _first, ctx) => {
  const clock = timeBar(root);
  const choice = (wish: Wish, title: string, text: string) =>
    ({ wish, el: h('button.choice', { onclick: () => ctx.act('join', wish) }, title, h('small', {}, text)) as HTMLButtonElement });
  const buttons = [choice(0, FAMILIES[0], 'A family'), choice(1, FAMILIES[1], 'The other family'), choice('host', 'Be the host', 'You decide which answers count')];
  root.append(h('h2', {}, 'What do you want to be?'), h('div.choices', {}, ...buttons.map((b) => b.el)));
  return (state) => {
    clock.set(state.view.timer);
    const { wish } = state.view.data as SetupPhone;
    for (const b of buttons) b.el.classList.toggle('picked', b.wish === wish);
  };
};

const nameIn = (state: PhoneState, id?: string) => state.players.find((p) => p.id === id)?.name ?? 'Somebody';

function guess(root: HTMLElement, first: GuessPhone, ctx: PhoneContext) {
  const family = h('p.survey-mine', {}, FAMILIES[first.family], ' ', h('b'));
  const question = h('p.survey-ask');
  const title = h('h2.survey-title');
  const hint = h('p.survey-hint');
  // Fingers are faster than clicks, which come when the finger leaves the screen.
  const press = h('button.survey-press', { onpointerdown: () => ctx.act('press'), onclick: () => ctx.act('press'), 'aria-label': 'Press' }) as HTMLButtonElement;
  const input = h('input', { type: 'text', maxlength: MAX_ANSWER, placeholder: 'Your answer', 'aria-label': 'Your answer', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', enterkeyhint: 'send' }) as HTMLInputElement;
  const form = h('form.survey-form', { onsubmit: (e: Event) => {
    e.preventDefault();
    if (input.value.trim()) ctx.act('answer', input.value);
  } }, input, h('button', { type: 'submit' }, 'Send'));
  const choice = h('div.survey-choice', {}, h('button', { onclick: () => ctx.act('choose', true) }, 'Play', h('small', {}, 'Your family answers')),
    h('button', { onclick: () => ctx.act('choose', false) }, 'Pass', h('small', {}, 'The others have to')));
  root.append(h('div.survey-body', {}, family, question, title, press, hint, form, choice));
  root.classList.add(`survey-f${first.family}`);
  const fit = fitScreen(root, '.survey-body');
  let turn = 0;
  return (d: GuessPhone, state: PhoneState) => {
    family.lastChild!.textContent = String(d.score);
    question.textContent = d.question ?? '';
    question.hidden = !d.question;
    const atButton = d.duel && (d.stage === 'ready' || d.stage === 'button');
    press.hidden = !atButton;
    press.disabled = d.stage !== 'button';
    const answers = d.asked && d.stage === 'answer';
    form.hidden = !answers;
    if (answers && d.turn !== turn) {
      turn = d.turn;
      input.value = '';
      input.focus();
    }
    choice.hidden = !d.asked || d.stage !== 'choose';
    hint.hidden = !d.hint;
    hint.textContent = `A hint: ${d.hint}`;
    const speaker = nameIn(state, d.speaker);
    title.textContent = d.stage === 'ready' ? (d.duel ? 'Wait for the question...' : 'Two others are at the buttons')
      : d.stage === 'button' ? (d.duel ? 'Press before the others do!' : 'Who will be faster?')
        : d.stage === 'result' ? (d.won === undefined ? 'No points for anybody' : d.won === d.family ? 'Your family gets the points!' : 'The others get the points')
          : d.stage === 'choose' ? (d.asked ? 'Does your family play or pass?' : `${speaker} chooses: play or pass`)
            : d.stage !== 'answer' ? 'Look at the TV'
              : answers ? (d.reason === 'steal' ? 'One try to steal it all. Ask your family!' : d.hasHost ? 'Say it out loud, or type it' : 'What did most people say?')
                : d.reason === 'steal' && d.speakerFamily === d.family ? `Help ${speaker} to steal the points` : `${speaker} answers`;
    fit();
  };
}

function host(root: HTMLElement, _first: HostPhone, ctx: PhoneContext) {
  const question = h('p.survey-ask');
  const title = h('h2.survey-title');
  const answer = h('div.survey-answer');
  const options = h('div.survey-options');
  const confirm = h('button.survey-reveal', { onclick: () => ctx.act('match', { turn, id: chosen }) }, 'Show it on the TV') as HTMLButtonElement;
  const stopClock = (stop: boolean) => ctx.act('clock', { turn, stop });
  let running = false;
  const clock = h('button.survey-clock', { onclick: () => stopClock(running) }) as HTMLButtonElement;
  root.append(h('div.survey-body', {}, question, title, answer, options, h('div.survey-deciding', {}, clock, confirm)));
  const fit = fitScreen(root, '.survey-body, .survey-options button');
  let turn = 0;
  let chosen: number | undefined;
  let about = '';
  let shown = '';
  const draw = (d: HostPhone, state: PhoneState) => {
    question.textContent = d.question ?? '';
    question.hidden = !d.question;
    title.textContent = d.current !== undefined ? 'Which one is this?' : d.open ? `${nameIn(state, d.speaker)} answers. Tap what you hear.`
      : d.stage === 'ready' ? 'You see the list, they do not' : d.stage === 'button' ? 'They race to the buttons' : 'Look at the TV';
    answer.hidden = d.current === undefined;
    answer.textContent = d.current ?? '';
    const option = (id: number, text: string, extra = '') => h('button', {
      class: `${extra} ${id === chosen ? 'survey-likely' : ''}`, disabled: !d.open,
      onclick: () => {
        chosen = id;
        if (running) stopClock(true);
        draw(d, state);
      },
    }, text);
    options.hidden = !d.question || !d.options.length;
    replace(options, ...d.options.map((o) => option(o.id, o.text)), option(NOWHERE, 'Not on the list', 'survey-none'));
    running = d.clock === 'running';
    clock.hidden = !d.clock;
    clock.textContent = running ? 'Stop the timer' : 'Start the timer';
    confirm.hidden = !d.question || !d.options.length;
    confirm.disabled = !d.open || chosen === undefined;
    fit();
  };
  return (d: HostPhone, state: PhoneState) => {
    const key = JSON.stringify(d);
    if (key === shown) return;
    shown = key;
    turn = d.turn;
    const now = `${d.turn}${d.current}${d.open}`;
    if (now !== about) {
      about = now;
      chosen = d.current === undefined ? undefined : d.suggestion;
    }
    draw(d, state);
  };
}

const play: Screen = (root, first, ctx) => {
  document.body.classList.add('full');
  const clock = timeBar(root);
  const bar = root.querySelector('.time-bar') as HTMLElement;
  const d = first.view.data as GuessPhone | HostPhone;
  const update = (d.role === 'host' ? host(root, d, ctx) : guess(root, d, ctx)) as (d: GuessPhone | HostPhone, state: PhoneState) => void;
  return (state) => {
    clock.set(state.view.timer);
    bar.style.visibility = state.view.timer ? '' : 'hidden';
    update(state.view.data as GuessPhone | HostPhone, state);
  };
};

const thanks: Screen = (root, first, ctx) => {
  root.append(h('div.score', {}, h('p', {}, 'You were'), h('div.display', {}, 'The host'), h('p', {}, 'No points, but all the power')));
  if (first.me.vip) root.append(toLobby(ctx));
};

export const surveyScreens: Record<string, Screen> = {
  'survey:intro': introScreen,
  'survey:setup': setup,
  'survey:play': play,
  'survey:final': podiumScreen('Your family wins!'),
  'survey:thanks': thanks,
};
