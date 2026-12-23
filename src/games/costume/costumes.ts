/** The drawings are in `src/client/lib/costumes.ts`. */
export const COSTUMES = {
  pirate: 'Pirate', witch: 'Witch', king: 'King', chef: 'Chef', detective: 'Detective', cowboy: 'Cowboy', astronaut: 'Astronaut',
  vampire: 'Vampire', mummy: 'Mummy', clown: 'Clown', wizard: 'Wizard', knight: 'Knight', nurse: 'Nurse', firefighter: 'Firefighter',
  viking: 'Viking', ninja: 'Ninja', diver: 'Diver', robot: 'Robot', angel: 'Angel', devil: 'Devil', chicken: 'Chicken', jester: 'Jester',
  farmer: 'Farmer', judge: 'Judge', pharaoh: 'Pharaoh', rocker: 'Rock Star', hero: 'Superhero', ballerina: 'Ballerina', sailor: 'Sailor',
  builder: 'Builder', unicorn: 'Unicorn', teapot: 'Teapot',
} as const;

export type CostumeId = keyof typeof COSTUMES;
export const COSTUME_IDS = Object.keys(COSTUMES) as CostumeId[];
