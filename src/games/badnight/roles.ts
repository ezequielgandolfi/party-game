/** In the order in which they act at night. The last three sleep. */
export const ROLES = ['wolf', 'fan', 'twin', 'neighbour', 'pickpocket', 'postman', 'sleepwalker', 'baker', 'constable', 'shepherd', 'tourist', 'farmer'] as const;
export type Role = (typeof ROLES)[number];
export type Side = 'village' | 'wolves' | 'tourist';

export interface RoleInfo {
  name: string;
  side: Side;
  /** What it does, for the TV and for the list on the phone. */
  power: string;
  /** What the owner of the card reads before the night. */
  card: string;
}

export const ROLE: Record<Role, RoleInfo> = {
  wolf: { name: 'Werewolf', side: 'wolves', power: 'Meets the others. If alone, sees 1 middle card.', card: 'You ate the sheep. At night you meet the other werewolf, if there is one.' },
  fan: { name: 'Wolf Fan', side: 'wolves', power: 'Knows the werewolves, and helps them.', card: 'You adore werewolves. At night you find out who they are. Help them!' },
  twin: { name: 'Twin', side: 'village', power: 'Knows who the other twin is.', card: 'At night you find out who your twin is. You can trust each other. Probably.' },
  neighbour: { name: 'Neighbour', side: 'village', power: 'Looks at the card of 1 player, or at 2 in the middle.', card: 'You own binoculars. At night you look at the card of 1 player, or at 2 in the middle.' },
  pickpocket: { name: 'Pickpocket', side: 'village', power: 'Swaps cards with a player, and sees the new one.', card: 'At night you swap your card with a player. You are whatever you steal!' },
  postman: { name: 'Postman', side: 'village', power: 'Swaps the cards of 2 other players.', card: 'You mix everything up. At night you swap the cards of 2 others, without looking.' },
  sleepwalker: { name: 'Sleepwalker', side: 'village', power: 'Swaps cards with the middle, without looking.', card: 'At night you swap your card for one in the middle. You will not know what you are!' },
  baker: { name: 'Baker', side: 'village', power: 'Gets up early, and sees their own card again.', card: 'You get up before everybody else, and see whether your card has changed.' },
  constable: { name: 'Constable', side: 'village', power: 'Finds out if the card of 1 player was swapped.', card: 'At night you check 1 player, and find out whether their card was swapped.' },
  shepherd: { name: 'Shepherd', side: 'village', power: 'Thrown out? Then so is whoever they voted for.', card: 'You sleep. But if you are thrown out, your dog also throws out whoever you voted for.' },
  tourist: { name: 'Tourist', side: 'tourist', power: 'Hates it here. Only wins by being thrown out.', card: 'You hate this village, and want to go home. Make them throw you out!' },
  farmer: { name: 'Farmer', side: 'village', power: 'Grows turnips. That is all.', card: 'You grow turnips, and you sleep well. Find the werewolves tomorrow.' },
};

export const GOAL: Record<Side, string> = {
  village: 'You win if a werewolf is thrown out.',
  wolves: 'You win if no werewolf is thrown out.',
  tourist: 'You win only if you are thrown out.',
};

const LETTERS: Record<string, Role> = {
  W: 'wolf', F: 'fan', T: 'twin', N: 'neighbour', P: 'pickpocket', M: 'postman', S: 'sleepwalker', B: 'baker', C: 'constable', H: 'shepherd', L: 'tourist', V: 'farmer',
};
const HARDER = 'FTCHL';

/** The cards of a night: one per player, and three for the middle. Balanced with a simulation. */
const SETS: Record<number, string[]> = {
  3: ['WWNPMV', 'WWNPSB', 'WWNMBC', 'WWPMSB', 'WWNPMC', 'WWTTPM', 'WWNPLM', 'WWNPMH'],
  4: ['WWNPMSB', 'WWFNPMV', 'WWNPMBC', 'WWFTTPM', 'WWNPMBL', 'WWFNPSH', 'WWFNPMB'],
  5: ['WWNPMSBV', 'WWFNPMBC', 'WWFTTPMB', 'WWNPMSBL', 'WWFNPBCH', 'WWFTTNBC', 'WWFTTNPM'],
  6: ['WWFNPMSBV', 'WWFTTNPMB', 'WWNPMSBCL', 'WWFNPMBCH', 'WWFTTNPSC', 'WWFNPMSBL'],
  7: ['WWFNPMSBCV', 'WWFTTNPMBC', 'WWNPMSBCLV', 'WWFTTNPMCH', 'WWTTNPMSBL'],
  8: ['WWFTTNPMBCV', 'WWFNPMSBCLV', 'WWFTTNPMBCH', 'WWTTNPMSBCL', 'WWFNPMSBCHV'],
  9: ['WWFTTNPMSBCV', 'WWWTTNPMBCHV', 'WWFTTNPMBCLV', 'WWFTTNPMSBCH', 'WWWTTNPMSBCV'],
  10: ['WWFTTNPMSBCVV', 'WWWTTNPMSBCHV', 'WWFTTNPMSBCLV', 'WWFTTNPMSBCHV', 'WWWTTNPMBCHVV'],
};

export interface CardSet {
  id: string;
  roles: Role[];
  /** How many of its roles are harder to understand, to start with the easiest set. */
  hard: number;
}

export const setsFor = (players: number): CardSet[] => SETS[players].map((letters) => {
  const roles = [...letters].map((l) => LETTERS[l]).sort((a, b) => ROLES.indexOf(a) - ROLES.indexOf(b));
  return { id: `${players}${letters}`, roles, hard: new Set([...letters].filter((l) => HARDER.includes(l))).size };
});
