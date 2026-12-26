import { halfOf, placeOf, type Half, type PlaceId } from './content.ts';
import { HEARTS, TRICK_HAND, type SeatView, type SmellShared } from './view.ts';

/** How much a passenger wants to go somewhere. It uses only what everybody can see. */
function wish(seat: SeatView, id: PlaceId, d: SmellShared): number {
  const used = seat.used.length;
  const near = d.dinner / d.goals.dinner;
  const value: Record<PlaceId, number> = {
    wreck: 3.2,
    jungle: seat.hand.length + used < d.map.length ? 1.9 : 0,
    cave: seat.hearts < HEARTS ? 2.4 : 0,
    lab: seat.tricks < TRICK_HAND - 1 ? 2.6 : 0.8,
    nest: d.dinner ? 2.4 + near * 2 : 0,
    beach: seat.tricks < TRICK_HAND ? 1.6 : 0,
    river: seat.smell * 0.7,
    swamp: used * 0.75,
    meadow: 1 + near,
    shop: d.seats.filter((s) => s.used.length).length * 0.6,
    geyser: d.seats.reduce((sum, s) => sum + Math.min(1, s.smell), 0) * 0.5,
    dentist: 1.2 + near,
    canteen: d.seats.filter((s) => s.hearts < HEARTS).length * 1.2,
    post: 0.4 + d.seats.filter((s) => s !== seat && s.tricks < TRICK_HAND).length * 0.6,
    cliff: d.seats.filter((s) => s.hand.includes('cliff')).length > 1 ? 2.2 : 0,
    lost: Math.min(2, used) * 0.8,
    gym: seat.hearts < HEARTS ? 1.6 : 0.9,
  };
  return value[id] - placeOf(id).smell * 0.3;
}

type Odds = Map<PlaceId, number>;

function odds(ids: PlaceId[], score: (id: PlaceId) => number): Odds {
  const weights = ids.map((id) => Math.exp(score(id)));
  const total = weights.reduce((sum, w) => sum + w, 0);
  return new Map(ids.map((id, i) => [id, weights[i] / total]));
}

function draw(options: Odds): PlaceId {
  let at = Math.random();
  for (const [id, chance] of options) if ((at -= chance) <= 0) return id;
  return [...options.keys()][0];
}

/** How much a passenger fears a place where the creature surely goes. */
const FEAR = 6;

function hunger(d: SmellShared, plans: Odds[], except?: PlaceId): Odds {
  const hope = (id: PlaceId) => d.seats.reduce((sum, seat, i) => sum + (plans[i].get(id) ?? 0) * (seat.hearts === 1 ? 1.4 : 1), 0);
  return odds(d.map.filter((id) => id !== except), (id) => 6 * hope(id));
}

/** Where everybody probably goes, if they think about the creature, and it thinks about them. */
function guess(d: SmellShared, hands: PlaceId[][]): Odds[] {
  let plans = d.seats.map((seat, i) => odds(hands[i], (id) => 0.7 * wish(seat, id, d)));
  for (let i = 0; i < 6; i++) {
    const danger = hunger(d, plans);
    const next = d.seats.map((seat, s) => odds(hands[s], (id) => 0.7 * wish(seat, id, d) - FEAR * danger.get(id)!));
    plans = plans.map((plan, s) => new Map([...plan].map(([id, chance]) => [id, (chance + next[s].get(id)!) / 2])));
  }
  return plans;
}

export function wander(seat: SeatView, d: SmellShared, except?: PlaceId): PlaceId {
  const plan = guess(d, d.seats.map((s) => s.hand))[d.seats.findIndex((s) => s.id === seat.id)];
  const options = seat.hand.filter((id) => id !== except);
  return draw(odds(options.length ? options : seat.hand, (id) => Math.log(plan.get(id)!)));
}

/** Where the creature expects the most to eat. */
export function stalk(d: SmellShared, except?: PlaceId): PlaceId {
  const plans = guess(d, d.seats.map((s) => s.hand)).map((plan, i) => {
    const half: Half | undefined = d.trails.find((t) => t.who === d.seats[i].id)?.half;
    return odds([...plan.keys()].filter((id) => !half || halfOf(d.map, id) === half), (id) => Math.log(plan.get(id)!));
  });
  return draw(hunger(d, plans, except));
}
