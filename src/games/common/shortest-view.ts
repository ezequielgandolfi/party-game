/** For the shortest route, and for each step more. Everything longer gets the last one. */
export const POINTS = [100, 70, 50, 30];
export const FIRST_POINTS = 30;

export interface RouteSeat {
  id: string;
  /** How many steps the best route of this player has. */
  best?: number;
  done: boolean;
  gained?: number;
  score: number;
}

export interface RouteTv<Step> {
  over: boolean;
  round: number;
  seats: RouteSeat[];
  /** Who found the best route first. */
  first?: string;
  shortest?: Step[];
}

export interface RouteMine {
  best?: number;
  /** Whether the best route is the shortest possible one. */
  perfect: boolean;
  done: boolean;
  gained?: number;
  shortest?: number;
}
