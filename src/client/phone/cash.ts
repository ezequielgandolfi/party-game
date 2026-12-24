import { COIN } from '../lib/cash.ts';
import { h } from '../lib/dom.ts';
import '../lib/cash.css';
import './cash.css';

interface CashOptions {
  /** Text of the button that sends it. */
  confirm: string | ((amount: number) => string);
  send(amount: number): void;
  /** The big buttons add this much. The others add 1. */
  jump?: number;
  onChange?(amount: number): void;
}

/** Chooses an amount of money with the thumb: less, more, a bigger step, and everything. */
export function cashPicker({ confirm, send, jump = 5, onChange }: CashOptions) {
  let amount = 0;
  let min = 0;
  let max = 0;
  let locked = false;
  const value = h('b.display');
  const step = (by: number, text: string, label: string) =>
    ({ by, el: h('button.cashp-step', { 'aria-label': label, onclick: () => change(amount + by) }, text) as HTMLButtonElement });
  const steps = [step(-jump, `-${jump}`, `${jump} less`), step(-1, '-', '1 less'), step(1, '+', '1 more'), step(jump, `+${jump}`, `${jump} more`)];
  const button = h('button.cashp-send', { onclick: () => !locked && send(amount) }) as HTMLButtonElement;
  const el = h('div.cashp', {},
    h('div.cashp-row', {}, steps[0].el, steps[1].el, h('div.cashp-value', {}, h('i', { html: COIN }), value), steps[2].el, steps[3].el), button);

  function change(to: number) {
    amount = Math.max(min, Math.min(max, to));
    draw();
    onChange?.(amount);
  }
  function draw() {
    value.textContent = String(amount);
    for (const { by, el: b } of steps) b.disabled = locked || (by < 0 ? amount <= min : amount >= max);
    button.disabled = locked || max < min;
    button.textContent = typeof confirm === 'string' ? confirm : confirm(amount);
  }
  return {
    el,
    /** Keeps what the player has chosen, unless `amount` is given. */
    set(next: { min?: number; max: number; amount?: number; locked?: boolean }) {
      min = next.min ?? 0;
      max = next.max;
      locked = Boolean(next.locked);
      amount = Math.max(min, Math.min(max, next.amount ?? amount));
      draw();
    },
  };
}
