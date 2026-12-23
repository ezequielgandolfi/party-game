export interface RoomQuestion {
  id: string;
  text: string;
}

const RAW = `
Have you ever pretended to be asleep?
Have you ever eaten something that fell on the floor?
Have you ever waved back at somebody who was not waving at you?
Have you ever blamed a pet or another person for something that you did?
Have you ever talked to a plant?
Have you ever laughed so much that a drink came out of your nose?
Have you ever walked into a glass door?
Have you ever put salt in something instead of sugar?
Have you ever got lost inside a shop?
Have you ever fallen off a chair?
Have you ever worn two different socks on purpose?
Have you ever read a whole book in one day?
Have you ever hidden food so that nobody else could eat it?
Have you ever forgotten the name of somebody while you were talking to them?
Have you ever gone the whole day with your clothes inside out?
Have you ever slept in a tent?
Have you ever ridden a horse?
Have you ever been on a boat at night?
Have you ever milked a cow or a goat?
Have you ever seen a shooting star?
Have you ever built a hut out of blankets or branches?
Have you ever won a trophy or a medal?
Have you ever sung on a stage?
Have you ever broken something and told nobody?
Have you ever eaten a whole pizza alone?
Have you ever tried to lick your own elbow?
Have you ever cut your own hair?
Have you ever called a teacher or a boss by the wrong name?
Have you ever fallen asleep in a cinema?
Have you ever eaten dog or cat food, even a tiny bit?
Have you ever written a letter by hand and sent it?
Have you ever stayed awake for a whole night?
Have you ever climbed a tree and been afraid to come down?
Have you ever said "you too" when it made no sense?
Have you ever been stung by a bee or a wasp?
Have you ever made a snowman that was taller than you?
Have you ever had a conversation with a stranger's dog?
Have you ever opened the fridge, looked inside and closed it with nothing in your hand?
Have you ever looked for something that you were already holding?
Have you ever pressed every button in a lift?
Have you ever thrown away something that you needed later?
Have you ever learned a dance from a video?
Have you ever worn pyjamas outside the house?
Have you ever tasted snow?
Have you ever given away a present that somebody gave you?
Have you ever locked yourself out of the house?
Have you ever pretended to like food to be polite?
Have you ever burned toast so badly that it was black?
Have you ever been to an island?
Have you ever flown a kite?
Have you ever dropped an ice cream before you could finish it?
Have you ever jumped into water with all your clothes on?
Have you ever kept a secret for longer than a year?
Have you ever tried to stay in bed all day?
Have you ever practised a conversation in front of a mirror?
Have you ever peeked at a present before you were allowed to?
Have you ever taken the wrong bag or coat home?
Have you ever told a joke that nobody laughed at?
Have you ever given a name to a car, a bike or a machine?
Have you ever said that you were on your way when you had not left yet?
Can you whistle a tune?
Can you roll your tongue into a tube?
Can you wiggle your ears?
Can you do a cartwheel?
Can you juggle three things?
Can you stand on one leg for a whole minute with your eyes closed?
Can you say the alphabet backwards?
Can you play a song on an instrument?
Can you raise only one eyebrow?
Can you touch your toes without bending your knees?
Can you cook a dinner without a recipe?
Can you name all the planets in our Solar System?
Can you swim under water with your eyes open?
Can you say "thank you" in five languages?
Can you snap your fingers with both hands?
Do you sing in the shower?
Do you talk to yourself when you are alone?
Do you dip your chips into something sweet?
Do you eat the best thing on the plate last?
Do you sleep with a cuddly toy, or did you until not so long ago?
Do you check under the bed or behind the door, just in case?
Do you read the last page of a book first?
Do you like the smell of petrol?
Do you know your own phone number by heart?
Do you put milk in the bowl before the cereal?
Do you have a lucky number?
Do you like getting up early?
Do you sleep with one foot outside the blanket?
Do you count stairs when you climb them?
Do you say hello to cats in the street?
Do you like olives?
Do you like black liquorice?
Do you avoid stepping on the lines between paving stones?
Do you still have your first cuddly toy somewhere?
Do you laugh at your own jokes?
Do you skip the instructions and just start?
Do you think that you are a good singer?
Do you think that you would survive a week on a desert island?
Do you think that aliens exist?
Do you think that you snore?
Do you think that you will win this game?
Do you think that you are the funniest person in this room?
Would you eat a fried insect for a small prize?
Would you spend a night alone in a museum?
Would you go to Mars, if you could come back after two years?
Would you jump out of an aeroplane with a parachute?
Would you swap lives with somebody in this room for one day?
Would you give up chocolate for a year to win a bicycle?
Would you hold a big hairy spider in your hand?
Would you like to know what your pet, or a pet you know, thinks of you?
Would you live in a tree house for a month?
Would you wear a clown costume to work or school for a day?
Would you let somebody in this room choose your next haircut?
Would you rather be too hot than too cold?
Is there something under your bed that should not be there?
Is your room tidy at this very moment?
Did you eat something sweet today?
Did you make your bed this morning?
Did you want to play a different game tonight?
Are you wearing something with a hole in it right now?
Are you afraid of the dark, at least a little?
Are you usually late?
`;

export const ROOM: RoomQuestion[] = RAW.trim().split('\n').map((text) => ({ id: text, text }));
