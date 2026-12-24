type Layer = 'rug' | 'wall' | 'floor' | 'small';
interface KindInfo {
  w: number;
  h: number;
  layer: Layer;
  /** Small things can stand on it, this far below its top. */
  holds?: number;
  /** Has no colour of its own that could change. */
  plain?: boolean;
  /** Looks the same upside down. */
  round?: boolean;
}

const wall = (w: number, h: number, more: Partial<KindInfo> = {}): KindInfo => ({ w, h, layer: 'wall', ...more });
const floor = (w: number, h: number, more: Partial<KindInfo> = {}): KindInfo => ({ w, h, layer: 'floor', ...more });
const small = (w: number, h: number, more: Partial<KindInfo> = {}): KindInfo => ({ w, h, layer: 'small', ...more });

export const KINDS = {
  rug: { w: 560, h: 110, layer: 'rug', round: true } as KindInfo,
  painting: wall(190, 150), clock: wall(120, 120, { round: true }), window: wall(230, 230), mirror: wall(150, 220), shelf: wall(300, 40, { holds: 0, round: true }), sconce: wall(90, 110),
  moose: wall(210, 190), calendar: wall(120, 150), keys: wall(200, 90), sign: wall(220, 80), towel: wall(150, 170), coat: wall(140, 230), pipes: wall(260, 120, { plain: true, round: true }),
  sofa: floor(420, 200), armchair: floor(230, 220), plant: floor(140, 260), lamp: floor(120, 380), table: floor(360, 170, { holds: 0 }), bed: floor(480, 230), wardrobe: floor(250, 400),
  fridge: floor(200, 380), stove: floor(220, 230, { holds: 0 }), washer: floor(190, 220, { holds: 0 }), basket: floor(160, 130), piano: floor(360, 270, { holds: 0 }), bath: floor(420, 190),
  toilet: floor(140, 210), basin: floor(170, 230), stool: floor(110, 130), bookcase: floor(260, 400), chest: floor(240, 150, { holds: 0 }), suitcase: floor(170, 150), bin: floor(110, 140),
  chair: floor(140, 250), barrel: floor(150, 190), dummy: floor(130, 320), longclock: floor(130, 400), desk: floor(340, 190, { holds: 0 }), vending: floor(230, 400), statue: floor(140, 330, { plain: true }),
  dresser: floor(300, 220, { holds: 0 }), ladder: floor(150, 360), boiler: floor(190, 340), armour: floor(150, 370, { plain: true }), deckchair: floor(260, 180), ring: floor(150, 150, { round: true }),
  vase: small(60, 100), teapot: small(110, 80), cake: small(120, 90), tablelamp: small(90, 130), radio: small(130, 80), books: small(110, 70), candle: small(50, 100), phone: small(110, 80),
  bell: small(70, 50), duck: small(90, 80), bowl: small(120, 60), globe: small(90, 120), jar: small(60, 90), skull: small(80, 80, { plain: true }), trophy: small(80, 110, { plain: true }),
  gramophone: small(130, 150), bottle: small(45, 120), box: small(120, 80), iron: small(110, 70), hat: small(110, 70),
};
export type Kind = keyof typeof KINDS;

/** Who doesn't belong in any room. */
export const VISITORS = {
  ghost: { w: 180, h: 300 }, shadow: { w: 150, h: 420 }, goose: { w: 180, h: 230 }, bones: { w: 150, h: 370 }, twin: { w: 200, h: 320 }, alien: { w: 160, h: 300 },
};
export type Visitor = keyof typeof VISITORS;

type Place = [kind: Kind, x: number, y: number];
/** What it stands on, as an index of `places`, and how far from its middle. */
type OnTop = [kind: Kind, on: number, dx: number];
export interface Room {
  id: string;
  name: string;
  wall: string;
  floor: string;
  pattern: 'plain' | 'stripes' | 'tiles' | 'boards';
  /** The middle of each thing, and its bottom. The room is 1500 by 800, and the wall ends at 500. */
  places: Place[];
  tops: OnTop[];
}

export const WIDTH = 1500;
export const HEIGHT = 800;
export const FLOOR = 500;

export const ROOMS: Room[] = [
  { id: 'lobby', name: 'Lobby', wall: '#8c3b4a', floor: '#b98a55', pattern: 'stripes',
    places: [['rug', 760, 770], ['desk', 330, 610], ['sofa', 1010, 660], ['plant', 1380, 640], ['longclock', 620, 560], ['keys', 330, 250], ['painting', 890, 300], ['sconce', 1130, 290], ['suitcase', 640, 740]],
    tops: [['bell', 1, 90], ['phone', 1, -80]] },
  { id: 'kitchen', name: 'Kitchen', wall: '#d8c48a', floor: '#8f9aa5', pattern: 'tiles',
    places: [['fridge', 160, 590], ['stove', 430, 590], ['table', 960, 700], ['bin', 1380, 640], ['shelf', 460, 250], ['window', 830, 340], ['calendar', 1130, 280], ['stool', 660, 730]],
    tops: [['teapot', 1, -10], ['cake', 2, 80], ['bowl', 2, -90], ['jar', 4, -80], ['bottle', 4, 70]] },
  { id: 'corridor', name: 'Corridor', wall: '#4d6b5a', floor: '#7a3b34', pattern: 'stripes',
    places: [['rug', 740, 770], ['armour', 160, 610], ['dresser', 560, 590], ['statue', 1040, 600], ['chair', 1330, 650], ['painting', 400, 290], ['mirror', 760, 320], ['moose', 1240, 300], ['sconce', 200, 200]],
    tops: [['vase', 2, -80], ['tablelamp', 2, 90]] },
  { id: 'bedroom', name: 'Bedroom', wall: '#6a5a9a', floor: '#a9784a', pattern: 'plain',
    places: [['rug', 780, 780], ['bed', 420, 680], ['wardrobe', 1330, 600], ['chest', 940, 600], ['window', 860, 340], ['painting', 260, 280], ['clock', 540, 240], ['armchair', 780, 780]],
    tops: [['tablelamp', 3, 60], ['books', 3, -50]] },
  { id: 'laundry', name: 'Laundry', wall: '#7fb3bf', floor: '#d5cdb8', pattern: 'tiles',
    places: [['washer', 190, 600], ['washer', 420, 600], ['basket', 700, 720], ['dresser', 960, 620], ['boiler', 1360, 600], ['shelf', 320, 270], ['pipes', 1110, 180], ['towel', 720, 330], ['stool', 1150, 750]],
    tops: [['duck', 1, 0], ['iron', 3, 80], ['radio', 3, -70], ['box', 5, -70], ['jar', 5, 90]] },
  { id: 'library', name: 'Library', wall: '#3f5a45', floor: '#8a5a34', pattern: 'boards',
    places: [['rug', 820, 770], ['bookcase', 180, 590], ['bookcase', 470, 590], ['armchair', 820, 690], ['lamp', 1040, 640], ['desk', 1290, 640], ['painting', 780, 270], ['clock', 1290, 250], ['ladder', 660, 600]],
    tops: [['globe', 5, 90], ['skull', 5, -10], ['candle', 5, -120]] },
  { id: 'bathroom', name: 'Bathroom', wall: '#e39ab0', floor: '#6f8fa8', pattern: 'tiles',
    places: [['rug', 860, 780], ['bath', 340, 650], ['toilet', 1320, 640], ['basin', 760, 600], ['mirror', 760, 320], ['towel', 1040, 330], ['window', 330, 330], ['stool', 1050, 680], ['shelf', 1320, 270]],
    tops: [['duck', 7, 0], ['bottle', 8, -90], ['candle', 8, 60]] },
  { id: 'pool', name: 'Swimming Pool', wall: '#5aa9c4', floor: '#e4d6ae', pattern: 'tiles',
    places: [['deckchair', 260, 690], ['deckchair', 640, 690], ['ring', 960, 720], ['plant', 1370, 620], ['sign', 470, 200], ['clock', 830, 220], ['window', 1100, 300], ['table', 1130, 600], ['basket', 1340, 770]],
    tops: [['bottle', 7, -90], ['radio', 7, 60]] },
  { id: 'attic', name: 'Attic', wall: '#6d5040', floor: '#54402f', pattern: 'boards',
    places: [['chest', 260, 640], ['dummy', 520, 590], ['barrel', 760, 610], ['ladder', 990, 590], ['suitcase', 1190, 700], ['window', 740, 310], ['coat', 280, 340], ['painting', 1230, 290], ['chair', 1390, 620], ['bin', 560, 770]],
    tops: [['gramophone', 0, -40], ['hat', 0, 65]] },
  { id: 'dining', name: 'Dining Room', wall: '#a8542f', floor: '#5f4a6b', pattern: 'stripes',
    places: [['rug', 740, 780], ['table', 740, 710], ['chair', 460, 700], ['chair', 1020, 700], ['dresser', 230, 580], ['piano', 1290, 600], ['painting', 740, 270], ['sconce', 520, 260], ['sconce', 960, 260], ['window', 1290, 280]],
    tops: [['candle', 1, 0], ['cake', 1, -110], ['teapot', 1, 110], ['trophy', 4, -70], ['vase', 4, 70]] },
  { id: 'office', name: "Manager's Office", wall: '#4a5f7a', floor: '#96703f', pattern: 'plain',
    places: [['rug', 760, 780], ['desk', 760, 680], ['bookcase', 180, 590], ['plant', 420, 620], ['vending', 1360, 600], ['moose', 760, 280], ['calendar', 1010, 260], ['clock', 500, 210], ['bin', 1080, 710]],
    tops: [['phone', 1, -100], ['tablelamp', 1, 110], ['trophy', 1, 0]] },
  { id: 'cloakroom', name: 'Cloakroom', wall: '#93853c', floor: '#4e5a63', pattern: 'boards',
    places: [['wardrobe', 180, 590], ['coat', 440, 350], ['coat', 620, 350], ['chest', 560, 640], ['mirror', 860, 340], ['armchair', 1010, 640], ['dummy', 1230, 590], ['shelf', 1240, 210], ['suitcase', 800, 740], ['lamp', 1420, 610]],
    tops: [['hat', 3, 0], ['box', 7, -80], ['hat', 7, 80]] },
];

export const COLORS = ['#e2452f', '#ffc63a', '#2fae86', '#3f8fe0', '#ff8fb8', '#8a4fc8', '#fff6e0', '#5b3a26'];

export const CHANGES = {
  gone: 'Gone', new: 'New', moved: 'Moved', color: 'Colour', size: 'Size', turned: 'Upside down', visitor: 'Somebody is there',
} as const;
export type Change = keyof typeof CHANGES;
export const CHANGE_KINDS = Object.keys(CHANGES) as Change[];

/** Something in a room. `x` is its middle and `y` its bottom. */
export interface Thing {
  id: number;
  kind: Kind | Visitor;
  x: number;
  y: number;
  color: string;
  size: number;
  turned?: boolean;
}
