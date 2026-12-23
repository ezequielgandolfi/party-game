import { cleanSettings, DEFAULT_VOICE, RANGES, VOICES, type VoiceSettings, type VoiceView } from '../../shared/voice.ts';
import { h, replace } from '../lib/dom.ts';
import './voice.css';

const SLIDERS = [
  { key: 'speed', label: 'Speed', low: 'Sleepy', high: 'In a hurry' },
  { key: 'pitch', label: 'Pitch', low: 'Deep', high: 'Squeaky' },
  { key: 'robot', label: 'Robot effect', low: 'None', high: 'Inside a tin can' },
] as const;

async function api(path = '', settings?: VoiceSettings) {
  const post = { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(settings) };
  const res = await fetch(`/api/voice${path}`, settings ? post : {});
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

const same = (a: VoiceSettings, b: VoiceSettings) => JSON.stringify(cleanSettings(a)) === JSON.stringify(cleanSettings(b));

let settings = DEFAULT_VOICE;
let view: VoiceView;
const player = new Audio();
const SILENCE = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

const select = h('select', { id: 'voice', onchange: () => change({ voice: select.value }) },
  ...Object.entries(VOICES).map(([label, voices]) =>
    h('optgroup', { label }, ...voices.map((v) => h('option', { value: v.id }, v.name))))) as HTMLSelectElement;
const sliders = SLIDERS.map(({ key, label, low, high }) => {
  const [min, max] = RANGES[key];
  const input = h('input', {
    type: 'range', id: key, min, max, step: key === 'robot' ? 0.1 : 0.01, oninput: () => change({ [key]: Number(input.value) }),
  }) as HTMLInputElement;
  const value = h('output');
  const root = h('div', {}, h('label', { for: key }, label, value), input, h('div.ends', {}, h('span', {}, low), h('span', {}, high)));
  return { key, input, value, root };
});
const tryIt = h('button.try', { onclick: preview }, 'Try it') as HTMLButtonElement;
const use = h('button.use', { onclick: () => save() }, 'Use this voice') as HTMLButtonElement;
const original = h('button.original', { onclick: () => change(DEFAULT_VOICE) }, 'Back to his original voice') as HTMLButtonElement;
const status = h('div.status', { role: 'status' });
document.getElementById('app')!.append(
  h('h1.display', {}, "Norbert's voice"),
  h('p.intro', {}, 'Pick a voice, listen to it here, and use it on the TV when you like it.'),
  h('div.panel', {}, h('label', { for: 'voice' }, 'Voice'), select, ...sliders.map((s) => s.root)),
  tryIt, use, original, status);

function change(part: Partial<VoiceSettings>) {
  settings = { ...settings, ...part };
  render();
}

function render(message?: string) {
  select.value = settings.voice;
  for (const { key, input, value } of sliders) {
    input.value = String(settings[key]);
    value.textContent = `${Math.round(settings[key] * 100)}%`;
  }
  const unusable = view.state === 'missing' || view.state === 'failed';
  tryIt.disabled = unusable || tryIt.textContent !== 'Try it';
  use.disabled = unusable || same(settings, view.settings);
  original.disabled = same(settings, DEFAULT_VOICE);
  if (message) {
    replace(status, message);
    return;
  }
  const progress = h('div.bar', {}, h('i', { style: `width: ${(view.done / view.total) * 100}%` }));
  const text = {
    missing: "The voice tools aren't installed on the server, so Norbert's voice can't change.",
    failed: "The voice tools aren't working right now. Trying again in a minute.",
    recording: `Recording line ${view.done + 1} of ${view.total}. ${view.switching
      ? 'Norbert keeps his old voice until the new one has all the main lines and no game is running.'
      : 'You can play in the meantime.'}`,
    ready: view.switching ? 'The new voice is ready. Norbert starts using it after this game.' : 'Every line is recorded.',
  }[view.state];
  replace(status, view.state === 'recording' && progress, text);
}

async function preview() {
  // Phones only allow sound that starts from a tap, so play silence now and the voice when the server has it.
  player.src = SILENCE;
  player.play().catch(() => {});
  tryIt.textContent = 'Norbert is clearing his throat...';
  render();
  let failed = false;
  try {
    const { url } = await api('/preview', settings);
    failed = !url;
    if (url) {
      player.src = url;
      await player.play();
    }
  } catch {
    failed = true;
  }
  tryIt.textContent = 'Try it';
  render(failed ? "That didn't work. Try again in a moment." : undefined);
}

async function save() {
  try {
    view = await api('', settings);
    render();
  } catch {
    render("The voice wasn't saved. Check that the server is running and try again.");
  }
}

async function refresh() {
  try {
    const before = view;
    view = await api();
    if (!before) settings = view.settings;
    if (JSON.stringify(before) !== JSON.stringify(view)) render();
  } catch {
    replace(status, 'Looking for the server...');
  }
  setTimeout(refresh, 2000);
}
void refresh();
