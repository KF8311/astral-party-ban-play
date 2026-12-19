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
    <div
      style={{
        width: "100%",
        maxWidth: 1920,
        margin: "0 auto",
        padding: 20,
        boxSizing: "border-box",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Astral Party BP Draft (BO3)</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleUndo} disabled={game.stepIndex === 0}>
            Undo
          </button>
          <button onClick={handleResetSeries}>Reset Series</button>
        </div>
      </header>

      <DraftBoard
        game={game}
        currentStep={currentStep}
        characterMap={characterMap}
        previousGameBans={state.previousGameBans}
      />

      {draftComplete ? (
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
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
            <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
              <button onClick={() => handleNextGame("blue")}>
                Blue Wins → Next Game
              </button>
              <button onClick={() => handleNextGame("red")}>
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
    </div>
  );
}