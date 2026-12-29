import type { SeriesState, Team } from "./draft";

export interface RoomAccess {
  roomId: string;
  teamToken?: string;
  shareTokens?: Record<Team, string>;
  liveView: boolean;
  viewOnly: boolean;
}

export interface RoomSnapshot {
  type: "snapshot";
  state: SeriesState;
  teamNames: Record<Team, string>;
  role: Team | "spectator";
}

export interface RoomError {
  type: "error";
  message: string;
}

export type RoomServerMessage = RoomSnapshot | RoomError;

export type RoomEvent =
  | { type: "action"; code: number }
  | { type: "undo" }
  | { type: "swap" }
  | { type: "reorderPicks"; team: Team; orderedCodes: number[] }
  | { type: "turnOrder"; team: Team; orderedCodes: number[] }
  | { type: "nextGame"; winner: Team }
  | { type: "reset" }
  | { type: "setTeamName"; name: string };
