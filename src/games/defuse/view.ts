export type Kind = 'wires' | 'pictures' | 'code' | 'dial' | 'colours' | 'maze';
export type Colour = 'red' | 'blue' | 'yellow' | 'green' | 'white' | 'black';
export type Direction = 'up' | 'down' | 'left' | 'right';

export const KIND_NAMES: Record<Kind, string> = {
  wires: 'Wires', pictures: 'Pictures', code: 'Code', dial: 'Dial', colours: 'Colours', maze: 'Maze',
};

/** What the person at the bomb sees. */
export type PanelView =
  | { kind: 'wires'; wires: Colour[]; cut?: number }
  | { kind: 'pictures'; pictures: string[]; pressed: string[] }
  | { kind: 'code'; label: string; lamps: boolean[]; sticker?: Colour; digits: number }
  | { kind: 'dial'; picture: string; lamp: Colour; positions: number }
  | { kind: 'colours'; sequence: Colour[]; sign?: string; buttons: Colour[]; pressed: number }
  | { kind: 'maze'; size: number; at: number; goal: number };

/** One part of the manual. Large groups split a module into several parts. */
export type ManualView =
  | { kind: 'wires'; rules: { number: number; when: string; then: string }[] }
  | { kind: 'pictures'; columns: string[][] }
  | { kind: 'code'; tables: CodeTable[] }
  | { kind: 'dial'; lamps: Colour[]; rows: { picture: string; positions: number[] }[] }
  | { kind: 'colours'; tables: { sign?: string; rows: { shown: Colour; press: Colour }[] }[] }
  | { kind: 'maze'; size: number; walls: { right: number[]; below: number[] } };

export interface CodeTable {
  digit: number;
  by: 'label' | 'lamps' | 'sticker';
  rows: { value: string; digit: number }[];
}

export interface PageView {
  id: number;
  part: number;
  parts: number;
  solved: boolean;
  manual: ManualView;
}

export interface DefuseTv {
  level: number;
  levels: number;
  strikes: number;
  maxStrikes: number;
  explosions: number;
  maxExplosions: number;
  defuser: string;
  experts: { id: string; pages: string[] }[];
  modules: { kind: Kind; solved: boolean }[];
}

export interface DefuseEnd {
  won: boolean;
  stars: number;
  defused: number;
  levels: number;
}

export interface DefusePhone {
  level: number;
  strikes: number;
  maxStrikes: number;
  /** Name of the person at the bomb. */
  defuser: string;
  isDefuser: boolean;
  modules: { solved: boolean; panel: PanelView }[];
  pages: PageView[];
}
