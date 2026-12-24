import { h } from './dom.ts';
import './cash.css';

export const COIN = '<svg viewBox="0 0 40 40"><circle cx="20" cy="21.5" r="17" fill="#a86b0a"/><circle cx="20" cy="19" r="17" fill="#ffcf55"/>' +
  '<circle cx="20" cy="19" r="12.5" fill="none" stroke="#d9992a" stroke-width="2.5"/><path d="M14 15v3M26 15v3" stroke="#7a4b05" stroke-width="3.6" stroke-linecap="round"/>' +
  '<path d="M14 25h12" stroke="#7a4b05" stroke-width="3" stroke-linecap="round"/></svg>';

export const BANKNOTE = '<svg viewBox="0 0 90 46"><rect x="2" y="4" width="86" height="40" rx="5" fill="#1d6b4f"/><rect x="2" y="2" width="86" height="39" rx="5" fill="#7fd6a6"/>' +
  '<rect x="8" y="7" width="74" height="29" rx="3" fill="none" stroke="#2f8f69" stroke-width="2.5"/><circle cx="45" cy="21.5" r="11" fill="#e9fbe9"/>' +
  '<path d="M41 18v3M49 18v3M40 27h10" stroke="#1d6b4f" stroke-width="2.8" stroke-linecap="round"/><circle cx="16" cy="21.5" r="3.5" fill="#2f8f69"/><circle cx="74" cy="21.5" r="3.5" fill="#2f8f69"/></svg>';

/** An amount with a coin next to it, as tall as the text around it. */
export const cash = (amount: number | string, cls = '') =>
  h('span', { class: `cash ${cls}` }, h('i', { html: COIN }), h('b', {}, String(amount)));
