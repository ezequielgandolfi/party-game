import './tasks.css';
import type { TasksPhone } from '../../games/tasks/view.ts';
import type { PhoneState } from '../../shared/protocol.ts';
import { h, replace } from '../lib/dom.ts';
import { finalScreen, introScreen, message, scoresScreen, timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { PhoneContext, Screen } from './main.ts';

const data = (s: PhoneState) => s.view.data as TasksPhone;
const image = (state: PhoneState, id: string) => h('img', { src: `/photo/${state.room}/${id}`, alt: '' });
const LONGEST_SIDE = 1280;

const load = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

/** Browsers apply the rotation that the camera wrote in the file when they draw an <img>. */
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await load(url);
    const scale = Math.min(1, LONGEST_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no photo'))), 'image/jpeg', 0.8));
  } finally {
    URL.revokeObjectURL(url);
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The wifi often needs a moment to come back after the camera. */
async function send(ctx: PhoneContext, photo: Blob) {
  for (const pause of [0, 1000, 2500]) {
    await wait(pause);
    if (await ctx.upload(photo)) return true;
  }
  return false;
}

const shoot: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const input = h('input.tasks-input', { type: 'file', accept: 'image/*', capture: 'environment' }) as HTMLInputElement;
  const preview = h('div.tasks-preview');
  const note = h('p.tasks-note');
  const camera = h('button.big', { onclick: () => input.click() }) as HTMLButtonElement;
  const done = h('button.quiet', { onclick: () => ctx.act('done') }) as HTMLButtonElement;
  root.append(h('p.fact', {}, data(first).task),
    h('div.tasks-body', {}, preview, h('div.tasks-buttons', {}, note, camera, done, input)));
  document.body.classList.add('full');
  const fit = fitScreen(root, '.tasks-body, .tasks-buttons');

  let latest = first;
  let busy = false;
  let problem = '';
  let shown: string | undefined = 'nothing yet';
  const draw = () => {
    const d = data(latest);
    if (shown !== d.photo) {
      shown = d.photo;
      replace(preview, d.photo ? image(latest, d.photo) : h('span', {}, 'Your photo will be here'));
    }
    note.textContent = busy ? 'Sending your photo...' : problem || (d.late ? 'Time is up!'
      : d.finished ? 'Done. Waiting for the others.' : d.photo ? 'Sent! Only the last photo counts.' : '');
    camera.textContent = d.photo ? 'Take a new photo' : 'Take a photo';
    camera.disabled = busy || d.late;
    done.textContent = d.photo ? 'I am happy with it' : 'I give up';
    done.hidden = d.finished || d.late;
    done.disabled = busy;
    fit();
  };

  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file || busy) return;
    busy = true;
    problem = '';
    draw();
    ctx.act('sending');
    let photo: Blob | undefined;
    try {
      photo = await shrink(file);
    } catch {
      problem = 'Your phone cannot open this photo. Try another one.';
    }
    if (photo && !(await send(ctx, photo))) problem = 'The photo did not arrive. Please try again.';
    if (problem) ctx.act('failed');
    input.value = '';
    busy = false;
    draw();
  });

  return (state) => {
    latest = state;
    clock.set(state.view.timer);
    draw();
  };
};

const MEDALS = ['gold', 'silver'];

const vote: Screen = (root, first, ctx) => {
  const clock = timeBar(root);
  const { others, medals } = data(first);
  if (!medals) {
    root.append(h('p.lead', {}, 'Only your photo is left. The others are voting.'));
    return (state) => clock.set(state.view.timer);
  }
  let picked: string[] = data(first).given ?? [];
  let given = false;
  const title = h('h2');
  const photos = others.map((id) => ({ id, el: h('button.tasks-photo', { onclick: () => choose(id) }, image(first, id)) as HTMLButtonElement }));
  const submit = h('button.big', { onclick: () => ctx.act('vote', picked) }, medals > 1 ? 'Give the medals' : 'Give the medal') as HTMLButtonElement;
  root.append(h('div.tasks-vote', {},
    h('div.tasks-photos', { 'data-count': others.length <= 2 ? 'few' : others.length <= 4 ? 'some' : 'many' }, ...photos.map((p) => p.el)),
    h('div.tasks-side', {}, title, submit)));
  document.body.classList.add('full');
  fitScreen(root, '.tasks-side');

  const draw = () => {
    for (const { id, el } of photos) {
      const medal = MEDALS[picked.indexOf(id)];
      el.dataset.medal = medal ?? '';
      el.disabled = given;
    }
    title.textContent = given ? 'Thank you. Waiting for the others.' : picked.length < medals
      ? `Tap your ${picked.length ? 'second favourite' : 'favourite'} photo` : 'Are you sure? Tap a photo to change it';
    submit.disabled = given || picked.length < medals;
  };
  function choose(id: string) {
    if (picked.includes(id)) picked = picked.filter((p) => p !== id);
    else if (picked.length < medals) picked = [...picked, id];
    draw();
  }
  return (state) => {
    clock.set(state.view.timer);
    const sent = data(state).given;
    if (sent) {
      given = true;
      picked = sent;
    }
    draw();
  };
};

const reveal: Screen = (root) => {
  const text = h('p.lead', {}, 'Look at the TV!');
  root.append(text);
  return (state) => {
    const { points } = data(state);
    if (points) replace(text, 'Your photo wins ', h('b', {}, `${points} points`), '!');
  };
};

const NOTHING = 'Nothing this round. The jury has no taste.';
export const tasksScreens: Record<string, Screen> = {
  'tasks:intro': introScreen,
  'tasks:shoot': shoot,
  'tasks:show': message('Look at the TV! Do not say which photo is yours.'),
  'tasks:vote': vote,
  'tasks:reveal': reveal,
  'tasks:scores': scoresScreen(NOTHING),
  'tasks:final': finalScreen(NOTHING),
};
