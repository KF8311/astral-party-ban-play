import { useEffect, useMemo, useState } from "react";
import charactersData from "./data/characters.json";
import type { Character, SeriesState, Team } from "./types/draft";
import {
  applyAction,
  createSeriesState,
  getCurrentGame,
  getCurrentStep,
  startNextGame,
  undoLastAction,
} from "./engine/draftEngine";
import { DraftBoard } from "./components/DraftBoard";
import { CharacterPool } from "./components/CharacterPool";
import { TurnOrder } from "./components/TurnOrder";

const STORAGE_KEY = "astral-party-bp-series";
const DEFAULT_MAPS: [string, string, string] = ["Map 1", "Map 2", "Map 3"];
const characters = charactersData as Character[];

function loadInitialState(): SeriesState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved) as SeriesState;
  } catch {
    // ignore corrupt storage
  }
  return createSeriesState("test-bo3", DEFAULT_MAPS);
}

export default function App() {
  const [state, setState] = useState<SeriesState>(loadInitialState);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const characterMap = useMemo(
    () => new Map(characters.map((c) => [c.code, c])),
    []
  );

  const game = getCurrentGame(state);
  const currentStep = getCurrentStep(state);
  const draftComplete = currentStep === null;

  const handleSelect = (code: number) => {
    setState((prev) => applyAction(prev, code));
  };

  const handleUndo = () => {
    setState((prev) => undoLastAction(prev));
  };

  const handleResetSeries = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createSeriesState("test-bo3", DEFAULT_MAPS));
  };

  const handleTurnOrder = (team: Team, orderedCodes: number[]) => {
    setState((prev) => {
      const current = getCurrentGame(prev);
      const updatedGame = {
        ...current,
        turnOrder: { ...current.turnOrder, [team]: orderedCodes },
      };
      return {
        ...prev,
        games: prev.games.map((g) => (g.game === current.game ? updatedGame : g)),
      };
    });
  };

  const handleNextGame = (winner: Team) => {
    if (state.currentGame >= state.bestOf) return;
    const nextMap = DEFAULT_MAPS[state.currentGame];
    setState((prev) => startNextGame(prev, winner, nextMap));
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1920px] box-border bg-white p-5 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">
          Astral Party BP Draft (BO3)
        </h1>
        <div className="flex gap-2">
          <button
            className="rounded-md bg-slate-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={handleUndo}
            disabled={game.stepIndex === 0}
          >
            Undo
          </button>
          <button
            className="rounded-md bg-slate-200 px-3 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            onClick={handleResetSeries}
          >
            Reset Series
          </button>
        </div>
      </header>

      <DraftBoard
        game={game}
        currentStep={currentStep}
        characterMap={characterMap}
        previousGameBans={state.previousGameBans}
      />

      {draftComplete ? (
        <div className="grid gap-3">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TurnOrder
              team="blue"
              picks={game.picks.blue}
              order={game.turnOrder.blue}
              characterMap={characterMap}
              onChangeOrder={handleTurnOrder}
            />
            <TurnOrder
              team="red"
              picks={game.picks.red}
              order={game.turnOrder.red}
              characterMap={characterMap}
              onChangeOrder={handleTurnOrder}
            />
          </div>

          {state.currentGame < state.bestOf && (
            <div className="mt-2 flex flex-wrap gap-3">
              <button
                className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                onClick={() => handleNextGame("blue")}
              >
                Blue Wins → Next Game
              </button>
              <button
                className="rounded-md bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                onClick={() => handleNextGame("red")}
              >
                Red Wins → Next Game
              </button>
            </div>
          )}
        </div>
      ) : (
        <CharacterPool
          characters={characters}
          state={state}
          onSelect={handleSelect}
        />
      )}
    </main>
  );
}