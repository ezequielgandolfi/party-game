import { normalize } from '../../server/text.ts';
import type { Secret } from './secrets.ts';

const words = (text: string) => text.split(/[;\n]/).map((w) => w.trim()).filter(Boolean);

/** Each name is a blank in the templates. Every word has to fit every template that uses its blank. */
export const BANKS: Record<string, string[]> = {
  adj: words(`big; tiny; soft; hard; wet; dry; hot; cold; loud; quiet; fast; slow; round; flat; long; sharp; sticky; smelly; hairy; bald; old; new; expensive; cheap
    dangerous; harmless; beautiful; ugly; funny; serious; sweet; salty; heavy; light; bright; dark; clean; dirty; boring; exciting; scary; cute; clever; stupid; friendly; angry
    lazy; useful; useless; magical; real; alive; delicious; invisible; wobbly; shiny; noisy; empty; full; hungry; famous; lonely; electric; natural; fragile; strong; crunchy; slippery`),
  color: words('red; blue; green; yellow; white; black; brown; pink; orange; grey; purple; gold; silver; colourful; see-through; stripy'),
  thing: words(`a potato; a sock; a cow; a car; a bus; a house; a mountain; a cat; a dog; a grandmother; a baby; a sausage; a football; a chair; a bed; a hat; a shoe; a knife
    a needle; a balloon; a rock; a cloud; a tree; a flower; a boat; a plane; a bucket; a box; a mouse; a horse; a bird; a snake; a fish; a sheep; a pig; a duck; a computer; a hammer
    a guitar; a drum; a trumpet; a pencil; a book; a cup of tea; an ice cube; a tomato; a pea; a bag of sand; a ball; a stick; a wheel; a door; a window; a wall; a tunnel; a ladder
    a rope; a towel; a jacket; a jar of jam; a slice of ham; a glass of milk; a fire; a river; a snowball; a party; a nap; a wedding; a king; a thief; a hero; a teenager; a monster; a machine
    a toy; a tooth; a nose; a foot; a beard; a wig; a bone; a feather; a mushroom; a bean; a cookie; a blender; a fart; a sneeze; a hug`),
  who: words(`children; babies; grandmothers; pirates; teachers; dogs; cats; birds; fish; mice; tourists; kings; burglars; teenagers; parents; doctors; cowboys; ghosts; robots; aliens
    giants; bees; monkeys; football fans; rich people; tired people; hungry people; brave people; lazy people; sailors; farmers; neighbours; everybody; nobody`),
  place: words(`in the kitchen; in the bathroom; in the bedroom; in the garden; at school; at the beach; in the sea; under water; in the sky; in space; underground; in the forest; on a farm
    in a city; on the road; on a mountain; in the snow; in the jungle; in a book; on a plate; in a pocket; on your head; on your feet; in your mouth; under the bed; in a box; on the wall
    at a party; in hot countries; in cold countries; in a shop; in films; in dreams; on the floor; in the dark; far away; everywhere`),
  verb: words(`eat; drink; throw; kick; hold; open; close; ride; wear; wash; hear; smell; touch; buy; sell; hide; break; fix; climb; push; pull; cut; cook; feed; hug; kiss
    draw; follow; catch; lose; find; steal; share; fold; burn; freeze; fill; paint; wrap; watch; wake; bite; sit on; sleep in; run away from; talk to; laugh at; pay for`),
  when: words(`at night; in the morning; in summer; in winter; at Christmas; on Mondays; on holiday; every day; once a year; once in a lifetime; after dinner; before bed; when it rains
    when it is hot; when you are hungry; when you are tired; when you are ill; when you are late; when you are bored; when you are old; long ago; in the future; for hours; by accident`),
  part: words(`legs; wings; teeth; eyes; ears; a tail; a nose; wheels; buttons; a door; windows; hair; feathers; a roof; an engine; a handle; a hole; water inside; people inside; a face; arms
    a lid; stripes; spots; a hat; a battery; sugar; seeds; corners; a smell; a big mouth; a long neck; a bell; pages; rules; a boss; a uniform; friends`),
  stuff: words(`metal; wood; plastic; glass; paper; water; air; meat; sugar; milk; stone; ice; sand; fur; wool; fire; light; bones; skin; rubber; chocolate; slime; dust; love; noise; magic
    rubbish; flour; fabric; pure evil`),
  feel: words(`happy; sad; scared; sleepy; hungry; angry; proud; sick; brave; bored; excited; dizzy; clean; cold; warm; surprised; embarrassed; calm; nervous; important; rich; confused
    itchy; free`),
};

export const TEMPLATES = words(`It is {adj}; It is not {adj}; It is {adj} and {adj}; It is {adj}, but also {adj}; It is mostly {color}; It is never {color}; It is bigger than {thing}
  It is smaller than {thing}; It looks like {thing}; It smells like {thing}; It sounds like {thing}; It moves like {thing}; It is like {thing}, but {adj}; It is like {thing} for {who}
  It is the opposite of {thing}; It goes well with {thing}; It costs as much as {thing}; It is worse than {thing}; It is faster than {thing}; It is {thing} plus {thing}
  You find it {place}; You never see it {place}; Imagine {thing} {place}; You need it {when}; It happens {when}; You do not want it {when}; You can {verb} it; You cannot {verb} it
  Please do not {verb} it; Many people {verb} it {when}; It is popular with {who}; It scares {who}; It helps {who}; It is not for {who}; It has {part}; It does not have {part}
  It is made of {stuff}; It is full of {stuff}; There is no {stuff} in it; It makes you {feel}; It never makes you {feel}; It makes {who} {feel}`);

export const PARTS = /\{(\w+)\}/g;
export const blanksOf = (template: string) => [...template.matchAll(PARTS)].map((m) => m[1]);

const long = (text: string) => normalize(text.replace(PARTS, ' ')).split(' ').filter((w) => w.length > 2);

/** Whether a tile would give the secret away, because they share a word or a part of one, such as "fire" in "firefighter". */
export function givesAway(tile: string, secret: Secret) {
  const taken = [secret.text, ...secret.also].flatMap(long);
  return long(tile).some((w) => taken.some((t) => t.includes(w) || w.includes(t)));
}
