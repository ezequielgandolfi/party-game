const list = (prefix: string, text: string) => text.trim().split('\n').map((line, i) => ({ id: `${prefix}${i}`, text: line.trim() }));

/** Everybody answers one at night with a face, and the village hears the result. New ones go at the end, because the ids are line numbers. */
export const GOSSIP = list('q', `
Who snores the loudest?
Who would sell the village for a sandwich?
Who talks to the sheep when nobody is looking?
Who has not washed since harvest?
Who would hide in a barrel first?
Who laughs at funerals?
Who still owes everybody money?
Who would run away and forget the children?
Who sleeps with the light on?
Who secretly eats the candles?
Who would get lost on the way to the well?
Who blames the cat for everything?
Who would open the door to a stranger with fangs?
Who sings in the bath, badly?
Who would lose an argument with a goose?
Who reads other people's letters?
Who would trip over a sleeping cow?
Who has the strangest cellar?
Who would marry a scarecrow by mistake?
Who takes the last piece of cake and says nothing?
Who would scream at a small spider?
Who pretends to be ill on washing day?
Who would lend out a broken ladder?
Who hides vegetables under the plate?
Who would set the kitchen on fire making tea?
Who has a secret second breakfast?
Who would be a terrible mayor?
Who would be a surprisingly good mayor?
Who would fall asleep on guard duty?
Who would be the first to panic in the fog?
Who tells the same story every winter?
Who would try to pet a wolf?
Who has the most suspicious shoes?
Who would get stuck in a chimney?
Who smells faintly of onions?
Who would sell a sick horse to a friend?
Who would come back for the snacks?
Who waves at people and then hides?
Who would win a staring contest with an owl?
Who is always late, even for breakfast?
Who would wear the same socks until spring?
Who would faint at the sight of a turnip shaped like a face?
Who would eat something off the ground?
Who has probably buried something in the garden?
Who would get chased by the ducks?
Who would confess to something they did not do?
Who would never confess, even with jam on their face?
Who borrows things forever?
Who would believe in a haunted wheelbarrow?
Who would be the last to notice a flood?
Who snores in church?
Who would argue with a signpost?
Who would keep a wolf as a pet?
Who would give a pig a birthday party?
Who takes the biggest umbrella and shares it with nobody?
Who has the worst hiding places?
Who would pay a witch for better hair?
Who would drop the baby to save the cheese?
Who gossips the most?
Who would get arrested in their pyjamas?
Who would start a fight over a bucket?
Who would steal a chicken and return it out of guilt?
Who would sleep through an earthquake?
Who is scared of their own shadow?
Who would ask a ghost to be quiet?
Who puts the empty milk jug back?
Who would survive longest in the forest?
Who would not survive one hour in the forest?
Who would be eaten first?
Who would apologise to a door?
Who sneezes like an explosion?
Who would forget their own wedding?
Who would read a map upside down?
Who would follow a trail of biscuits anywhere?
Who has a laugh that frightens the horses?
Who would buy a bridge from a stranger?
Who would try to teach a sheep to dance?
Who would tell the wolf where everybody lives?
Who has the messiest bed?
Who would miss the last cart home?
Who would eat the soup and complain about it?
Who gives the worst haircuts?
Who would be friends with the werewolf?
Who would write a rude letter to the moon?
Who would knit a jumper for a tree?
Who kicks other people out of bed?
Who would hide behind the smallest person?
Who would put a price on the last biscuit?
Who would wear a curtain and call it a dress?
Who would walk into a glass door, if we had one?
Who says five minutes and means an hour?
Who would keep the reward for themselves?
Who would try to milk a bull?
Who has never once closed the gate?
Who would sit on the evidence?
Who whispers so loudly that everybody hears it?
Who would bring a spoon to a sword fight?
Who would cry over a dead beetle?
Who would dance on the table after one cider?
Who looks the most innocent, and is not?
`);

/** The sheep that is gone in the morning, and what is left of it. Said by Norbert. */
export const SHEEP = list('s', `
Baarbara
Lambert
Woolma
Sir Fluffington
Ewenice
Dolores
Meryl Sheep
Ramona
Baarnaby
Old Knitwear
Princess Mutton
Cardigan
Woolly Nelson
Agnes
Napoleon
The Big One
Ewegenia
Pullover
Doctor Hoof
Clover
Baaron Von Wool
Mrs Pudding
Gerald
Ewe Too
Rug
Lady Chops
Baaxter
Cotton Eye Jo
Nibbles
Woolbur
Marshmallow
Ewelia
Colonel Curly
Mildred
Left Sock
Baathsheba
Shearlock
Trotters
Cloud
Wendy
Jumper
Lambourghini
Tax Collector
Stew
Ramses
Baab Marley
Blanket
Aunt Petunia
Number Seven
Ewegene
Snowball
Fleece Witherspoon
Bartholomew
Biscuit
Woolverine
Moth Food
Her Majesty
Baatman
Daisy
Kevin
`);

/** What somebody without a power dreams, after "You dreamt that". `{x}` is what they tapped. */
export const DREAMS = [
  '{x} was a very large turnip', '{x} was elected mayor of the ducks', '{x} sold you a bridge', '{x} ate the moon with a spoon', '{x} was your dentist', '{x} was chasing you with a sponge',
  '{x} was baked into a pie', '{x} married a scarecrow', '{x} was singing to the cows', '{x} floated away over the church', '{x} was made of cheese', '{x} stole all the left shoes',
  '{x} was teaching geese to read', '{x} fell down the well and liked it', '{x} was wearing your curtains', '{x} kept a tiny goat in a hat', '{x} was arguing with a chimney', '{x} was a bishop on a chessboard',
  '{x} had soup in every pocket', '{x} rode a pig into town', '{x} was hiding in your porridge', '{x} knew what you did last Tuesday', '{x} opened a hotel for moths', '{x} was knitting a new sheep',
];
