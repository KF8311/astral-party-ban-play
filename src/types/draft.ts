export type Team = "blue" | "red";
export type MapSelection = [string, string, string];
export type BestOf = 1 | 3;
export type DraftAction = "ban" | "pick";

export interface Character {
  code: number; // e.g. 101
  name: string; // e.g. "Mimi"
}

export interface DraftStep {
  step: number;
  phase: "Ban Phase 1" | "Pick Phase 1" | "Ban Phase 2" | "Pick Phase 2";
  team: Team;
  action: DraftAction;
  label: string;
}

export interface GameState {
  game: number; // 1, 2, or 3
  map: string;
  forcedBans?: number[];
  stepIndex: number; // 0 to 13 (14 = draft complete)
  bans: {
    blue: number[]; // character codes
    red: number[];
  };
  picks: {
    blue: number[];
    red: number[];
  };
  turnOrder: {
    blue: number[]; // 4 picked character codes in chosen order
    red: number[];
  };
  winner: Team | null;
}

export interface SeriesState {
  seriesId: string;
  bestOf: BestOf;
  currentGame: number;
  maps: MapSelection;
  /** Character codes banned in the previous game (cannot be banned again, still pickable) */
  previousGameBans: number[];
  games: GameState[];
}