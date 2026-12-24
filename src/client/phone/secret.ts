import type { PhoneState } from '../../shared/protocol.ts';
import { h } from '../lib/dom.ts';
import { timeBar } from './common.ts';
import { fitScreen } from './fit.ts';
import type { Screen } from './main.ts';
import './secret.css';

const READ_MS = 400;

export interface Secret {
  title: string;
  text: string;
  /** SVG markup. Give it to everybody or to nobody. */
  art?: string;
}

interface CardOptions {
  /** SVG markup on the closed card, the same for everybody. */
  seal: string;
  /** Fills a screen of its own, instead of being a strip under something else. */
  big?: boolean;
  /** After the first proper look. */
  onRead?(): void;
}

/** Only readable while a finger holds it. Closed, it looks the same for everybody. */
export function secretCard({ title, text, art }: Secret, { seal, big, onRead }: CardOptions) {
  const inside = h('div.secret-inside', {}, art && h('i', { html: art }), h('div', {}, h('b', {}, title), h('span', {}, text)));
  const el = h(`div.secret-card${big ? '.secret-big' : ''}`, { role: 'button', 'aria-label': 'Hold to read' },
    h('div.secret-cover', {}, h('i', { html: seal }), h('b', {}, 'Hold to read')),
    inside);
  // A long secret shrinks only itself: a smaller screen would tell the neighbours.
  queueMicrotask(() => fitScreen(el, '.secret-inside', inside));
  let since = 0;
  const close = () => {
    if (since && performance.now() - since > READ_MS) onRead?.();
    since = 0;
    el.classList.remove('secret-open');
  };
  el.addEventListener('pointerdown', (e) => {
    since = performance.now();
    el.classList.add('secret-open');
    el.setPointerCapture(e.pointerId);
  });
  for (const kind of ['pointerup', 'pointercancel']) el.addEventListener(kind, close);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return el;
}

/** A button that sends `ready` once. The view says in `data.ready` whether it arrived. */
export function readyButton(act: () => void, text: string, locked = '') {
  const el = h('button.big', { disabled: Boolean(locked), onclick: act }, locked || text) as HTMLButtonElement;
  let sent = false;
  return {
    el,
    unlock() {
      if (sent) return;
      el.disabled = false;
      el.textContent = text;
    },
    update(ready: boolean) {
      if (sent === ready) return;
      sent = ready;
      el.disabled = ready;
      el.textContent = ready ? 'Waiting for the others' : text;
    },
  };
}

interface RoleOptions {
  title: string;
  seal: string;
  secret(state: PhoneState): Secret;
  /** Something under the title that everybody may see. */
  note?(state: PhoneState): string;
}

/** Everybody reads their role and says so, with the action `ready`. */
export const roleScreen = ({ title, seal, secret, note }: RoleOptions): Screen => (root, first, ctx) => {
  const clock = timeBar(root);
  document.body.classList.add('full');
  const ready = readyButton(() => ctx.act('ready'), 'I know who I am', 'Read your card first');
  root.append(h('div.secret-role', {}, h('h2', {}, title), note && h('p', {}, note(first)),
    secretCard(secret(first), { seal, big: true, onRead: ready.unlock }), ready.el));
  fitScreen(root, '.secret-role, .secret-cover');
  return (state) => {
    clock.set(state.view.timer);
    ready.update(Boolean(state.view.data.ready));
  };
};
