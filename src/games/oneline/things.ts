export interface Thing {
  id: string;
  text: string;
  subject: string;
  /** What looks a bit like it, for the fraud to choose from. */
  alike: string[];
  others: string[];
}

/** Every row has four things that look a bit alike. A subject is all that the fraud knows. */
const SUBJECTS: Record<string, string[][]> = {
  'An animal': [
    ['Penguin', 'Owl', 'Parrot', 'Duck'], ['Cat', 'Fox', 'Rabbit', 'Mouse'],
    ['Snake', 'Crocodile', 'Lizard', 'Tortoise'], ['Elephant', 'Hippo', 'Pig', 'Cow'],
  ],
  'Something in the sea': [
    ['Shark', 'Dolphin', 'Whale', 'Goldfish'], ['Octopus', 'Jellyfish', 'Crab', 'Lobster'],
    ['Starfish', 'Shell', 'Seahorse', 'Sea urchin'], ['Submarine', 'Anchor', 'Diver', 'Treasure chest'],
  ],
  'Something to eat': [
    ['Pizza', 'Pie', 'Pancake', 'Doughnut'], ['Hot dog', 'Croissant', 'Sausage', 'Baguette'],
    ['Ice cream', 'Lollipop', 'Cupcake', 'Popcorn'], ['Hamburger', 'Sandwich', 'Taco', 'Birthday cake'],
  ],
  'A fruit or a vegetable': [
    ['Apple', 'Pear', 'Orange', 'Lemon'], ['Banana', 'Carrot', 'Cucumber', 'Sweetcorn'],
    ['Strawberry', 'Pineapple', 'Grapes', 'Raspberry'], ['Mushroom', 'Broccoli', 'Onion', 'Pumpkin'],
  ],
  'Something that takes you places': [
    ['Car', 'Taxi', 'Bus', 'Tractor'], ['Bicycle', 'Motorbike', 'Scooter', 'Wheelchair'],
    ['Aeroplane', 'Helicopter', 'Rocket', 'Hot-air balloon'], ['Sailing boat', 'Canoe', 'Cruise ship', 'Train'],
  ],
  'Something in the kitchen': [
    ['Cup', 'Teapot', 'Kettle', 'Jug'], ['Spoon', 'Fork', 'Knife', 'Whisk'],
    ['Frying pan', 'Saucepan', 'Toaster', 'Oven'], ['Bottle', 'Wine glass', 'Salt shaker', 'Bowl'],
  ],
  'Something to wear': [
    ['Top hat', 'Crown', 'Helmet', 'Cap'], ['Shoe', 'Boot', 'Sock', 'Slipper'],
    ['T-shirt', 'Jumper', 'Coat', 'Dress'], ['Trousers', 'Shorts', 'Glasses', 'Bow tie'],
  ],
  'Something in the house': [
    ['Chair', 'Armchair', 'Sofa', 'Bed'], ['Table', 'Desk', 'Bookshelf', 'Wardrobe'],
    ['Lamp', 'Candle', 'Clock', 'Mirror'], ['Television', 'Bathtub', 'Washing machine', 'Fridge'],
  ],
  'Something in nature': [
    ['Tree', 'Bush', 'Flower', 'Cactus'], ['Mountain', 'Volcano', 'Island', 'Iceberg'],
    ['Sun', 'Moon', 'Star', 'Cloud'], ['Rainbow', 'Lightning', 'River', 'Waterfall'],
  ],
  'Something that people build': [
    ['House', 'Church', 'Castle', 'Barn'], ['Lighthouse', 'Windmill', 'Skyscraper', 'Factory'],
    ['Pyramid', 'Tent', 'Igloo', 'Bridge'], ['Well', 'Fountain', 'Lamp post', 'Phone box'],
  ],
  'Something that makes music': [
    ['Guitar', 'Violin', 'Banjo', 'Harp'], ['Trumpet', 'Saxophone', 'Flute', 'Bagpipes'],
    ['Drum', 'Tambourine', 'Xylophone', 'Piano'], ['Bell', 'Triangle', 'Maracas', 'Microphone'],
  ],
  'Something for sport': [
    ['Football', 'Basketball', 'Bowling ball', 'Rugby ball'], ['Tennis racket', 'Baseball bat', 'Hockey stick', 'Golf club'],
    ['Skateboard', 'Surfboard', 'Skis', 'Sledge'], ['Trophy', 'Medal', 'Whistle', 'Boxing glove'],
  ],
  'Something at school': [
    ['Pencil', 'Paintbrush', 'Ruler', 'Crayon'], ['Book', 'Calculator', 'Blackboard', 'Envelope'],
    ['Scissors', 'Stapler', 'Glue', 'Paper clip'], ['Backpack', 'Lunch box', 'Globe', 'Magnifying glass'],
  ],
  'Something in the shed': [
    ['Hammer', 'Axe', 'Screwdriver', 'Spanner'], ['Saw', 'Ladder', 'Drill', 'Garden hose'],
    ['Spade', 'Rake', 'Broom', 'Paint roller'], ['Bucket', 'Watering can', 'Wheelbarrow', 'Flowerpot'],
  ],
  'Something from a fairy tale': [
    ['Dragon', 'Unicorn', 'Giant', 'Mermaid'], ['Witch', 'Wizard', 'King', 'Princess'],
    ['Ghost', 'Vampire', 'Skeleton', 'Robot'], ['Magic wand', 'Sword', 'Cauldron', 'Magic lamp'],
  ],
  'Something very small and alive': [
    ['Bee', 'Butterfly', 'Dragonfly', 'Mosquito'], ['Spider', 'Ant', 'Ladybird', 'Beetle'],
    ['Caterpillar', 'Worm', 'Centipede', 'Scorpion'], ['Snail', 'Slug', 'Tadpole', 'Frog'],
  ],
  'A part of the body': [
    ['Hand', 'Foot', 'Ear', 'Nose'], ['Eye', 'Mouth', 'Tooth', 'Tongue'],
    ['Arm', 'Leg', 'Finger', 'Knee'], ['Brain', 'Heart', 'Bone', 'Skull'],
  ],
  'Something to play with': [
    ['Teddy bear', 'Doll', 'Rubber duck', 'Snowman'], ['Kite', 'Balloon', 'Spinning top', 'Yo-yo'],
    ['Dice', 'Jigsaw piece', 'Playing card', 'Board game'], ['Swing', 'Slide', 'See-saw', 'Trampoline'],
  ],
};

export const THINGS: Thing[] = Object.entries(SUBJECTS).flatMap(([subject, rows]) => rows.flatMap((row) => row.map((text) => ({
  id: text.toLowerCase(), text, subject, alike: row.filter((t) => t !== text), others: rows.filter((r) => r !== row).flat(),
}))));
export const SUBJECT_NAMES = Object.keys(SUBJECTS);
