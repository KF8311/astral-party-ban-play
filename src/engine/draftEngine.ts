import { DRAFT_SEQUENCE, FORCED_BANS } from "../data/rules";
import type { GameState, SeriesState, Team } from "../types/draft";

export function createGameState(game: number, map: string): GameState {
  return {
    game,
    map,
    forcedBans: [...FORCED_BANS],
    stepIndex: 0,
    bans: { blue: [], red: [] },
    picks: { blue: [], red: [] },
    turnOrder: { blue: [], red: [] },
    winner: null,
  };
}

export function createSeriesState(
  seriesId: string,
  maps: [string, string, string]
): SeriesState {
  return {
    seriesId,
    bestOf: 3,
    currentGame: 1,
    previousGameBans: [],
    games: [createGameState(1, maps[0])],
  };
}

export function getCurrentGame(state: SeriesState): GameState {
  return (
    state.games.find((game) => game.game === state.currentGame) ??
    state.games[0]
  );
}

export function getCurrentStep(state: SeriesState) {
  const game = getCurrentGame(state);
  if (!game) return null;
  return DRAFT_SEQUENCE[game.stepIndex] ?? null;
}

export function normalizeSeriesState(state: SeriesState): SeriesState {
  return {
    ...state,
    previousGameBans: Array.isArray(state.previousGameBans)
      ? state.previousGameBans
      : [],
    games: Array.isArray(state.games)
      ? state.games.map((game) => ({
          ...game,
          forcedBans: Array.isArray(game.forcedBans)
            ? game.forcedBans
            : [...FORCED_BANS],
        }))
      : [createGameState(state.currentGame || 1, "Map 1")],
  };
}

export function canSelect(
  state: SeriesState,
  code: number
): { ok: boolean; reason?: string } {
  const game = getCurrentGame(state);
  if (!game) {
    return { ok: false, reason: "Draft is unavailable." };
  }
  const step = DRAFT_SEQUENCE[game.stepIndex];

  if (!step) {
    return { ok: false, reason: "Draft is already complete." };
  }

  if (game.forcedBans?.includes(code)) {
    return {
      ok: false,
      reason: "Forced ban; cannot be banned or picked.",
    };
  }

  const usedInGame = new Set([
    ...game.bans.blue,
    ...game.bans.red,
    ...game.picks.blue,
    ...game.picks.red,
  ]);

  if (usedInGame.has(code)) {
    return { ok: false, reason: "Already banned or picked this game." };
  }

  if (step.action === "ban" && state.previousGameBans.includes(code)) {
    return {
      ok: false,
      reason: "Banned last game; forced into pickable pool this game.",
    };
  }

  return { ok: true };
}

export function applyAction(state: SeriesState, code: number): SeriesState {
  const check = canSelect(state, code);
  if (!check.ok) {
    throw new Error(check.reason ?? "Invalid draft action.");
  }

  const game = getCurrentGame(state);
  const step = DRAFT_SEQUENCE[game.stepIndex];
  const bucket = step.action === "ban" ? "bans" : "picks";

  const updatedGame: GameState = {
    ...game,
    stepIndex: game.stepIndex + 1,
    [bucket]: {
      ...game[bucket],
      [step.team]: [...game[bucket][step.team], code],
    },
  };

  return {
    ...state,
    games: state.games.map((g) => (g.game === game.game ? updatedGame : g)),
  };
}

export function undoLastAction(state: SeriesState): SeriesState {
  const game = getCurrentGame(state);
  if (game.stepIndex <= 0) return state;

  const prevStep = DRAFT_SEQUENCE[game.stepIndex - 1];
  const bucket = prevStep.action === "ban" ? "bans" : "picks";
  const list = game[bucket][prevStep.team];

  const updatedGame: GameState = {
    ...game,
    stepIndex: game.stepIndex - 1,
    [bucket]: {
      ...game[bucket],
      [prevStep.team]: list.slice(0, -1),
    },
  };

  return {
    ...state,
    games: state.games.map((g) => (g.game === game.game ? updatedGame : g)),
  };
}

export function setTurnOrder(
  state: SeriesState,
  team: Team,
  orderedCodes: number[]
): SeriesState {
  const game = getCurrentGame(state);
  const expectedPicks = game.picks[team];

  if (
    orderedCodes.length !== expectedPicks.length ||
    new Set(orderedCodes).size !== expectedPicks.length ||
    !orderedCodes.every((code) => expectedPicks.includes(code))
  ) {
    throw new Error("Turn order must contain each of that team's 4 picked codes once.");
  }

  const updatedGame: GameState = {
    ...game,
    turnOrder: {
      ...game.turnOrder,
      [team]: [...orderedCodes],
    },
  };

  return {
    ...state,
    games: state.games.map((g) => (g.game === game.game ? updatedGame : g)),
  };
}

export function startNextGame(
  state: SeriesState,
  winner: Team,
  nextMap: string
): SeriesState {
  if (state.currentGame >= state.bestOf) {
    throw new Error("The series already has 3 games.");
  }

  const currentGame = getCurrentGame(state);
  const finishedGame: GameState = { ...currentGame, winner };
  const nextGameNumber = state.currentGame + 1;
  const carriedBans = [
    ...currentGame.picks.blue,
    ...currentGame.picks.red,
  ];

  return {
    ...state,
    currentGame: nextGameNumber,
    previousGameBans: carriedBans,
    games: [
      ...state.games.map((g) => (g.game === currentGame.game ? finishedGame : g)),
      createGameState(nextGameNumber, nextMap),
    ],
  };
}