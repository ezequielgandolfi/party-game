export interface Pair {
  id: string;
  left: string;
  right: string;
  /** Everyday words that a child can also judge. */
  easy: boolean;
}

const EASY = `
Cold|Hot; Small|Big; Slow|Fast; Quiet|Loud; Soft|Hard; Useless|Useful; Boring|Exciting; Ugly|Beautiful; Cheap|Expensive
Light|Heavy; Clean|Dirty; Dry|Wet; Safe|Dangerous; Sad|Happy; Easy to draw|Hard to draw; Bad smell|Lovely smell
Not scary|Terrifying; Bad pet|Great pet; Not funny|Hilarious; Unhealthy|Healthy; Bad for breakfast|Perfect breakfast
Common|Rare; Old|New; Weak|Strong; Smooth|Rough; Short|Tall; Straight|Curly; Dark|Bright; Lazy|Hard-working
Easy to carry|Hard to carry; Terrible gift|Amazing gift; Boring animal|Coolest animal; Silly|Serious; Fragile|Unbreakable
Sinks|Floats; Easy to catch|Hard to catch; Not sticky|Very sticky; Ordinary|Magical; Normal hat|Ridiculous hat
Boring job|Dream job; Worst pizza topping|Best pizza topping; Bad ice cream flavour|Best ice cream flavour
Never at school|Always at school; For children|For grown-ups; Easy to spell|Hard to spell; Bad weapon|Great weapon
Bad hiding place|Perfect hiding place; Not cuddly|Very cuddly; Lives on land|Lives in water; Quick to do|Takes forever
Rude|Polite; Bad superpower|Best superpower; Small animal|Huge animal; Harmless animal|Deadly animal; Mild|Spicy
Not sweet|Too sweet; Eaten cold|Eaten hot; Eaten with hands|Eaten with a fork; Messy to eat|Tidy to eat
Bad on a sandwich|Great on a sandwich; Snack|Whole meal; Cheap toy|Expensive toy; Indoor thing|Outdoor thing
Summer thing|Winter thing; Morning thing|Evening thing; Found at home|Found in space; Easy to break|Hard to break
Square|Round; Few legs|Many legs; Bald|Hairy; Can stay home without it|Never leave home without it; Weekday|Weekend
Easy trick|Impossible trick; Bad pillow|Good pillow; Nobody wants it|Everybody wants it; Calm|Wild; Sleepy|Full of energy
Bad for a picnic|Perfect for a picnic; Tiny noise|Huge noise; Bad dancer|Great dancer; Slow animal|Fast animal
Stupid animal|Clever animal; Nice to touch|Horrible to touch; Terrible place to sleep|Wonderful place to sleep
Forgettable|Unforgettable; Easy to clean|Hard to clean; Bad boat|Good boat; One person|Huge crowd; Plain|Colourful
Underground|High in the sky; Easy sport|Hard sport; Safe sport|Dangerous sport; Boring sport|Exciting sport
Bad villain|Great villain; Useless in a zombie attack|Useful in a zombie attack; Bad on a desert island|Great on a desert island
Lasts a second|Lasts for ever; Found in a kitchen|Found in a garage; Nothing like a robot|Just like a robot; Bad birthday|Best birthday
Bad for your teeth|Good for your teeth; Parents hate it|Parents love it; Teachers hate it|Teachers love it; Cats hate it|Cats love it
Dogs hate it|Dogs love it; Boring lesson|Best lesson; Flat|Pointy; Stays still|Never stops moving; Quiet place|Noisy place
Warm place|Freezing place; Empty place|Crowded place; Bad holiday|Dream holiday; Close to home|Far away; Modern|Ancient
Real|Imaginary; Good smell in a car|Bad smell in a car; Bad thing to step on|Good thing to step on; Easy to lose|Hard to lose
Bad thing to throw|Great thing to throw; Terrible soup|Tasty soup; Crispy|Mushy; Not a vegetable|Very much a vegetable
Bad name for a dog|Great name for a dog; Bad name for a boat|Great name for a boat; Needs no water|Needs lots of water
Friendly monster|Horrible monster; Quiet instrument|Loud instrument; Easy instrument|Hard instrument; Kind|Mean
Comfortable|Uncomfortable; Fits in a pocket|Fills a house; Easy to wrap|Hard to wrap; Slow way to travel|Fast way to travel
Bad for a party|Great for a party; Boring museum|Amazing museum; Nobody does it|Everybody does it; Good news|Bad news
Bad excuse for being late|Great excuse for being late; Not itchy|Very itchy; Tame|Dangerous to pet; Dull colour|Bright colour
Easy to build|Hard to build; Good at hiding|Bad at hiding; Never in a circus|Always in a circus; Natural|Made by people
`;
const HARDER = `
Underrated|Overrated; Guilty pleasure|Proud pleasure; Bad habit|Good habit; Low effort|High effort; Out of fashion|In fashion
Needs no skill|Needs great skill; Bad first impression|Good first impression; Terrible advice|Wise advice; Casual|Formal
Waste of money|Worth every penny; Waste of time|Time well spent; Bad for the planet|Good for the planet; Relaxing|Stressful
Unlucky|Lucky; Should be banned|Should be free for all; Acceptable at work|Unacceptable at work; Bad small talk|Great small talk
Unpopular opinion|Popular opinion; Bad investment|Good investment; Temporary|Permanent; Optional|Essential; Local|Worldwide
Humble|Arrogant; Easy to explain|Hard to explain; Bad leader|Great leader; Low-tech|High-tech; Badly paid|Overpaid
Bad song for a wedding|Great song for a wedding; Boring dinner guest|Perfect dinner guest; Forgivable|Unforgivable
Bad reason to call the police|Good reason to call the police; Harmless prank|Cruel prank; Cheap hobby|Expensive hobby
Bad tattoo|Great tattoo; Terrible film|Masterpiece; Bad sequel|Great sequel; Not art|Pure art; Bad museum piece|Priceless treasure
Trust it completely|Never trust it; Nobody admits it|Everybody admits it; Bad in the rain|Better in the rain; Legal|Illegal
Mildly annoying|Unbearable; Gets worse with age|Gets better with age; Bad flatmate|Ideal flatmate; Bad neighbour|Perfect neighbour
Nothing to brag about|Brag for years; Simple|Complicated; Needs a manual|Needs no manual; Private|Public; Bad smell in a lift|Fine in a lift
Not a crime|Crime of the century; Bad on television|Great on television; Bland|Full of flavour; Tourist trap|Hidden gem
Bad idea at midnight|Good idea at midnight; Easy to quit|Impossible to quit; Not worth queuing for|Worth queuing for all night
Hated in history|Loved in history; Short-lived fame|Eternal fame; Bad thing to say at dinner|Good thing to say at dinner
Never in the news|Always in the news; Old-fashioned|Futuristic; Easy to fake|Impossible to fake; Bad motto|Inspiring motto
Not a sport|Definitely a sport; Bad for morale|Good for morale; Predictable|Surprising; Unprofessional|Professional
Bad gift for your boss|Good gift for your boss; Sensible purchase|Ridiculous purchase; Small lie|Enormous lie; Unnecessary|Life-saving
Bad thing to collect|Great thing to collect; Bad for a first date|Great for a first date; Hard to regret|Easy to regret
`;

const parse = (text: string, easy: boolean): Pair[] =>
  text.split(/[;\n]/).map((s) => s.trim()).filter(Boolean).map((id) => {
    const [left, right] = id.split('|');
    return { id, left, right, easy };
  });

export const PAIRS: Pair[] = [...parse(EASY, true), ...parse(HARDER, false)];
