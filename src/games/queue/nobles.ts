export type Group = 'royal' | 'office' | 'guard' | 'kitchen' | 'couple' | 'beloved' | 'fool';

export const COUPLE_BONUS = 5;
export const KITCHEN_SET = 3;
export const KITCHEN_BONUS = 4;

export const GROUPS: Record<Group, { label: string; tone: string; rule: string }> = {
  royal: { label: 'Royals', tone: '#c79bf2', rule: 'Royals are simply worth a lot.' },
  office: { label: 'Officials', tone: '#8cc8ff', rule: 'Officials are worth what it says.' },
  guard: { label: 'Guards', tone: '#c3ccd6', rule: 'Guards like company: 1, 4, 9 or 16 points for 1, 2, 3 or 4.' },
  kitchen: { label: 'Kitchen', tone: '#ffb35c', rule: `Kitchen staff: 1 point each, and ${KITCHEN_BONUS} more for every ${KITCHEN_SET}.` },
  couple: { label: 'Couples', tone: '#ff9dba', rule: `Couples: 1 point each, and ${COUPLE_BONUS} more for both.` },
  beloved: { label: 'Beloved', tone: '#8fdc9a', rule: 'The people love this one. You lose points.' },
  fool: { label: 'Clowns', tone: '#ffe066', rule: 'Clowns cost 2 points, but you give them to somebody else.' },
};
export const GROUP_ORDER = Object.keys(GROUPS) as Group[];

export interface Noble {
  id: string;
  name: string;
  group: Group;
  points: number;
  /** The id of the other half. */
  partner?: string;
  /** Brings an extra card. */
  card?: boolean;
  /** Hat, hair, its colour, moustache or beard, eyes, mouth, skin and coat. Drawn in `src/client/lib/queue.ts`. */
  look: string;
  /** What Norbert says when the head comes off. */
  lines: [string, string];
}

const list: Noble[] = [
  { id: 'king', name: 'King Wobbly the Third', group: 'royal', points: 5, look: 'crown curls w curl snob pout a #7a3b8f', lines: ['The king has lost his head. He had not used it for years.', 'Long live the king. Well. That was the plan.'] },
  { id: 'attic', name: 'Empress of the Attic', group: 'royal', points: 5, look: 'tiara tower g spot wide open e #4b3b8f', lines: ['The Empress ruled two boxes and a broken chair.', 'The attic is a republic now.'] },
  { id: 'twin', name: 'The King\'s Wrong Twin', group: 'royal', points: 5, look: 'crown curls w curl side smirk a #2f8f7a', lines: ['Was that the king or the twin? We will know at dinner.', 'He always said he was the other one. Now he is half of the other one.'] },
  { id: 'inlaw', name: 'Queen Mother-in-Law', group: 'royal', points: 4, look: 'tiara tower w spot snob frown b #a83260', lines: ['She has notes about how that was done.', 'She said the blade was dusty. She was right.'] },
  { id: 'almost', name: 'Prince Almost', group: 'royal', points: 4, look: 'feather long y thin wide smile a #3d6fd1', lines: ['He was almost king. He almost ducked, too.', 'Prince Almost. Now Prince Mostly.'] },
  { id: 'tantrum', name: 'Princess Tantrum', group: 'royal', points: 4, look: 'tiara long r none angry teeth e #e0589a', lines: ['The princess is still screaming. That is quite a talent.', 'She wanted a pony. She got a basket.'] },
  { id: 'spare', name: 'The Spare Prince', group: 'royal', points: 3, look: 'none mop b none side pout c #5a4fb3', lines: ['They kept a spare. They did not keep him very well.', 'He waited all his life to be first. Congratulations.'] },
  { id: 'nothing', name: 'Archduke of Nothing', group: 'royal', points: 3, look: 'bicorne curls w goatee monocle flat a #394a6b', lines: ['He owned nothing, and now he has even less.', 'A great title, and a very small country.'] },
  { id: 'gravy', name: 'Grand Duke Gravy', group: 'royal', points: 3, look: 'crown side b walrus sleepy smile b #8a4a1f', lines: ['The Grand Duke has a stain on his collar. It really is gravy.', 'He asked for a last meal. We ran out of plates.'] },
  { id: 'vinegar', name: 'Great-Aunt Vinegar', group: 'royal', points: 3, look: 'bonnet bun g spot glasses frown e #5b6b2f', lines: ['Not one birthday present in forty years. I kept a list.', 'Great-Aunt Vinegar looks exactly as cross as before.'] },
  { id: 'lookatme', name: 'Lady Look-at-Me', group: 'royal', points: 2, look: 'ship bob p spot snob smirk a #d1486b', lines: ['She has a ship in her hair. It has just gone down.', 'Everybody looked. She must be delighted.'] },
  { id: 'burp', name: 'Little Duke Burp', group: 'royal', points: 2, look: 'crown none y none wide open e #6fb0e0', lines: ['He was a duke at the age of two. It did not improve him.', 'Do not worry. Dukes grow back.'] },

  { id: 'tax', name: 'The Tax Collector', group: 'office', points: 4, look: 'top side k thin angry smirk b #2e3d52', lines: ['The tax collector takes a third of everything. We took an eighth of him.', 'Nobody in the crowd is crying. I checked twice.'] },
  { id: 'judge', name: 'Judge Snooze', group: 'office', points: 3, look: 'none curls w none closed flat b #3a2f4d', lines: ['He slept through his own sentence.', 'The judge has not noticed. Nobody tell him.'] },
  { id: 'mondays', name: 'Minister of Mondays', group: 'office', points: 3, look: 'bicorne bob k none sleepy frown d #4d5f7a', lines: ['The minister invented Mondays. This is called justice.', 'Next week starts on a Tuesday.'] },
  { id: 'dentist', name: 'The Royal Dentist', group: 'office', points: 3, look: 'none mop r goatee glasses teeth a #4fa3a0', lines: ['This will not hurt a bit. That is what he always said.', 'Open wide. Oh. Too wide.'] },
  { id: 'stairs', name: 'Minister of Stairs', group: 'office', points: 2, look: 'top curls w none snob flat c #6b5a8a', lines: ['The Minister of Stairs has gone down in the world.', 'Up, down, up, down. This time only down.'] },
  { id: 'spoons', name: 'Keeper of the Spoons', group: 'office', points: 2, look: 'none side g walrus monocle pout e #7a6a3a', lines: ['There were three hundred spoons. Now nobody is counting.', 'He guarded the spoons. Who guarded him? Exactly.'] },
  { id: 'ham', name: 'Ambassador of Ham', group: 'office', points: 2, look: 'feather bob b curl side smile a #c26a78', lines: ['The land of Ham will write us a very angry letter.', 'A diplomat to the end. This was the end.'] },
  { id: 'paperwork', name: 'Head of Paperwork', group: 'office', points: 2, look: 'none bun k none glasses flat c #5a6a7a', lines: ['The Head of Paperwork is now only the first half of that.', 'Please fill in form nine: loss of head.'] },
  { id: 'hats', name: 'Minister of Hats', group: 'office', points: 2, look: 'top bob r none wide open d #8f3f6f', lines: ['A lovely hat. It comes with something inside.', 'No more hats for the minister. There is a technical problem.'] },
  { id: 'fog', name: 'Minister of Fog', group: 'office', points: 1, look: 'nightcap long g beard sleepy flat e #7f8f9f', lines: ['Nobody ever knew what he did. It was foggy.', 'The Minister of Fog has cleared up at last.'] },
  { id: 'queues', name: 'Master of Queues', group: 'office', points: 1, look: 'bicorne side b thin angry frown b #3f6f5f', lines: ['The Master of Queues died as he lived. Next in line.', 'He insisted on standing in the right order. Good man.'] },
  { id: 'librarian', name: 'Royal Librarian', group: 'office', points: 1, card: true, look: 'none bun g spot glasses pout b #6f4f2f', lines: ['Shh. Even the blade was quiet for the librarian.', 'She had a card in her sleeve. It is yours now. Bring it back on time.'] },
  { id: 'messenger', name: 'Royal Messenger', group: 'office', points: 1, card: true, look: 'cap mop y none wide smile c #3f7fbf', lines: ['There was a message in his pocket. It says, duck.', 'Do not blame the messenger. Oh. Too late.'] },

  { id: 'left', name: 'Guard Left', group: 'guard', points: 1, look: 'bear none k none side flat a #c23b3b', lines: ['Guard Left has left.', 'He stood still for thirty years, and he is not going to stop now.'] },
  { id: 'right', name: 'Guard Right', group: 'guard', points: 1, look: 'bear none k none side flat d #c23b3b', lines: ['Guard Right. Wrong place, though.', 'Somebody has to tell Guard Left.'] },
  { id: 'captain', name: 'Captain Moustache', group: 'guard', points: 1, look: 'helmet none b walrus angry flat b #b03030', lines: ['The moustache is fine. Everybody can relax.', 'The captain goes down. The moustache stays up.'] },
  { id: 'nap', name: 'Sergeant Nap', group: 'guard', points: 1, look: 'bear none k thin closed flat c #c23b3b', lines: ['Sergeant Nap missed the whole thing. As usual.', 'Asleep on duty, and asleep in the basket.'] },
  { id: 'crumb', name: 'Corporal Crumb', group: 'guard', points: 1, look: 'helmet none r goatee wide smile a #b03030', lines: ['There is half a sandwich under that helmet.', 'Corporal Crumb. Not much left of him, but it is crunchy.'] },
  { id: 'whisper', name: 'Private Whisper', group: 'guard', points: 1, look: 'bear none k none wide pout e #c23b3b', lines: ['Private Whisper said something. Nobody heard it. It was probably, help.', 'He shouted as loudly as he could. What a pity.'] },

  { id: 'cook', name: 'The Royal Cook', group: 'kitchen', points: 1, look: 'chef side b curl angry teeth b #e8e2d0', lines: ['Too many cooks. One fewer.', 'He burned the soup, every day, on purpose. I have tasted worse. No, I have not.'] },
  { id: 'taster', name: 'The Soup Taster', group: 'kitchen', points: 1, look: 'none mop k none sleepy pout c #d98f4a', lines: ['Sixteen years without a poisoned soup. And then this.', 'Something was wrong with the soup. He was wrong about everything else.'] },
  { id: 'cake', name: 'Cake Inspector', group: 'kitchen', points: 1, look: 'party bob p spot glasses smile a #e59ab5', lines: ['She inspected every cake in the kingdom. None survived.', 'Let them inspect cake.'] },
  { id: 'pastry', name: 'The Pastry Baron', group: 'kitchen', points: 1, look: 'chef curls w walrus snob smirk e #caa25f', lines: ['A baron made of butter and pride.', 'He was very flaky at the end.'] },
  { id: 'cheese', name: 'Keeper of the Cheese', group: 'kitchen', points: 1, look: 'nightcap side y none side open b #d9b23c', lines: ['The cheese smells better already.', 'He had more holes in his story than in his cheese.'] },
  { id: 'butter', name: 'The Butter Countess', group: 'kitchen', points: 1, look: 'bonnet bun y spot snob smile d #e0c060', lines: ['She slipped away. Naturally.', 'The Butter Countess. Spread too thin.'] },
  { id: 'pickle', name: 'The Pickle Page', group: 'kitchen', points: 1, look: 'cap mop r none cross frown a #6f9f4a', lines: ['He was in a pickle for most of his life.', 'Sour to the last bite.'] },

  { id: 'duke', name: 'Duke of Marmalade', group: 'couple', points: 1, partner: 'duchess', look: 'top curls w curl wide smile b #e07a2f', lines: ['The Duke of Marmalade. A sticky end.', 'The duke asks for his wife. How sweet. How orange.'] },
  { id: 'duchess', name: 'Duchess of Marmalade', group: 'couple', points: 1, partner: 'duke', look: 'flower tower y spot snob smirk e #e8903a', lines: ['The duchess hopes that her husband was not told about this.', 'Marmalade, with bits in it.'] },
  { id: 'sigh', name: 'Count Sigh', group: 'couple', points: 1, partner: 'sighess', look: 'none long k thin sleepy frown e #4a4a6a', lines: ['He wrote a poem for this moment. We are not going to hear it.', 'Count Sigh. That was his last one. No, there is another.'] },
  { id: 'sighess', name: 'Countess Sigh', group: 'couple', points: 1, partner: 'sigh', look: 'flower long k none side pout d #6a4a7a', lines: ['The countess was tired of everything. We have helped.', 'She sighed, and the wind moved the blade. Tragic.'] },
  { id: 'boom', name: 'Baron von Boom', group: 'couple', points: 1, partner: 'boomess', look: 'helmet none r walrus cross teeth a #5f6f4a', lines: ['Baron von Boom. More of a thud, in the end.', 'He loved cannons, and loud goodbyes.'] },
  { id: 'boomess', name: 'Baroness von Boom', group: 'couple', points: 1, partner: 'boom', look: 'feather bob r spot angry teeth c #7f5f3a', lines: ['The baroness blew up two castles and one marriage.', 'She is shouting for more gunpowder. From the basket.'] },
  { id: 'snore', name: 'Sir Snore', group: 'couple', points: 1, partner: 'earplugs', look: 'nightcap side g beard closed open b #5a7fae', lines: ['Finally, a quiet night in the castle.', 'Sir Snore still snores. That should not be possible.'] },
  { id: 'earplugs', name: 'Lady Earplugs', group: 'couple', points: 1, partner: 'snore', look: 'bonnet bun b none closed smile a #8fa8d0', lines: ['Lady Earplugs did not hear us call her name. Three times.', 'She slept badly for twenty years. Sweet dreams.'] },

  { id: 'biscuit', name: 'Grandma Biscuit', group: 'beloved', points: -3, look: 'bonnet bun w none glasses smile e #9fb86f', lines: ['Grandma Biscuit. She baked something for you this morning. Monster.', 'The whole square is booing. The biscuits were still warm.'] },
  { id: 'kittens', name: 'Rescuer of Kittens', group: 'beloved', points: -3, look: 'beret mop b none wide smile c #5fae8a', lines: ['Forty kittens are looking at you. In silence.', 'Who is going to feed them now? You? I doubt it.'] },
  { id: 'nurse', name: 'Kind Nurse Posy', group: 'beloved', points: -2, look: 'nurse bun r none wide smile a #8fc6d8', lines: ['She offered the executioner a plaster. And this is her reward.', 'Nurse Posy says that it is fine. It is not fine.'] },
  { id: 'teacher', name: 'Old Teacher Twig', group: 'beloved', points: -2, look: 'none side w goatee glasses smile b #7f9f5f', lines: ['He taught half of this crowd to read. The angry half.', 'Teacher Twig is not cross. He is disappointed.'] },
  { id: 'soup', name: 'The Free Soup Lady', group: 'beloved', points: -2, look: 'flower bob g none closed smile d #b0a05f', lines: ['No more free soup. I hope that you are proud.', 'She fed the poor. You have fed the basket.'] },
  { id: 'puppets', name: 'The Puppet Man', group: 'beloved', points: -1, look: 'party mop k curl wide open b #af7f4f', lines: ['Six puppets have just lost their father.', 'The children are asking questions. You can answer them.'] },
  { id: 'post', name: 'Brave Postwoman', group: 'beloved', points: -1, look: 'cap long b none side smile d #4f8fae', lines: ['Rain, snow, dogs. She survived everything except you.', 'All the post will be late. Forever.'] },
  { id: 'lullaby', name: 'Singer of Lullabies', group: 'beloved', points: -1, look: 'flower long y spot closed open e #a88fd0', lines: ['Every baby in the kingdom has just woken up.', 'She is still singing. Now it is a bit eerie.'] },

  { id: 'bobo', name: 'Clown Bobo', group: 'fool', points: -2, look: 'party mop r clown cross smile e #ff8f3f', lines: ['A clown. The nose fell off first.', 'He honked. I will not forget that sound.'] },
  { id: 'jingles', name: 'Jester Jingles', group: 'fool', points: -2, look: 'jester none k clown wide smirk a #3fa87f', lines: ['Even the basket is jingling now.', 'His best joke was rather short. So is he.'] },
  { id: 'mime', name: 'The Mime', group: 'fool', points: -2, look: 'beret bob k clown wide pout e #2e2e3e', lines: ['The mime said nothing. For once, that was appreciated.', 'He pretended there was a wall. There was no wall.'] },
  { id: 'oops', name: 'Magician Oops', group: 'fool', points: -2, look: 'top long k clown side open c #5f3f9f', lines: ['He said that he could put it back. We are waiting.', 'For his last trick, he disappeared. From the neck up.'] },
];

export const NOBLES: Record<string, Noble> = {};
for (const noble of list) NOBLES[noble.id] = noble;
export const ALL_NOBLES: readonly Noble[] = list;

export interface Head {
  id: string;
  /** Points from a card. */
  extra?: number;
}

export interface Tally {
  group: Group;
  count: number;
  points: number;
}

/** The points of a basket, group by group. */
export function tally(heads: readonly Head[]): Tally[] {
  return GROUP_ORDER.map((group) => {
    const own = heads.filter((head) => NOBLES[head.id].group === group);
    const count = own.length;
    let points = group === 'guard' ? count * count : own.reduce((sum, { id }) => sum + NOBLES[id].points, 0);
    if (group === 'kitchen') points += KITCHEN_BONUS * Math.floor(count / KITCHEN_SET);
    if (group === 'couple') points += (COUPLE_BONUS * own.filter(({ id }) => own.some((o) => o.id === NOBLES[id].partner)).length) / 2;
    return { group, count, points: points + own.reduce((sum, { extra = 0 }) => sum + extra, 0) };
  }).filter(({ count }) => count);
}

export const scoreOf = (heads: readonly Head[]) => tally(heads).reduce((sum, { points }) => sum + points, 0);

/** What one more head would change. */
export const worth = (heads: readonly Head[], head: Head) => scoreOf([...heads, head]) - scoreOf(heads);

export const signed = (points: number) => (points > 0 ? `+${points}` : String(points));
