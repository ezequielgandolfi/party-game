import type { Prompt } from './prompts.ts';
import type { FinalKind, Panel } from './view.ts';

export interface FinalPrompt extends Prompt {
  kind: FinalKind;
  letters?: string;
  panels?: Panel[];
}

const acronym = (letters: string, id: string, ...safe: string[]): FinalPrompt => ({ kind: 'letters', letters, id, safe });
const three = (id: string, ...safe: string[]): FinalPrompt => ({ kind: 'three', id, safe });
/** The last panel is empty. Whoever spoke second talks in it, unless there is a third one. */
const comic = (id: string, panels: [who: Panel['who'], says: string][], ...safe: string[]): FinalPrompt =>
  ({ kind: 'comic', id, panels: (panels[2] ? panels : [...panels, [panels[1][0], ''] as const]).map(([who, says]) => ({ who, says })), safe });

export const FINALS: FinalPrompt[] = [
  acronym('BLOB', 'A secret organisation is called Blob. What do its letters stand for?', 'Badly Lit Office Building', 'Big Lads Only, Barry'),
  acronym('SNACK', 'The government has a new department called Snack. What do its letters stand for?', 'Serious Nonsense And Cheese Kingdom', 'Somebody Needs A Crisp, Kevin'),
  acronym('GOOSE', 'There is a new kind of police called Goose. What do its letters stand for?', 'Grumpy Officers On Small Elephants', 'Get Out Of Swimming, Everybody'),
  acronym('PANIC', 'The new airline is called Panic. What do its letters stand for?', 'Planes Are Normally In Clouds', 'Pilots Always Nap In Cupboards'),
  acronym('MOIST', 'Your doctor says that you have Moist. What do its letters stand for?', 'Mostly Ordinary, Itchy Sometimes Too', 'My Organs Insist: Send Trifle'),
  acronym('NOPE', 'The new school has a strict rule called Nope. What do its letters stand for?', 'No Otters, Please, Emma', 'Never Open Peter\'s Envelope'),
  acronym('WOBBLE', 'The army has a new vehicle called the Wobble. What do its letters stand for?', 'War On Bicycles, But Less Effective', 'Wheels Only Bend, Boss. Leave Early'),
  acronym('SOUP', 'The most dangerous spy agency is called Soup. What do its letters stand for?', 'Sneaky Old Uncles, Probably', 'Spies Often Use Parsley'),
  acronym('HONK', 'A club for bad drivers is called Honk. What do its letters stand for?', 'Hedges Often Need Knocking', 'Help, Our Nan Kerbs'),
  acronym('FLUFF', 'The robots have a plan called Fluff. What do its letters stand for?', 'Five Large Uncles Fear Feathers', 'Find Loud Uncles, Fold Firmly'),
  acronym('CRUMB', 'The bank is now called Crumb. What do its letters stand for?', 'Cash Rarely Used, Mostly Buttons', 'Careful, Robbers Use My Bathroom'),
  acronym('DUCK', 'The new space rocket is called Duck. What do its letters stand for?', 'Definitely Up, Certainly Kaput', 'Do Undo Captain Keith'),

  three('Three things that you should never pack for a holiday', 'A bee, another bee, and hope', 'Snow, my boss, and a full bath'),
  three('Three things that every haunted house needs', 'A cold hallway, a sad piano, and parking', 'Dust, a cough, and Brenda'),
  three('The three steps to become king', 'Find a hat, sit down, refuse to leave', 'Be born, wait, wave'),
  three('Three things that you do not want to find in a cake', 'A tooth, a map, and a smaller baker', 'Gravel, a receipt, and a phone that is ringing'),
  three('The three rules of the worst swimming pool', 'No splashing, no swimming, no water', 'Bring soup, stay dry, trust Colin'),
  three('Three things that a dragon keeps next to its bed', 'Water, a fire alarm, and a teddy knight', 'Mints, gold, and more mints'),
  three('The three courses of the worst dinner in the world', 'Cold soup, warm salad, and an apology', 'Toast, wet toast, and the bill'),
  three('Three things that aliens took home from Earth', 'A cow, a bench, and our Wi-Fi password', 'Cheese, stairs, and Uncle Bob'),
  three('Your three wishes, if the genie is a bit deaf', 'A million bees, a big horse, and world peas', 'More rice, a new cat, and to be wall'),
  three('Three warning signs that your teacher is a robot', 'She hums, she beeps, she never blinks', 'Oil, sparks, and perfect handwriting'),
  three('The first three things you do as the ruler of the world', 'Nap, ban Mondays, nap again', 'Bigger chairs, smaller queues, free gravy'),
  three('Three things you hear just before a disaster', 'Hold my juice. Watch this. Is that smoke?', 'A click, a giggle, and then nothing'),

  comic('The dog has to explain where the sofa went. What does it say?', [['granny', 'I was away for one hour. Where is the sofa?'], ['dog', 'Please sit down. Oh. Right.']], 'It wanted to be free. I only helped', 'You will feel better once you see the shed'),
  comic('The knight has finally found the dragon. What does the dragon say?', [['knight', 'At last! I have looked for you for seven years!'], ['dragon', 'Seven years? In that armour?']], 'The bathroom is on the left. Hurry', 'You could have called. I have a phone'),
  comic('The robot has cooked dinner for the first time. What does it say?', [['granny', 'It smells interesting. What is in it?'], ['robot', 'I followed the recipe. Mostly.']], 'It said to add a pinch. I pinched the neighbour', 'Do not worry. The crunchy parts are me'),
  comic('The alien wants to take somebody to its planet. What does it say?', [['alien', 'Take me to your leader.'], ['cat', 'You are looking at him.'], ['alien', '']], 'Then get in the bag, Your Majesty', 'We have boxes. So many boxes'),
  comic('The cat is in a job interview. What does the cat say?', [['knight', 'What is your biggest weakness?'], ['cat', 'Can I be honest?']], 'I will push that glass off your desk now', 'I sleep for nineteen hours, and then I leave'),
  comic('The ghost has a complaint about the new family. What does it say?', [['ghost', 'I have lived here for three hundred years.'], ['robot', 'And what seems to be the problem?'], ['ghost', '']], 'They scream before I am ready', 'They keep washing me with the towels'),
  comic('The dragon has gone to the doctor. What does the dragon say?', [['granny', 'Open wide and say aah.'], ['dragon', 'Are you sure?']], 'The last doctor had eyebrows too', 'I had the last nurse for breakfast'),
  comic('Granny has won a race against a robot. What does she say?', [['robot', 'Impossible. I am the fastest machine on Earth.'], ['granny', 'Do you want to know my secret?']], 'The shop closes at five', 'I unplugged you at the start, dear'),
  comic('The dog is lost and asks the way. What does the dog say?', [['dog', 'Excuse me. I am looking for my home.'], ['ghost', 'What does it look like?'], ['dog', '']], 'It smells of ham, and of me', 'It has a door. I bark at it'),
  comic('The alien tries human food for the first time. What does it say?', [['granny', 'Eat up, dear. It is my special stew.'], ['alien', 'My scanner is making a strange noise.']], 'It says that the stew is asking for help', 'On my planet, this is how we fix roads'),
  comic('The cat and the dog have one phone. What does the cat say?', [['dog', 'Who are you calling?'], ['cat', 'Ssh. It is ringing.']], 'Hello? Yes. Come and collect the dog', 'One tuna pizza, and a leash. Not for me'),
  comic('The knight is afraid to go into the cave. What does he say?', [['ghost', 'Many went in. Nobody came out.'], ['knight', 'I see. Well.']], 'Is there a gift shop we could do first?', 'It looks full. I would hate to push in'),
];
