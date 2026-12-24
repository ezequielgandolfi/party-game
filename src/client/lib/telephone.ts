import type { Reaction, Verdict } from '../../games/telephone/view.ts';

const INK = '#1d1a2f';

export const REACTION_ART: Record<Reaction, string> = {
  laugh: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#ffc63a" stroke="${INK}" stroke-width="6"/><path d="M20 42q10-13 20 0M60 42q10-13 20 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M22 55h56q-3 29-28 29T22 55z" fill="${INK}"/><path d="M34 77q16-13 32 0-7 7-16 7t-16-7z" fill="#f2553d"/><path d="M12 46q-12 13-3 19 10 2 8-15zM88 46q12 13 3 19-10 2-8-15z" fill="#5cb8ff" stroke="${INK}" stroke-width="3"/></svg>`,
  heart: `<svg viewBox="0 0 100 100"><path d="M50 91C14 65 5 47 8 31 12 9 39 5 50 26 61 5 88 9 92 31c3 16-6 34-42 60z" fill="#f2553d" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M22 34q2-12 13-12" fill="none" stroke="#fff6e0" stroke-width="7" stroke-linecap="round"/></svg>`,
  shock: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#5cb8ff" stroke="${INK}" stroke-width="6"/><circle cx="33" cy="41" r="13" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="67" cy="41" r="13" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="33" cy="41" r="4" fill="${INK}"/><circle cx="67" cy="41" r="4" fill="${INK}"/><path d="M22 20l14-6M78 20l-14-6" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><ellipse cx="50" cy="73" rx="11" ry="14" fill="${INK}"/></svg>`,
};
export const REACTION_NAMES: Record<Reaction, string> = { laugh: 'Ha!', heart: 'Love it', shock: 'What?!' };

export const BALL = `<svg viewBox="0 0 100 100"><path d="M22 20l24-12 30 8 16 28-6 32-30 16-34-8L8 56z" fill="#fff6e0" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M22 20l24 22 30-26M46 42L22 84M46 42l40 34M46 42l46 2M30 60l-22-4M60 66l-4 26" fill="none" stroke="#b9a98a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const STAMPS: Record<Verdict, string> = { through: 'Got through', crackle: 'Bad line', wrong: 'Wrong number' };

/** A drawing goes in one end, and words come out. */
export const PENCIL = `<svg viewBox="0 0 60 60"><g transform="rotate(40 30 30)"><path d="M22 2h16v38l-8 16-8-16z" fill="#ffc63a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M22 2h16v9H22z" fill="#ff8fb8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M27 48h6l-3 8z" fill="${INK}"/></g></svg>`;
export const WORDS = `<svg viewBox="0 0 60 60"><path d="M6 8h48v34H30L18 54V42H6z" fill="#fff6e0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M15 19h30M15 30h20" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></svg>`;
