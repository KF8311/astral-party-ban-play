import { useState } from "react";
import type { Character, DraftStep, GameState } from "../types/draft";
import { getCharacterImage } from "../utils/characterImages";

interface DraftBoardProps {
  game: GameState;
  currentStep: DraftStep | null;
  characterMap: Map<number, Character>;
  previousGameBans: number[];
  myTeam?: "blue" | "red" | "spectator";
  onReorderPicks?: (team: "blue" | "red", orderedCodes: number[]) => void;
}

export function DraftBoard({
  game,
  currentStep,
  characterMap,
  previousGameBans,
  myTeam,
  onReorderPicks,
}: DraftBoardProps) {
  const [dragState, setDragState] = useState<{
    team: "blue" | "red";
    fromIndex: number;
  } | null>(null);
  const [dragOver, setDragOver] = useState<{
    team: "blue" | "red";
    toIndex: number;
  } | null>(null);

  const getName = (code: number) => characterMap.get(code)?.name ?? `#${code}`;

  const canDragTeam = (team: "blue" | "red") =>
    Boolean(onReorderPicks) && (!myTeam || myTeam === team);

  const handleDrop = (team: "blue" | "red", toIndex: number) => {
    if (!onReorderPicks || !dragState || dragState.team !== team) return;
    const { fromIndex } = dragState;
    setDragState(null);
    setDragOver(null);
    if (fromIndex === toIndex) return;

    const next = [...game.picks[team]];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onReorderPicks(team, next);
  };

  const renderCharacterRow = (
    codes: number[],
    prefix: string,
    options?: {
      isBanned?: boolean;
      team?: "blue" | "red";
    }
  ) => {
    const isBanned = options?.isBanned ?? prefix.endsWith("b");
    const team = options?.team;
    const draggableRow = team ? canDragTeam(team) : false;

    return (
      <div className="mt-1.5 flex flex-wrap justify-center gap-2">
        {codes.map((code, idx) => {
          const imgSrc = getCharacterImage(code);
          const name = getName(code);
          const isOver =
            draggableRow &&
            dragOver !== null &&
            dragOver.team === team &&
            dragOver.toIndex === idx;

          return (
            <div
              key={`${prefix}-${code}`}
              draggable={draggableRow}
              onDragStart={() => {
                if (!draggableRow || !team) return;
                setDragState({ team, fromIndex: idx });
              }}
              onDragOver={(e) => {
                if (!draggableRow || !team) return;
                e.preventDefault();
                if (
                  dragOver === null ||
                  dragOver.team !== team ||
                  dragOver.toIndex !== idx
                ) {
                  setDragOver({ team, toIndex: idx });
                }
              }}
              onDrop={(e) => {
                if (!draggableRow || !team) return;
                e.preventDefault();
                handleDrop(team, idx);
              }}
              onDragEnd={() => {
                setDragState(null);
                setDragOver(null);
              }}
              className={`w-32 rounded-md text-center text-xs transition-transform ${
                draggableRow ? "cursor-grab active:cursor-grabbing" : ""
              } ${isOver ? "ring-2 ring-amber-400 scale-[1.03]" : ""}`}
            >
              {imgSrc && (
                <div className="relative aspect-square w-full">
                  <img
                    src={imgSrc}
                    alt={name}
                    className={`h-full w-full rounded-md border border-slate-400 object-cover dark:border-slate-600${isBanned ? " opacity-50" : ""}`}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  {isBanned && (
                    <svg
                      viewBox="0 0 24 24"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <line
                        x1="4"
                        y1="4"
                        x2="20"
                        y2="20"
                        stroke="#dc2626"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <line
                        x1="20"
                        y1="4"
                        x2="4"
                        y2="20"
                        stroke="#dc2626"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </div>
              )}
              <div className="mt-0.5 wrap-break-word text-[20px] font-semibold leading-[1.2]">
                {name}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section className="mb-5">
      <div className="mb-3 rounded-lg bg-slate-800 p-3 text-center font-semibold text-slate-50">
        Game {game.game} — {game.map} |{" "}
        {currentStep
          ? `Step ${currentStep.step}/14: ${currentStep.phase} — ${currentStep.label}`
          : "Draft Complete — Set Turn Order & Pick Winner"}
      </div>

      {previousGameBans.length > 0 && (
        <div className="mb-3 text-[13px] text-amber-700 dark:text-amber-400">
          <strong>Previous Game Bans (Cannot ban this game, still pickable): </strong>
          {previousGameBans.map((c) => `${getName(c)} (${c})`).join(", ")}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Blue Side */}
        <div
          className={`rounded-lg border-2 p-3 ${
            currentStep?.team === "blue"
              ? "border-blue-600 ring-2 ring-blue-400"
              : "border-blue-600/50"
          }`}
        >
          <h3 className="mb-2 font-semibold text-blue-600">
            Blue Team {myTeam === "blue" && "(You)"}
          </h3>
          <div className="mb-3">
            <strong>Bans ({game.bans.blue.length}/3):</strong>
            {renderCharacterRow(game.bans.blue, "bb", { isBanned: true })}
          </div>
          <div>
            <strong>Picks ({game.picks.blue.length}/4):</strong>
            {renderCharacterRow(game.picks.blue, "bp", { team: "blue" })}
          </div>
        </div>

        {/* Red Side */}
        <div
          className={`rounded-lg border-2 p-3 ${
            currentStep?.team === "red"
              ? "border-red-600 ring-2 ring-red-400"
              : "border-red-600/50"
          }`}
        >
          <h3 className="mb-2 font-semibold text-red-600">
            Red Team {myTeam === "red" && "(You)"}
          </h3>
          <div className="mb-3">
            <strong>Bans ({game.bans.red.length}/3):</strong>
            {renderCharacterRow(game.bans.red, "rb", { isBanned: true })}
          </div>
          <div>
            <strong>Picks ({game.picks.red.length}/4):</strong>
            {renderCharacterRow(game.picks.red, "rp", { team: "red" })}
          </div>
        </div>
      </div>
    </section>
  );
}