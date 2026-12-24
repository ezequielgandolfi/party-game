import type { Act } from '../../games/idea/endings.ts';
import { ENDINGS } from '../../games/idea/endings.ts';
import type { MinigameId } from '../../games/idea/minigames.ts';
import type { Result } from '../../games/idea/view.ts';
import { INK, MINT, PAPER, PINK, SUN, TOMATO } from '../tv/palette.ts';
import { avatarSvg, type Mood } from './avatar.ts';
import { h } from './dom.ts';
import { IDEA, line, type IdeaArt } from './idea-art.ts';

export const heroArt = (look: number, size: number, mood: Mood = 'idle') =>
  avatarSvg(look).replace('<svg ', `<svg data-mood="${mood}" x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size * 1.05}" `);

interface Place {
  sky: string;
  ground: string;
  /** In a box of 300x220, with the ground at 170. */
  back?: string;
  prop: IdeaArt;
  /** The colour of what covers people here. */
  goo?: string;
  eater?: IdeaArt;
  /** People stand in it, so sinking makes sense. */
  water?: boolean;
}

const pines = (color: string) => `<path d="M20 172l22-70 22 70zM80 172l16-52 16 52zM228 172l20-64 20 64zM270 172l16-48 16 48z" fill="${color}"/>`;
const waves = '<path d="M0 172q18-14 37 0t38 0 37 0 38 0 37 0 38 0 37 0 38 0v50H0z" fill="#2f86c9"/>';
const SEA = { sky: '#9edcff', ground: '#2f86c9', back: waves, water: true };

export const PLACES: Record<MinigameId, Place> = {
  bear: { sky: '#bfe3c0', ground: '#4b8b3f', back: pines('#2f6b3c'), prop: 'bear', eater: 'bear' },
  scissors: { sky: '#ffd9a0', ground: '#c9603a', back: '<path d="M0 60h300v14H0z" fill="#f2553d"/><path d="M0 178h300M0 198h300" stroke="#fff6e0" stroke-width="4"/>', prop: 'scissors', goo: '#a92c1c' },
  button: { sky: '#46506a', ground: '#2f3648', back: '<path d="M0 40h300v8H0zM60 48v122M240 48v122" fill="#5b6786" stroke="#5b6786" stroke-width="6"/>', prop: 'button', goo: '#ffd873' },
  pole: { sky: '#cfe8f7', ground: '#fff', back: '<g fill="#fff"><circle cx="40" cy="40" r="5"/><circle cx="110" cy="70" r="4"/><circle cx="180" cy="30" r="5"/><circle cx="260" cy="60" r="4"/><circle cx="20" cy="110" r="4"/></g>', prop: 'pole' },
  duck: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M200 172V70h5v102z" fill="#fff"/><path d="M205 70l34 12-34 12z" fill="#f2553d"/>', prop: 'bear', eater: 'bear' },
  sharks: { ...SEA, prop: 'shark', eater: 'shark' },
  pool: { sky: '#cdeff5', ground: '#e9d9b8', back: '<path d="M150 178h150v50H130z" fill="#3fb4e0"/><path d="M0 60h300" stroke="#fff" stroke-width="10" stroke-dasharray="20 14"/>', prop: 'board', water: true },
  wasps: { sky: '#ffe9ad', ground: '#8fbf4d', back: '<circle cx="250" cy="46" r="26" fill="#fff6e0"/>', prop: 'wasp' },
  avalanche: { sky: '#a9cfe8', ground: '#fff', back: '<path d="M60 172L170 30l130 142z" fill="#7f9db3"/><path d="M170 30l38 42-24 10-14-8-20 14-18-10z" fill="#fff"/>', prop: 'house', goo: '#fff' },
  sick: { sky: '#f7d3dc', ground: '#b98a63', back: '<path d="M0 150h300v22H0z" fill="#fff6e0"/>', prop: 'sick', goo: '#a8c93a' },
  mustard: { sky: '#bfe8f5', ground: '#d94f3a', back: '<path d="M0 172h60v50H0zM120 172h60v50h-60zM240 172h60v50h-60z" fill="#fff6e0"/>', prop: 'mustard', goo: '#ffc63a' },
  toast: { sky: '#ffe3c2', ground: '#8a5a3a', back: '<path d="M0 0h300v90H0z" fill="#fff0d9"/><path d="M0 90h300M75 0v90M150 0v90M225 0v90" stroke="#e8cfae" stroke-width="4"/>', prop: 'toaster' },
  edge: { sky: '#9fd3f2', ground: '#7a5c3e', back: '<path d="M190 222V160l30-10h80v72z" fill="#9fd3f2"/><path d="M0 164h196v12H0z" fill="#5aa04a"/>', prop: 'cliff', water: true },
  dynamite: { sky: '#ffcf8f', ground: '#a4622f', back: '<path d="M210 172v-70q0-14 14-14t14 14v26h14v-16q0-8 8-8t8 8v30h-30v30z" fill="#4c8a4a"/>', prop: 'goose' },
  balloons: { sky: '#a7dcff', ground: '#6cb04a', back: '<g fill="#fff" opacity=".9"><ellipse cx="60" cy="40" rx="34" ry="12"/><ellipse cx="210" cy="30" rx="40" ry="14"/></g>', prop: 'balloon' },
  fish: { ...SEA, sky: '#c5efe6', prop: 'piranha', eater: 'piranha' },
  leaks: { ...SEA, sky: '#7a4a1c', back: `<path d="M0 50h300M0 100h300M0 150h300" stroke="#5b3512" stroke-width="5"/>${waves}`, prop: 'leak', eater: 'piranha' },
  dive: { sky: '#a7dcff', ground: '#b9b3a6', back: '<path d="M170 178h130v50H156z" fill="#3fb4e0"/>', prop: 'board' },
  marshmallow: { sky: '#26305a', ground: '#2f4a33', back: `${pines('#1d3327')}<g fill="#fff6e0"><circle cx="40" cy="30" r="3"/><circle cx="150" cy="22" r="3"/><circle cx="210" cy="54" r="3"/></g>`, prop: 'fire' },
  hammer: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M0 172h300" stroke="#fff" stroke-width="6"/><path d="M-20 210q160-50 340 0" fill="none" stroke="#fff" stroke-width="4"/>', prop: 'ball' },
  salmon: { ...SEA, sky: '#bfe3c0', back: `${pines('#2f6b3c')}${waves}`, prop: 'salmon', eater: 'bear' },
  downhill: { sky: '#bfe0f5', ground: '#fff', back: '<path d="M0 172L80 90l60 82zM170 172l70-96 60 96z" fill="#dbeaf3"/>', prop: 'tree', goo: '#fff' },
  piano: { sky: '#c9c3e6', ground: '#6b6780', back: '<path d="M16 172V60h60v112zM224 172V40h60v132z" fill="#a39ccb"/><path d="M30 76h12v14H30zM52 76h12v14H52zM30 106h12v14H30zM52 106h12v14H52zM240 58h12v14h-12zM260 58h12v14h-12zM240 90h12v14h-12zM260 90h12v14h-12z" fill="#ffc63a"/>', prop: 'piano' },
  dolphin: { ...SEA, prop: 'dolphin', eater: 'shark' },
  hair: { sky: '#cdeff5', ground: '#8a5a3a', back: '<path d="M196 40h70v80h-70z" fill="#fff"/><path d="M204 48h54v64h-54z" fill="#9edcff"/>', prop: 'bucket', goo: '#ff8fb8' },
  tower: { sky: '#a7dcff', ground: '#6cb04a', back: '<g fill="#fff" opacity=".9"><ellipse cx="70" cy="36" rx="34" ry="12"/><ellipse cx="240" cy="52" rx="30" ry="11"/></g>', prop: 'tower' },
  coin: { sky: '#e8d3b0', ground: '#8a5a3a', back: '<path d="M0 150h300v22H0z" fill="#fff6e0"/><path d="M226 150v-34q0-18 20-18t20 18v34z" fill="#1d1a2f"/>', prop: 'trap' },
  popups: { sky: '#3b3fb6', ground: '#2a2d7d', back: '<path d="M20 20h30v26H20zM20 64h30v26H20z" fill="#8fd4ff"/><path d="M0 200h300v22H0z" fill="#1d1a2f"/>', prop: 'popup', goo: '#8fd4ff' },
  hurdles: { sky: '#bfe3c0', ground: '#5aa04a', back: pines('#3c8a4c'), prop: 'fence' },
  train: { sky: '#e9e2d0', ground: '#6b6780', back: '<path d="M0 60h300v16H0z" fill="#f2553d"/><path d="M0 172h300v8H0z" fill="#ffc63a"/>', prop: 'train' },
  cannon: { ...SEA, prop: 'cannon', eater: 'shark' },
  brake: { sky: '#9fd3f2', ground: '#8a6a4a', back: '<path d="M0 164h300v14H0z" fill="#5aa04a"/><path d="M40 164v-50h6v50z" fill="#8d9aa5"/><circle cx="43" cy="100" r="20" fill="#f2553d"/>', prop: 'car' },
  photo: { sky: '#bfe3c0', ground: '#4b8b3f', back: pines('#2f6b3c'), prop: 'moose' },
  goose: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M0 172q20-40 50-20 10-30 40-14 30-10 34 34z" fill="#4c8a4a"/>', prop: 'goose', goo: '#fff6e0' },
  burgers: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M190 172l14-40h80l14 40z" fill="#4a5160"/>', prop: 'burger', goo: '#f2553d', eater: 'bear' },
  meteors: { sky: '#26305a', ground: '#4a4472', back: '<path d="M0 172v-40h34v-24h30v44h30v-34h28v54zM230 172v-50h30v20h40v30z" fill="#1d1a2f"/><g fill="#ffc63a"><path d="M10 142h8v8h-8zM44 118h8v8h-8zM104 128h8v8h-8zM240 132h8v8h-8z"/></g>', prop: 'meteor' },
  eggs: { sky: '#ffe9ad', ground: '#d9a05a', back: '<path d="M0 60h300v10H0zM0 120h300v10H0z" fill="#a9713e"/>', prop: 'rotten', goo: '#9db24a' },
  key: { sky: '#e2b36a', ground: '#8a5a3a', back: '<path d="M196 172V50h76v122z" fill="#6b4524"/><circle cx="210" cy="116" r="6" fill="#ffc63a"/>', prop: 'key', eater: 'bear' },
  corks: { sky: '#ffcf8f', ground: '#7a4a3a', back: '<path d="M0 172l70-60 60 60z" fill="#a4622f"/>', prop: 'volcano' },
  doors: { sky: '#c9c3e6', ground: '#6b4524', back: '<path d="M10 172V60h60v112zM230 172V60h60v112z" fill="#a33b2a"/>', prop: 'panda', eater: 'bear' },
  chests: { sky: '#a7dcff', ground: '#e9d09a', back: '<path d="M0 150h300v24H0z" fill="#3fb4e0"/><path d="M40 172q-6-60 10-100" fill="none" stroke="#8a5a2c" stroke-width="9"/><path d="M50 72q-40-20-50 10 30-14 50-10 10-30 44-14-30 0-44 14z" fill="#5aa04a"/>', prop: 'chest', goo: '#e23b6a', eater: 'piranha' },
  potions: { sky: '#4a4472', ground: '#2f2a4a', back: '<path d="M0 60h300v8H0z" fill="#8a5a2c"/><g><path d="M30 60V36h16v24z" fill="#6bbf59"/><path d="M70 60V30h16v30z" fill="#ff8fb8"/><path d="M250 60V34h16v26z" fill="#ffc63a"/></g>', prop: 'potion', goo: '#a05ad6' },
  torch: { sky: '#1d1a2f', ground: '#2f2a4a', back: '<g fill="#fff"><circle cx="40" cy="60" r="6"/><circle cx="58" cy="60" r="6"/><circle cx="250" cy="40" r="5"/><circle cx="264" cy="40" r="5"/></g>', prop: 'torch', eater: 'bear' },
  lawn: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M0 172v-46h16v46zM30 172v-46h16v46zM60 172v-46h16v46zM230 172v-46h16v46zM262 172v-46h16v46zM0 140h300v8H0z" fill="#fff"/>', prop: 'mower', goo: '#5aa04a' },
  campfire: { sky: '#26305a', ground: '#dfeaf2', back: `${pines('#1d3327')}<g fill="#fff"><circle cx="40" cy="30" r="4"/><circle cx="130" cy="54" r="4"/><circle cx="220" cy="26" r="4"/></g>`, prop: 'fire' },
  laces: { sky: '#ffd9a0', ground: '#c9603a', back: '<path d="M0 184h300M0 204h300" stroke="#fff6e0" stroke-width="4"/>', prop: 'shoe' },
  heart: { sky: '#f7d3dc', ground: '#b98a63', back: '<path d="M20 30h60v50H20zM220 24h50v60h-50z" fill="#fff"/>', prop: 'heart', goo: '#fff6e0' },
  laser: { sky: '#2f3648', ground: '#1d1a2f', back: '<path d="M0 50L300 120M0 140L300 40" stroke="#ff4d6d" stroke-width="4"/>', prop: 'painting' },
  wires: { sky: '#46506a', ground: '#2f3648', back: '<path d="M190 20h90v130h-90z" fill="#8d9aa5"/><path d="M200 30h70v110h-70z" fill="#5b6786"/>', prop: 'plug' },
  snowman: { sky: '#cfe8f7', ground: '#fff', back: '<path d="M0 172L70 96l60 76z" fill="#dbeaf3"/><g fill="#fff"><circle cx="40" cy="40" r="5"/><circle cx="150" cy="26" r="5"/><circle cx="240" cy="54" r="4"/></g>', prop: 'snowman', goo: '#fff' },
  vase: { sky: '#ffe3c2', ground: '#8a5a3a', back: '<path d="M20 172V50h50v122zM226 34h50v60h-50z" fill="#b98a63"/><path d="M233 41h36v46h-36z" fill="#9edcff"/>', prop: 'vase' },
  steak: { sky: '#bfe3c0', ground: '#4b8b3f', back: pines('#2f6b3c'), prop: 'steak', eater: 'bear' },
  stale: { sky: '#dfe8ee', ground: '#8d9aa5', back: '<path d="M176 14h112v158H176z" fill="#fff"/><path d="M186 24h92v138h-92z" fill="#cfe6f5"/><path d="M186 70h92v5h-92zM186 116h92v5h-92z" fill="#8d9aa5"/>', prop: 'cheese', goo: '#6bbf59', eater: 'piranha' },
  mines: { ...SEA, sky: '#2f86c9', prop: 'mine' },
  sneeze: { sky: '#5b5770', ground: '#3a3550', back: '<path d="M0 172V70Q150-60 300 70v102z" fill="#46425c"/>', prop: 'bear', eater: 'bear' },
  pump: { sky: '#a7dcff', ground: '#6cb04a', back: '<g fill="#fff" opacity=".9"><ellipse cx="60" cy="40" rx="34" ry="12"/><ellipse cx="160" cy="24" rx="30" ry="10"/></g>', prop: 'pumper', eater: 'bear' },
  dryer: { sky: '#d9c9ee', ground: '#8a7aa8', back: '<path d="M0 60h300" stroke="#fff" stroke-width="4"/><path d="M30 60h26v34H30zM80 60h20v44H80z" fill="#f2553d"/>', prop: 'dryer' },
  sweets: { sky: '#ffd6e4', ground: '#c98ab0', back: '<g fill="#fff" opacity=".8"><ellipse cx="70" cy="40" rx="36" ry="13"/><ellipse cx="220" cy="30" rx="40" ry="13"/></g>', prop: 'poison' },
  plane: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M0 0h300v20q-20 18-44 4-20 20-48 2-24 20-52 0-26 18-52-2-28 18-52 0-26 14-52-4z" fill="#6d7686"/>', prop: 'plane', goo: '#ff9a2e' },
  waiter: { sky: '#e2b36a', ground: '#a33b2a', back: '<path d="M0 0h40q10 90-40 120zM300 0h-40q-10 90 40 120z" fill="#a92c1c"/><path d="M130 0h4v30h-4z" fill="#1d1a2f"/><path d="M112 46l20-18 20 18z" fill="#ffc63a"/>', prop: 'plates', goo: '#ff9a2e' },
  says: { sky: '#5b6786', ground: '#2f3648', back: '<path d="M0 40h300v6H0zM0 90h300v6H0z" fill="#46506a"/>', prop: 'mic' },
  letters: { sky: '#ffe9ad', ground: '#b98a63', back: '<path d="M20 24h260v96H20z" fill="#2c5a4b"/><path d="M40 50h60M40 76h90M40 102h40" stroke="#fff6e0" stroke-width="5"/>', prop: 'block', goo: '#ff9a2e' },
  switches: { sky: '#ffe3c2', ground: '#8a5a3a', back: '<path d="M0 60h300v8H0z" fill="#b98a63"/><path d="M30 24h40v36H30zM100 30h30v30h-30z" fill="#3fb4a0"/>', prop: 'iron', goo: '#ff8fb8' },
  chop: { sky: '#cdeff5', ground: '#b8712c', back: '<path d="M0 60h300M75 0v60M150 0v60M225 0v60" stroke="#fff" stroke-width="5"/>', prop: 'carrot', goo: '#5aa04a' },
  pipes: { sky: '#cdeff5', ground: '#5b6786', back: '<path d="M0 40h90v80h70V40h140" fill="none" stroke="#8d9aa5" stroke-width="16"/>', prop: 'pipe', goo: '#8a6a3a', water: true },
  cable: { sky: '#c9c3e6', ground: '#6b6780', back: '<path d="M40 40v70M60 34v80M80 50v50M100 30v90M120 56v40" stroke="#a39ccb" stroke-width="8" stroke-linecap="round"/>', prop: 'headphones' },
  traffic: { sky: '#bfe3c0', ground: '#4a5160', back: '<path d="M0 196h40v7H0zM80 196h40v7H80zM160 196h40v7h-40zM240 196h40v7h-40z" fill="#fff6e0"/>', prop: 'truck' },
  belt: { sky: '#ffd9a0', ground: '#4a5160', back: '<path d="M0 30h300v12H0z" fill="#c9603a"/><path d="M0 172h300v10H0z" fill="#1d1a2f"/>', prop: 'sandwich', goo: '#ff9a2e' },
  melons: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M30 172v-60M44 172v-60M58 172v-60M26 112h36" stroke="#e2b36a" stroke-width="6"/>', prop: 'melon', goo: '#ff5d6c' },
  vault: { sky: '#ffd9a0', ground: '#c9603a', back: '<path d="M0 190h300" stroke="#fff6e0" stroke-width="4"/><path d="M0 40h300v12H0z" fill="#3f7fb8"/>', prop: 'bar' },
  engine: { sky: '#5b3a2a', ground: '#2f2420', back: '<path d="M10 30h70v60H10z" fill="#9edcff"/><path d="M0 120h300v8H0z" fill="#3a241a"/>', prop: 'furnace', goo: '#3a3550' },
  sleigh: { sky: '#26305a', ground: '#fff', back: `${pines('#1d3327')}<g fill="#fff"><circle cx="50" cy="30" r="4"/><circle cx="150" cy="46" r="4"/><circle cx="250" cy="24" r="4"/></g>`, prop: 'present' },
  sink: { sky: '#cdeff5', ground: '#b98a63', back: '<path d="M160 172h140v14H160z" fill="#8d9aa5"/><path d="M0 50h300M60 0v50M150 0v50M240 0v50" stroke="#fff" stroke-width="4"/>', prop: 'basin' },
  bones: { sky: '#4a4472', ground: '#2f2a4a', back: '<path d="M30 172v-40q0-18 18-18t18 18v40zM230 172v-34q0-16 16-16t16 16v34z" fill="#8d9aa5"/><circle cx="250" cy="40" r="22" fill="#fff6e0"/>', prop: 'skull', eater: 'bear' },
  ladder: { sky: '#bfe3c0', ground: '#4b8b3f', back: `${pines('#2f6b3c')}`, prop: 'ladder', eater: 'bear' },
  biscuits: { sky: '#ffe3c2', ground: '#b8712c', back: '<path d="M0 172h300v8H0z" fill="#8a5a2c"/><path d="M30 20h70v70H30z" fill="#9edcff"/><path d="M62 20h6v70h-6zM30 52h70v6H30z" fill="#fff"/>', prop: 'cookie', goo: '#fff', water: true },
  umbrella: { sky: '#8d9aa5', ground: '#5b6786', back: '<g fill="#6d7686"><ellipse cx="70" cy="30" rx="60" ry="22"/><ellipse cx="200" cy="24" rx="80" ry="24"/></g><path d="M40 70l-8 24M100 80l-8 24M160 66l-8 24M220 78l-8 24M270 60l-8 24" stroke="#8fd4ff" stroke-width="5"/>', prop: 'umbrella', goo: '#5cb8ff' },
  rescue: { sky: '#ffcf8f', ground: '#6b6780', back: '<path d="M10 172V20h90v152z" fill="#a33b2a"/><path d="M24 40h24v26H24zM62 40h24v26H62zM24 90h24v26H24zM62 90h24v26H62z" fill="#ffc63a"/>', prop: 'trampoline' },
  lanes: { sky: '#bfe0f5', ground: '#4a5160', back: '<path d="M0 164h300v8H0z" fill="#5aa04a"/><path d="M20 196h50v7H20zM120 196h50v7h-50zM220 196h50v7h-50z" fill="#fff"/>', prop: 'cone' },
  hoops: { sky: '#ffd6e4', ground: '#c94f7c', back: '<path d="M0 0h60l-60 100zM300 0h-60l60 100zM100 0h100l-50 50z" fill="#f2553d"/>', prop: 'hoop', water: true },
  penguin: { sky: '#cfe8f7', ground: '#fff', back: '<path d="M0 172l50-50 40 50zM200 172l60-70 40 70z" fill="#9fc3dc"/>', prop: 'penguin', water: true },
  tightrope: { sky: '#a7dcff', ground: '#8a6a4a', back: '<path d="M0 120h60v102H0zM250 120h50v102h-50z" fill="#6b4524"/><path d="M60 124h190" stroke="#e2b36a" stroke-width="5"/>', prop: 'bird' },
  straw: { sky: '#ffd6e4', ground: '#8a5a3a', back: '<path d="M0 20h300v20H0z" fill="#fff"/><path d="M30 20h30v20H30zM90 20h30v20H90zM150 20h30v20h-30zM210 20h30v20h-30zM270 20h30v20h-30z" fill="#ff8fb8"/>', prop: 'shake', goo: '#ffb3cf' },
  pedal: { sky: '#a7dcff', ground: '#4a5160', back: '<path d="M0 172q60-50 120-20 60-60 180 20z" fill="#5aa04a"/>', prop: 'bicycle' },
  bigfish: { ...SEA, prop: 'bigfish', eater: 'shark' },
  snowballs: { sky: '#cfe8f7', ground: '#fff', back: '<path d="M10 172v-46h90v46z" fill="#dbeaf3"/><path d="M10 126h20v-14H10zM46 126h20v-14H46zM80 126h20v-14H80z" fill="#dbeaf3"/>', prop: 'snowball', goo: '#fff' },
  candles: { sky: '#5b3a5a', ground: '#8a5a3a', back: '<path d="M0 20q75 50 150 0 75 50 150 0" fill="none" stroke="#ffc63a" stroke-width="5"/>', prop: 'candle', goo: '#ffd6e4' },
  roll: { sky: '#cdeff5', ground: '#9fc3dc', back: '<path d="M0 60h300M0 116h300M50 0v172M125 0v172M200 0v172M275 0v172" stroke="#fff" stroke-width="4"/>', prop: 'roll', goo: '#fff6e0' },
  heavy: { sky: '#ffd9a0', ground: '#8a5a3a', back: '<path d="M0 182l40 14 22-12 30 22 26-18 40 16" fill="none" stroke="#4a2f1c" stroke-width="5"/>', prop: 'barbell' },
  turkey: { sky: '#ffcf8f', ground: '#a33b2a', back: '<path d="M30 20h60v70H30z" fill="#26305a"/><path d="M57 20h6v70h-6zM30 52h60v6H30z" fill="#fff"/>', prop: 'turkey', goo: '#8a5a2c' },
  wetpaint: { sky: '#bfe3c0', ground: '#5aa04a', back: `${pines('#3c8a4c')}`, prop: 'paintpot', goo: '#3fb4a0' },
  tiptoe: { sky: '#3a3550', ground: '#5b5770', back: '<path d="M0 172V60Q150-40 300 60v112z" fill="#5b5770"/>', prop: 'bell', eater: 'bear' },
  spikes: { sky: '#ffe9ad', ground: '#8fbf4d', back: `${pines('#5aa04a')}`, prop: 'spiky' },
  ghosts: { sky: '#2f2a4a', ground: '#1d1a2f', back: '<path d="M30 24h60v80H30z" fill="#4a4472"/><circle cx="60" cy="56" r="18" fill="#fff6e0"/>', prop: 'spook' },
  helmet: { sky: '#1d1a2f', ground: '#8d9aa5', back: '<g fill="#fff"><circle cx="40" cy="40" r="4"/><circle cx="120" cy="24" r="3"/><circle cx="210" cy="52" r="4"/><circle cx="270" cy="30" r="3"/></g><circle cx="90" cy="90" r="26" fill="#5cb8ff"/>', prop: 'spacehelmet' },
  suncream: { sky: '#a7dcff', ground: '#f0d59a', back: '<circle cx="240" cy="36" r="26" fill="#ffc63a"/><path d="M0 150h300v22H0z" fill="#3fb4e0"/>', prop: 'cream', goo: '#fff' },
  fizz: { sky: '#ffd6e4', ground: '#5b3a5a', back: '<path d="M0 20q75 50 150 0 75 50 150 0" fill="none" stroke="#ffc63a" stroke-width="5"/>', prop: 'fizzy', goo: '#d98a3a' },
  whale: { ...SEA, prop: 'whale', eater: 'whale', goo: '#6bbf59' },
  polar: { sky: '#cfe8f7', ground: '#fff', back: '<path d="M0 172l50-50 40 50zM200 172l60-70 40 70z" fill="#9fc3dc"/>', prop: 'polarbear', eater: 'polarbear' },
  paintegg: { sky: '#ffe9ad', ground: '#8fbf4d', back: '<path d="M0 140h300v8H0z" fill="#fff"/><path d="M20 124h12v48H20zM80 124h12v48H80zM140 124h12v48h-12zM200 124h12v48h-12zM260 124h12v48h-12z" fill="#fff"/>', prop: 'easteregg', goo: '#ff8fb8' },
  badge: { sky: '#e9e2d0', ground: '#8a5a3a', back: '<path d="M30 20h60v90H30z" fill="#3f7fb8"/><path d="M20 20h80v14H20z" fill="#2f5f8f"/>', prop: 'patch' },
  knife: { sky: '#cdeff5', ground: '#b8712c', back: '<path d="M0 60h300M75 0v60M150 0v60M225 0v60" stroke="#fff" stroke-width="5"/>', prop: 'cleaver', goo: '#ff9a2e' },
  bicycle: { sky: '#a7dcff', ground: '#8d9aa5', back: '<path d="M0 172q60-50 120-20 60-60 180 20z" fill="#5aa04a"/>', prop: 'bikehelmet' },
  petals: { sky: '#ffd6e4', ground: '#6cb04a', back: `${pines('#5aa04a')}`, prop: 'daisy', goo: '#ffc63a' },
  hare: { sky: '#ffd9a0', ground: '#a9713e', back: `${pines('#d9742a')}`, prop: 'rabbit', goo: '#d9742a' },
  screws: { sky: '#bfe3c0', ground: '#4b8b3f', back: '<path d="M0 110h300v12H0zM0 146h300v12H0z" fill="#a9713e"/>', prop: 'drill', eater: 'bear' },
  gluecap: { sky: '#c9c3e6', ground: '#8a5a3a', back: '<path d="M0 60h300v8H0z" fill="#6b4524"/><path d="M30 24h16v36H30zM54 30h16v30H54zM78 20h16v40H78z" fill="#3f7fb8"/>', prop: 'glue', goo: '#fff6e0' },
  bulbs: { sky: '#26305a', ground: '#fff', back: `${pines('#1d5a3a')}`, prop: 'lightbulb' },
  bulls: { sky: '#ffd9a0', ground: '#d9a05a', back: '<path d="M0 120h300v52H0z" fill="#a33b2a"/><path d="M0 132h300v8H0z" fill="#fff6e0"/>', prop: 'bull' },
  canoe: { sky: '#bfe3c0', ground: '#2f86c9', back: `${pines('#2f6b3c')}`, prop: 'canoe', water: true, eater: 'shark' },
  dishes: { sky: '#cdeff5', ground: '#8a5a3a', back: '<path d="M10 14h110v10H10zM10 70h110v10H10z" fill="#b98a63"/><g fill="#fff"><circle cx="34" cy="52" r="17"/><circle cx="74" cy="52" r="17"/></g>', prop: 'dish', goo: '#ff9a2e' },
  glider: { sky: '#a7dcff', ground: '#5aa04a', back: '<path d="M0 172l80-90 70 60 60-80 90 110z" fill="#8fbf9a"/>', prop: 'glider' },
  spoon: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M0 30q38 30 75 0 38 30 75 0 38 30 75 0 38 30 75 0" fill="none" stroke="#f2553d" stroke-width="6"/>', prop: 'eggspoon', goo: '#ffc63a' },
  surf: { ...SEA, prop: 'surfboard', eater: 'shark' },
  weights: { sky: '#5b3a5a', ground: '#a9713e', back: '<path d="M0 0h50q-10 90-50 110zM300 0h-50q10 90 50 110z" fill="#a92c1c"/>', prop: 'barbell' },
  pisa: { sky: '#a7dcff', ground: '#6cb04a', back: '<path d="M10 172V90h60v82z" fill="#e9d9b8"/><path d="M4 90h72L40 60z" fill="#c9603a"/>', prop: 'pisatower' },
};

const SMOKE = '<g fill="#8b8794"><circle cx="-20" cy="0" r="14"/><circle cx="4" cy="-12" r="18"/><circle cx="24" cy="2" r="13"/></g>';
const BLAST = `<path d="M0-90l18 44 42-28-12 48 50 0-40 28 34 36-50-6 2 50-34-36-28 42-10-50-46 20 22-44-50-12 46-22-32-40 50 12z" fill="${SUN}"/><path d="M0-50l10 26 24-14-8 26 28 2-24 14 18 20-28-4 0 28-20-20-16 24-6-28-26 10 14-24-28-8 26-12-18-22 28 8z" fill="${TOMATO}"/>`;
const ICE = '<path d="M-52-56l12-10h92v112l-12 12h-92z" fill="#bfe9ff" opacity=".72"/><path d="M-40-40l22-14M-40-20l44-28" stroke="#fff" stroke-width="7" stroke-linecap="round"/>';
const goo = (color: string) => `<path d="M-60 60q-10-40 10-54-4-34 24-38 10-26 34-14 30-10 34 20 26 10 16 40 14 20 4 46z" fill="${color}"/><g><circle cx="-14" cy="-4" r="11" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="16" cy="-4" r="11" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="-14" cy="-4" r="5" fill="${INK}"/><circle cx="16" cy="-4" r="5" fill="${INK}"/></g>`;
const DAZED = `${line('M-34 0q34-20 68 0', 3, SUN)}<g transform="translate(-34 0) scale(.7)">${IDEA.star}</g><g transform="translate(0 -12) scale(.8)">${IDEA.star}</g><g transform="translate(34 0) scale(.7)">${IDEA.star}</g>`;
const BOLTS = `<path d="M-54-50l22 26-12 4 24 30-34-24 12-6zM54-50L32-24l12 4-24 30 34-24-12-6z" fill="${SUN}"/>`;
const STINGS = `<g fill="${TOMATO}"><circle cx="-26" cy="-30" r="9"/><circle cx="28" cy="-14" r="10"/><circle cx="-14" cy="26" r="9"/><circle cx="20" cy="34" r="7"/></g>`;
const HEARTS = `<g fill="${PINK}"><path d="M-30-40c-8-10-22 0-12 12l12 12 12-12c10-12-4-22-12-12z"/><path d="M34-54c-7-9-19 0-10 10l10 10 10-10c9-10-3-19-10-10z"/></g>`;
const SPLASH = `<path d="M-46 30q-14-40-30-44 34 0 44 30 0-50 32-66-14 40 6 64 8-34 44-36-24 16-24 52z" fill="#8fd4ff"/>`;
const TONGUE = `<path d="M-58-7H46q10 0 10 7t-10 7H-58z" fill="${PINK}"/>`;

/** What appears on top of the hero in each accident. */
const OVER: Partial<Record<Act, string>> = {
  burnt: SMOKE, boom: BLAST, frozen: ICE, slip: DAZED, zapped: BOLTS, swollen: STINGS, hugged: HEARTS, sink: SPLASH, stuck: TONGUE, tied: IDEA.rope,
  shrunk: `<g transform="translate(-34 -10) scale(.6)">${IDEA.star}</g><g transform="translate(30 -26) scale(.8)">${IDEA.star}</g>`,
  away: IDEA.star, eaten: `<path d="M-44-26h88v44H8L-8 36V18h-36z" fill="${PAPER}"/><text y="6" font-family="Chango" font-size="24" fill="${INK}" text-anchor="middle">BURP</text>`,
};

const art = (cls: string, content: string) => h(`div.${cls}`, { html: `<svg viewBox="-60 -60 120 120">${content}</svg>` });

/** One player in one danger. Everything is in `em`, so the font size decides how big it is. */
export function ideaPanel(kind: MinigameId, look: number) {
  const place = PLACES[kind];
  const hero = h('div.avatar.idea-hero', { html: avatarSvg(look) });
  const over = h('div.idea-over');
  const prop = art('idea-prop', kind === 'balloons' ? `<g fill="${TOMATO}">${IDEA.balloon}</g>` : IDEA[place.prop]);
  const el = h('div.idea-panel', { 'data-kind': kind },
    h('div.idea-back', { html: `<svg viewBox="0 0 300 220" preserveAspectRatio="none"><path d="M0 0h300v220H0z" fill="${place.sky}"/><path d="M0 170h300v50H0z" fill="${place.ground}"/>${place.back ?? ''}</svg>` }),
    prop, hero, over,
    place.water && h('div.idea-water', { html: '<svg viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 14Q18 0 37 14t38 0 37 0 38 0 37 0 38 0 37 0 38 0v50H0z" fill="#2f86c9"/></svg>' }));
  let shown = '';
  return {
    el,
    /** Without a result, the danger is still there. */
    show(result: Result | undefined, ending: number, danger: boolean) {
      const key = result ? `${result}${ending}` : danger ? 'danger' : 'calm';
      if (key === shown) return;
      shown = key;
      const act = result && result !== 'win' ? ENDINGS[kind].accidents[ending][0] : undefined;
      el.dataset.state = result === 'win' ? 'saved' : act ? 'accident' : danger ? 'danger' : 'calm';
      el.dataset.act = act ?? '';
      hero.dataset.mood = result === 'win' ? 'happy' : act ? 'sad' : danger ? 'panic' : 'idle';
      if (act === 'eaten') prop.innerHTML = `<svg viewBox="-60 -60 120 120">${IDEA[place.eater ?? 'bear']}</svg>`;
      else if (act === 'hugged') prop.innerHTML = `<svg viewBox="-60 -60 120 120">${IDEA.bear}</svg>`;
      const drawing = act === 'covered' ? goo(place.goo ?? PAPER) : act && OVER[act];
      over.innerHTML = drawing ? `<svg viewBox="-60 -60 120 120">${drawing}</svg>` : result === 'win' ? `<svg viewBox="-60 -60 120 120"><g transform="translate(40 -44) scale(.9)">${IDEA.star}</g><g fill="${MINT}"><circle cx="-46" cy="-40" r="6"/><circle cx="-54" cy="6" r="4"/></g></svg>` : '';
    },
  };
}

export const endingText = (kind: MinigameId, result: Result, ending: number) =>
  result === 'win' ? ENDINGS[kind].saved[ending] : ENDINGS[kind].accidents[ending][1];
