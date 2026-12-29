import { useEffect, useMemo, useRef, useState } from "react";
import charactersData from "./data/characters.json";
import type {
  BestOf,
  Character,
  MapSelection,
  SeriesState,
  Team,
} from "./types/draft";
import type { RoomAccess, RoomEvent, RoomServerMessage } from "./types/room";
import {
  getCurrentGame,
  getCurrentStep,
  normalizeSeriesState,
} from "./engine/draftEngine";
import { DraftBoard } from "./components/DraftBoard";
import { CharacterPool } from "./components/CharacterPool";
import { TurnOrder } from "./components/TurnOrder";
import { SideSelectPage } from "./components/SideSelectPage";
import { LiveView } from "./components/LiveView";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

const ACCESS_STORAGE_KEY = "astral-party-room-access";
const DEFAULT_TEAM_NAMES: Record<Team, string> = {
  blue: "Blue Team",
  red: "Red Team",
};
const LANG_ORDER = ["en", "zh_tw", "zh_cn"] as const;
const LANG_LABELS: Record<string, string> = {
  en: "EN",
  zh_tw: "繁中",
  zh_cn: "简中",
};
const characters = charactersData as Character[];

interface CreatedRoom {
  roomId: string;
  tokens: Record<Team, string>;
  state: SeriesState;
  teamNames: Record<Team, string>;
}

function saveAccess(access: RoomAccess) {
  sessionStorage.setItem(ACCESS_STORAGE_KEY, JSON.stringify(access));
}

function loadInitialAccess(): RoomAccess | null {
  const url = new URL(window.location.href);
  const roomId = url.searchParams.get("room");
  if (url.searchParams.get("view") === "live") {
    return { roomId: roomId ?? "", liveView: true, viewOnly: true };
  }

  const token =
    new URLSearchParams(url.hash.slice(1)).get("token") ??
    url.searchParams.get("token");
  if (roomId) {
    if (!token) return { roomId, liveView: false, viewOnly: true };
    const access = { roomId, teamToken: token, liveView: false, viewOnly: false };
    saveAccess(access);
    return access;
  }

  try {
    const saved = sessionStorage.getItem(ACCESS_STORAGE_KEY);
    if (saved) return JSON.parse(saved) as RoomAccess;
  } catch {
    sessionStorage.removeItem(ACCESS_STORAGE_KEY);
  }
  return null;
}

function createRoomLink(roomId: string, token: string) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("room", roomId);
  url.hash = new URLSearchParams({ token }).toString();
  return url.toString();
}

function createLiveLink(roomId: string, language: string) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("view", "live");
  url.searchParams.set("room", roomId);
  url.searchParams.set("lang", language);
  url.hash = "";
  return url.toString();
}

function createReadOnlyLink(roomId: string) {
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("room", roomId);
  url.hash = "";
  return url.toString();
}

function translateServerError(t: TFunction, message: string) {
  const keyByMessage: Record<string, string> = {
    "It is not your team's turn.": "app.serverTeamTurn",
    "A valid character code is required.": "app.serverInvalidCode",
    "That character code is not in the draft pool.": "app.serverCodePool",
    "You can only reorder your own team's picks.": "app.serverReorder",
    "You can only set your own team's turn order.": "app.serverTurnOrder",
    "Turn order must contain only unique picks from your team.": "app.serverTurnOrderUnique",
    "Finish the current draft before starting the next game.": "app.serverFinishDraft",
    "Only the Blue team can reset the series.": "app.serverReset",
    "A valid team name is required.": "app.serverTeamName",
    "Team names must be between 1 and 24 characters.": "app.serverTeamNameLength",
    "Unknown room event.": "app.serverUnknownEvent",
    "This room no longer exists.": "app.serverRoomMissing",
    "Your team token is invalid for this connection.": "app.serverInvalidToken",
    "The room event could not be applied.": "app.serverEventFailed",
    "This team already has an active connection.": "app.serverActiveConnection",
  };
  return keyByMessage[message] ? t(keyByMessage[message]) : message;
}

export default function App() {
  const { t, i18n } = useTranslation();

  const [access, setAccess] = useState<RoomAccess | null>(loadInitialAccess);
  const [state, setState] = useState<SeriesState | null>(null);
  const [role, setRole] = useState<Team | "spectator" | null>(null);
  const [teamNames, setTeamNames] =
    useState<Record<Team, string>>(DEFAULT_TEAM_NAMES);
  const [teamNameDraft, setTeamNameDraft] = useState("");
  const [creating, setCreating] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const teamNameDirty = useRef(false);
  const teamNameDraftValue = useRef("");
  const invalidAccess =
    access !== null &&
    (!access.roomId ||
      (!access.liveView && !access.viewOnly && !access.teamToken));

  useEffect(() => {
    if (!access?.liveView) return;
    const requestedLanguage = new URLSearchParams(window.location.search).get(
      "lang"
    );
    const language = LANG_ORDER.find((item) => item === requestedLanguage);
    if (language && i18n.resolvedLanguage !== language) {
      void i18n.changeLanguage(language);
    }
  }, [access?.liveView, i18n]);

  useEffect(() => {
    if (!access || invalidAccess) return;

    let disposed = false;
    let reconnectTimer: number | undefined;
    let socket: WebSocket;

    const connect = () => {
      const url = new URL("/ws", window.location.href);
      url.protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      url.searchParams.set("room", access.roomId);
      if (access.liveView) {
        url.searchParams.set("view", "live");
      } else if (access.viewOnly) {
        url.searchParams.set("view", "board");
      } else if (access.teamToken) {
        url.searchParams.set("token", access.teamToken);
      }

      socket = new WebSocket(url);
      socketRef.current = socket;
      socket.addEventListener("open", () => {
        if (!disposed) setConnected(true);
      });
      socket.addEventListener("message", (event) => {
        try {
          const message = JSON.parse(String(event.data)) as RoomServerMessage;
          if (message.type === "snapshot") {
            setState(normalizeSeriesState(message.state));
            setTeamNames(message.teamNames);
            setRole(message.role);
            if (message.role === "spectator") {
              setTeamNameDraft("");
              teamNameDraftValue.current = "";
              teamNameDirty.current = false;
            } else {
              const serverName = message.teamNames[message.role];
              if (!teamNameDirty.current || serverName === teamNameDraftValue.current) {
                setTeamNameDraft(serverName);
                teamNameDraftValue.current = serverName;
                teamNameDirty.current = false;
              }
            }
            setConnectionError(null);
          } else if (message.type === "error") {
            setConnectionError(translateServerError(t, message.message));
          }
        } catch {
          setConnectionError(t("app.invalidResponse"));
        }
      });
      socket.addEventListener("close", (event) => {
        if (disposed) return;
        setConnected(false);
        if (event.code === 4002) {
          setConnectionError(
            t("app.activeConnection")
          );
          return;
        }
        reconnectTimer = window.setTimeout(connect, 1000);
      });
      socket.addEventListener("error", () => {
        setConnectionError(t("app.connectFailed"));
      });
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer);
      socket?.close();
      socketRef.current = null;
    };
  }, [access, invalidAccess, t]);

  const characterMap = useMemo(
    () => new Map(characters.map((character) => [character.code, character])),
    []
  );
  const game = state ? getCurrentGame(state) : null;
  const currentStep = state ? getCurrentStep(state) : null;
  const isMyTurn =
    role !== null &&
    role !== "spectator" &&
    currentStep !== null &&
    currentStep.team === role;

  const sendEvent = (event: RoomEvent) => {
    const socket = socketRef.current;
    if (
      !access?.teamToken ||
      !socket ||
      socket.readyState !== WebSocket.OPEN
    ) {
      setConnectionError(t("app.notConnected"));
      return;
    }
    socket.send(
      JSON.stringify({ ...event, teamToken: access.teamToken })
    );
  };

  const handleCreateRoom = async (
    blueName: string,
    redName: string,
    maps: MapSelection,
    bestOf: BestOf
  ) => {
    setCreating(true);
    setConnectionError(null);
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ blueName, redName, maps, bestOf }),
      });
      const result = (await response.json().catch(() => null)) as
        | CreatedRoom
        | { error?: string }
        | null;
      if (!response.ok || !result || !("tokens" in result)) {
        throw new Error(
          result && "error" in result && result.error
            ? result.error
            : t("app.invalidBackend")
        );
      }

      const nextAccess: RoomAccess = {
        roomId: result.roomId,
        teamToken: result.tokens.blue,
        shareTokens: result.tokens,
        liveView: false,
        viewOnly: false,
      };
      saveAccess(nextAccess);
      setState(normalizeSeriesState(result.state));
      setTeamNames(result.teamNames);
      setAccess(nextAccess);
    } catch (error) {
      setConnectionError(
        translateServerError(
          t,
          error instanceof Error ? error.message : t("app.createFailed")
        )
      );
    } finally {
      setCreating(false);
    }
  };

  const handleUndo = () => {
    if (isMyTurn) sendEvent({ type: "undo" });
  };

  const handleResetSeries = () => {
    if (role === "blue") sendEvent({ type: "reset" });
  };

  const handleSwap = () => {
    if (role === "blue") sendEvent({ type: "swap" });
  };

  const handleSelect = (code: number) => {
    if (isMyTurn) sendEvent({ type: "action", code });
  };

  const handleTurnOrder = (team: Team, orderedCodes: number[]) => {
    if (role === team) {
      sendEvent({ type: "turnOrder", team, orderedCodes });
    }
  };

  const handleReorderPicks = (team: Team, orderedCodes: number[]) => {
    if (role === team) {
      sendEvent({ type: "reorderPicks", team, orderedCodes });
    }
  };

  const handleNextGame = (winner: Team) => {
    if (state && role !== null && role !== "spectator") {
      sendEvent({ type: "nextGame", winner });
    }
  };

  const handleTeamNameBlur = () => {
    if (role !== null && role !== "spectator") {
      const name = teamNameDraft.trim();
      if (!name) {
        setTeamNameDraft(teamNames[role]);
        teamNameDraftValue.current = teamNames[role];
        teamNameDirty.current = false;
        return;
      }
      setTeamNameDraft(name);
      teamNameDraftValue.current = name;
      sendEvent({ type: "setTeamName", name });
    }
  };

  const popLive = () => {
    if (!access?.roomId) return;
    const popup = window.open(
      createLiveLink(access.roomId, i18n.resolvedLanguage ?? "en"),
      "astral-party-live",
      [
        "popup=yes",
        "width=1280",
        "height=720",
        "left=100",
        "top=100",
        "resizable=yes",
        "scrollbars=yes",
      ].join(",")
    );
    popup?.focus();
  };

  if (invalidAccess) {
    return (
      <main className="min-h-screen bg-white p-5 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <p role="alert">{t("app.invalidAccess")}</p>
      </main>
    );
  }

  if (access?.liveView) {
    if (!game || !state) {
      return (
        <main className="min-h-screen bg-white p-4 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
          <p role="status">{connected ? t("app.loadingLive") : t("app.connectingLive")}</p>
          {connectionError && <p role="alert">{connectionError}</p>}
        </main>
      );
    }
    return (
      <main className="w-full box-border bg-white p-2 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <LiveView
          game={game}
          currentStep={currentStep}
          blueScore={state.games.filter((item) => item.winner === "blue").length}
          redScore={state.games.filter((item) => item.winner === "red").length}
          characterMap={characterMap}
          teamNames={teamNames}
        />
      </main>
    );
  }

  if (!access) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-[1920px] box-border bg-white p-5 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <SideSelectPage
          onCreateRoom={handleCreateRoom}
          creating={creating}
          error={connectionError}
        />
      </main>
    );
  }

  if (!state || !game) {
    return (
      <main className="min-h-screen bg-white p-5 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <p role="status">{connected ? t("app.loadingRoom") : t("app.connectingRoom")}</p>
        {connectionError && <p role="alert">{connectionError}</p>}
      </main>
    );
  }

  const draftComplete = currentStep === null;
  const shareTokens = access.shareTokens;

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1920px] box-border bg-white p-5 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">
          {t("app.title")}
        </h1>
        {role === "spectator" && (
          <span className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {t("app.viewOnly")}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {role && role !== "spectator" && (
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">{t("app.yourTeamName")}</span>
              <input
                value={teamNameDraft}
                onChange={(event) => {
                  const name = event.target.value;
                  teamNameDirty.current = true;
                  teamNameDraftValue.current = name;
                  setTeamNameDraft(name);
                }}
                onBlur={handleTeamNameBlur}
                maxLength={24}
                aria-label={t("app.yourTeamName")}
                className="w-36 rounded-md border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
          )}
          {shareTokens && (
            <details className="relative">
              <summary className="cursor-pointer rounded-md bg-slate-600 px-3 py-2 text-sm font-medium text-white">
                {t("app.shareRoom")}
              </summary>
              <div className="absolute right-0 z-10 mt-2 grid w-80 gap-2 rounded-md border border-slate-300 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                <label className="grid gap-1 text-xs font-medium">
                  {t("app.readOnlyLink")}
                  <input
                    readOnly
                    value={createReadOnlyLink(access.roomId)}
                    onFocus={(event) => event.currentTarget.select()}
                    className="w-full rounded border border-slate-300 bg-slate-50 p-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium">
                  {t("app.blueTeamLink")}
                  <input
                    readOnly
                    value={createRoomLink(access.roomId, shareTokens.blue)}
                    onFocus={(event) => event.currentTarget.select()}
                    className="w-full rounded border border-slate-300 bg-slate-50 p-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium">
                  {t("app.redTeamLink")}
                  <input
                    readOnly
                    value={createRoomLink(access.roomId, shareTokens.red)}
                    onFocus={(event) => event.currentTarget.select()}
                    className="w-full rounded border border-slate-300 bg-slate-50 p-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium">
                  {t("app.liveLink")}
                  <input
                    readOnly
                    value={createLiveLink(
                      access.roomId,
                      i18n.resolvedLanguage ?? "en"
                    )}
                    onFocus={(event) => event.currentTarget.select()}
                    className="w-full rounded border border-slate-300 bg-slate-50 p-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </label>
              </div>
            </details>
          )}
          {role !== "spectator" && (
            <button
              className="rounded-md bg-slate-600 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700"
              onClick={popLive}
            >
              {t("app.live")}
            </button>
          )}
          <button
            className="rounded-md bg-slate-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={handleUndo}
            disabled={game.stepIndex === 0 || !isMyTurn}
          >
            {t("app.undo")}
          </button>
          {role === "blue" && (
            <>
              <button
                className="rounded-md bg-slate-200 px-3 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                onClick={handleSwap}
              >
                {t("app.swap")}
              </button>
              <button
                className="rounded-md bg-slate-200 px-3 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                onClick={handleResetSeries}
              >
                {t("app.resetSeries")}
              </button>
            </>
          )}
          <select
            aria-label="Language"
            value={i18n.resolvedLanguage ?? "en"}
            onChange={(e) => void i18n.changeLanguage(e.target.value)}
            className="rounded-md border border-slate-300 bg-slate-200 px-3 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {LANG_ORDER.map((lang) => (
              <option key={lang} value={lang}>
                {LANG_LABELS[lang]}
              </option>
            ))}
          </select>
        </div>
      </header>

      {!connected && (
        <div className="mb-3 rounded-md bg-amber-100 p-3 text-center text-sm font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          {t("app.reconnecting")}
        </div>
      )}
      {connectionError && (
        <div
          role="alert"
          className="mb-3 rounded-md bg-red-100 p-3 text-center text-sm font-medium text-red-800 dark:bg-red-950 dark:text-red-300"
        >
          {connectionError}
        </div>
      )}

      <DraftBoard
        game={game}
        currentStep={currentStep}
        characterMap={characterMap}
        previousGameBans={state.previousGameBans}
        myTeam={role ?? undefined}
        onReorderPicks={role === "blue" || role === "red" ? handleReorderPicks : undefined}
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
              readOnly={role === "spectator"}
            />
            <TurnOrder
              team="red"
              picks={game.picks.red}
              order={game.turnOrder.red}
              characterMap={characterMap}
              onChangeOrder={handleTurnOrder}
              readOnly={role === "spectator"}
            />
          </div>

          {role !== "spectator" && (
            <div className="mt-2 flex flex-wrap gap-3">
              <button
                className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => handleNextGame("blue")}
                disabled={!role}
              >
                {t(
                  state.currentGame < state.bestOf
                    ? "app.blueWins"
                    : "app.blueWinsFinal",
                  { team: teamNames.blue }
                )}
              </button>
              <button
                className="rounded-md bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => handleNextGame("red")}
                disabled={!role}
              >
                {t(
                  state.currentGame < state.bestOf
                    ? "app.redWins"
                    : "app.redWinsFinal",
                  { team: teamNames.red }
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {currentStep && !isMyTurn && (
            <div className="mb-3 rounded-md bg-amber-100 p-3 text-center text-sm font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {t("app.waiting", {
                team: teamNames[currentStep.team],
                phase: currentStep.phase.toLowerCase(),
              })}
            </div>
          )}
          <CharacterPool
            characters={characters}
            state={state}
            locked={!isMyTurn || !connected}
            onSelect={handleSelect}
          />
        </>
      )}
    </main>
  );
}
