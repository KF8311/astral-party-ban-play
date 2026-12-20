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
import { SideSelectPage } from "./components/SideSelectPage";
import { LiveView } from "./components/LiveView";

const STORAGE_KEY = "astral-party-bp-series";
const TEAM_STORAGE_KEY = "astral-party-my-team";
const TEAM_NAMES_KEY = "astral-party-team-names";
const DEFAULT_MAPS: [string, string, string] = ["Map 1", "Map 2", "Map 3"];
const DEFAULT_TEAM_NAMES: Record<Team, string> = {
  blue: "Blue Team",
  red: "Red Team",
};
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

function loadInitialTeam(): Team | null {
  const saved = sessionStorage.getItem(TEAM_STORAGE_KEY);
  return saved === "blue" || saved === "red" ? saved : null;
}

function loadInitialTeamNames(): Record<Team, string> {
  try {
    const saved = localStorage.getItem(TEAM_NAMES_KEY);
    if (saved) return JSON.parse(saved) as Record<Team, string>;
  } catch {
    // ignore corrupt storage
  }
  return DEFAULT_TEAM_NAMES;
}

export default function App() {
  const [state, setState] = useState<SeriesState>(loadInitialState);
  const [myTeam, setMyTeam] = useState<Team | null>(loadInitialTeam);
  const [teamNames, setTeamNames] =
    useState<Record<Team, string>>(loadInitialTeamNames);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (myTeam) sessionStorage.setItem(TEAM_STORAGE_KEY, myTeam);
    else sessionStorage.removeItem(TEAM_STORAGE_KEY);
  }, [myTeam]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        if (e.newValue) {
          try {
            setState(JSON.parse(e.newValue) as SeriesState);
          } catch {
            // ignore corrupt storage
          }
        } else {
          // Another tab called Reset Series
          setState(createSeriesState("test-bo3", DEFAULT_MAPS));
        }
      }

      if (e.key === TEAM_NAMES_KEY) {
        if (e.newValue) {
          try {
            setTeamNames(JSON.parse(e.newValue) as Record<Team, string>);
          } catch {
            // ignore corrupt storage
          }
        } else {
          setTeamNames(DEFAULT_TEAM_NAMES);
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const characterMap = useMemo(
    () => new Map(characters.map((c) => [c.code, c])),
    []
  );

  const game = getCurrentGame(state);
  const currentStep = getCurrentStep(state);
  const draftComplete = currentStep === null;
  const isMyTurn = currentStep !== null && currentStep.team === myTeam;

  const handleConfirmTeam = (role: Team, name: string) => {
    setMyTeam(role);
    setTeamNames((prev) => {
      const next = { ...prev, [role]: name };
      localStorage.setItem(TEAM_NAMES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleSelect = (code: number) => {
    if (!isMyTurn) return;
    setState((prev) => applyAction(prev, code));
  };

  const handleUndo = () => {
    if (!isMyTurn) return;
    setState((prev) => undoLastAction(prev));
  };

  const handleResetSeries = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TEAM_NAMES_KEY);
    sessionStorage.removeItem(TEAM_STORAGE_KEY);
    setMyTeam(null);
    setTeamNames(DEFAULT_TEAM_NAMES);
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

  const handleReorderPicks = (team: Team, orderedCodes: number[]) => {
    if (myTeam && myTeam !== team) return;
    setState((prev) => {
      const current = getCurrentGame(prev);
      const updatedGame = {
        ...current,
        picks: { ...current.picks, [team]: orderedCodes },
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

  const popLive = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("view", "live");
    url.searchParams.delete("team");

    const features = [
      "popup=yes",
      "width=1280",
      "height=720",
      "left=100",
      "top=100",
      "resizable=yes",
      "scrollbars=yes",
    ].join(",");

    const popup = window.open(url.toString(), "astral-party-live", features);
    popup?.focus();
  };

  const blueScore = state.games.filter((g) => g.winner === "blue").length;
  const redScore = state.games.filter((g) => g.winner === "red").length;

  const isLiveView =
    new URLSearchParams(window.location.search).get("view") === "live";

  if (isLiveView) {
    return (
      <main className="w-full box-border bg-white p-2 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <LiveView
          game={game}
          blueScore={blueScore}
          redScore={redScore}
          characterMap={characterMap}
          teamNames={teamNames}
        />
      </main>
    );
  }

  if (!myTeam) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-[1920px] box-border bg-white p-5 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <SideSelectPage onConfirm={handleConfirmTeam} />
      </main>
    );
  }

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
            disabled={game.stepIndex === 0 || !isMyTurn}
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
        myTeam={myTeam}
        onReorderPicks={handleReorderPicks}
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
                {teamNames.blue} Wins → Next Game
              </button>
              <button
                className="rounded-md bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                onClick={() => handleNextGame("red")}
              >
                {teamNames.red} Wins → Next Game
              </button>
              <button
                className="rounded-md bg-slate-600 px-4 py-2 font-medium text-white transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-600"
                onClick={popLive}
              >
                Live!
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {!isMyTurn && currentStep && (
            <div className="mb-3 rounded-md bg-amber-100 p-3 text-center text-sm font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Waiting for {teamNames[currentStep.team]} to{" "}
              {currentStep.phase.toLowerCase()}...
            </div>
          )}
          <CharacterPool
            characters={characters}
            state={state}
            locked={!isMyTurn}
            onSelect={handleSelect}
          />
        </>
      )}
    </main>
  );
}