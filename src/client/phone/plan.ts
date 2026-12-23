import { h, replace } from '../lib/dom.ts';
import './plan.css';

export interface PlanCard {
  /** Different for every card, even for two with the same action. */
  id: string;
  label: string;
  /** SVG of the action. */
  art: string;
  color?: string;
}

interface PlanOptions {
  slots: number;
  /** Text of the button, once the plan is full. */
  send: string;
  submit(ids: string[]): void;
  /** What a slot shows when it's empty, such as its number. */
  slot?(index: number): string;
  /** Called when the plan changes, for example to preview it. */
  onChange?(ids: string[]): void;
}

const face = (c: PlanCard) => [h('i', { html: c.art }), h('span', {}, c.label)];

/**
 * Puts cards in order to plan moves in secret: tap a card to add it, and tap it in the plan to take it back. In a
 * `full` scene, let `fitScreen` check '.plan, .plan-hand' and call its function after `set`.
 */
export function planner({ slots, send, submit, slot = (i) => String(i + 1), onChange }: PlanOptions) {
  let hand: PlanCard[] = [];
  let plan: string[] = [];
  let locked = false;
  const row = h('div.plan-slots', { style: `--slots:${slots}` });
  const cards = h('div.plan-hand');
  const button = h('button.plan-send', { onclick: () => submit(plan) }, send) as HTMLButtonElement;
  const el = h('div.plan', {}, row, cards, button);

  function draw() {
    const size = Math.min(slots, hand.length);
    replace(row, ...Array.from({ length: slots }, (_, i) => {
      const card = hand.find((c) => c.id === plan[i]);
      return card ? h('button.plan-slot.full-slot', { disabled: locked, style: `--card:${card.color ?? 'var(--paper)'}`, onclick: () => change(plan.filter((id) => id !== card.id)) }, ...face(card))
        : h('div.plan-slot', {}, slot(i));
    }));
    replace(cards, ...hand.map((c) => h('button.plan-card', {
      disabled: locked || plan.includes(c.id) || plan.length >= slots, class: `plan-card ${plan.includes(c.id) ? 'used' : ''}`,
      style: `--card:${c.color ?? 'var(--paper)'}`, onclick: () => change([...plan, c.id]),
    }, ...face(c))));
    cards.hidden = locked;
    button.hidden = locked;
    button.disabled = plan.length < size;
    button.textContent = plan.length < size ? `${size - plan.length} more` : send;
  }
  function change(next: string[]) {
    plan = next;
    draw();
    onChange?.(plan);
  }
  return {
    el,
    /** With `sent`, the plan can't change any more. */
    set(next: PlanCard[], sent?: string[]) {
      hand = next;
      locked = Boolean(sent);
      plan = sent ?? plan.filter((id) => next.some((c) => c.id === id));
      draw();
    },
  };
}
