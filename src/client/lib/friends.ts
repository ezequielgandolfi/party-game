import { ROLE_NAMES, type Role } from '../../games/friends/view.ts';
import { h } from './dom.ts';

const INK = '#1d1a2f';
const PAPER = '#fff6e0';
const eyes = '<g><circle cx="40" cy="50" r="8" fill="#fff"/><circle cx="60" cy="50" r="8" fill="#fff"/><circle cx="42" cy="51" r="4" fill="#1d1a2f"/><circle cx="62" cy="51" r="4" fill="#1d1a2f"/></g>';
const person = (coat: string, skin: string, extra: string) =>
  `<path d="M12 120q2-38 38-38t38 38z" fill="${coat}"/><circle cx="50" cy="53" r="27" fill="${skin}"/>${eyes}${extra}`;

const ART: Record<Role, { colour: string; art: string }> = {
  banker: { colour: '#2f8f5f', art: person(INK, '#f2b48c',
    `<rect x="30" y="4" width="40" height="24" rx="3" fill="${INK}"/><path d="M20 28h60" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="50" r="11" fill="none" stroke="#ffc63a" stroke-width="3"/><path d="M36 67q14-9 28 0" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="50" cy="104" r="11" fill="#ffc63a"/>`) },
  thief: { colour: '#6a4fb3', art: person('#e0402c', '#e8a878',
    `<path d="M24 32q26-26 52 0z" fill="${INK}"/><path d="M22 42h56v16H22z" fill="${INK}"/><circle cx="40" cy="50" r="6" fill="#fff"/><circle cx="60" cy="50" r="6" fill="#fff"/><circle cx="43" cy="50" r="3" fill="${INK}"/><circle cx="63" cy="50" r="3" fill="${INK}"/><path d="M42 67q10 7 18-2" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M16 98h68M20 111h60" stroke="${PAPER}" stroke-width="6"/>`) },
  reporter: { colour: '#e0702c', art: person('#c9a56b', '#f6c9a0',
    `<path d="M26 32q24-28 48 0z" fill="#8a6a3a"/><path d="M16 33h68" stroke="#8a6a3a" stroke-width="7" stroke-linecap="round"/><rect x="60" y="13" width="20" height="13" fill="${PAPER}" transform="rotate(12 70 20)"/><circle cx="50" cy="68" r="5" fill="${INK}"/><rect x="32" y="93" width="36" height="24" rx="4" fill="${INK}"/><circle cx="50" cy="105" r="8" fill="#8ecbff"/>`) },
  diplomat: { colour: '#2f7fc0', art: person('#26476e', '#c98d62',
    `<path d="M23 48q-2-28 27-28t27 28q-12-14-27-14t-27 14z" fill="#e8e4da"/><path d="M41 66q9 7 18 0" stroke="${INK}" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M22 90l58 30" stroke="#ffc63a" stroke-width="9"/><path d="M50 82l-8 12h16z" fill="${PAPER}"/>`) },
  lawyer: { colour: '#b8325a', art: person(INK, '#f2b48c',
    `<g fill="${PAPER}"><circle cx="50" cy="25" r="13"/><circle cx="31" cy="31" r="12"/><circle cx="69" cy="31" r="12"/><circle cx="23" cy="48" r="10"/><circle cx="77" cy="48" r="10"/><circle cx="23" cy="66" r="10"/><circle cx="77" cy="66" r="10"/></g><path d="M42 68h16" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M44 84h12l5 26H39z" fill="${PAPER}"/>`) },
};

/** A portrait. Without a role, it's the back of the card. */
export const friendCard = (role?: Role, cls = '') => h('i.friend', {
  class: `friend ${cls}`,
  role: 'img',
  'aria-label': role ? ROLE_NAMES[role] : 'A secret friend',
  html: role
    ? `<svg viewBox="0 0 100 120"><rect width="100" height="120" rx="10" fill="${ART[role].colour}"/>${ART[role].art}</svg>`
    : `<svg viewBox="0 0 100 120"><rect width="100" height="120" rx="10" fill="${PAPER}"/><rect x="7" y="7" width="86" height="106" rx="6" fill="#3a3560"/><text x="50" y="84" text-anchor="middle" font-size="66" font-weight="800" fill="${PAPER}">?</text></svg>`,
});
