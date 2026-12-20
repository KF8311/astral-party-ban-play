import type { Character, DraftStep, GameState } from "../types/draft";
import { getCharacterImage } from "../utils/characterImages";

interface DraftBoardProps {
  game: GameState;
  currentStep: DraftStep | null;
  characterMap: Map<number, Character>;
  previousGameBans: number[];
  myTeam?: "blue" | "red";
}

export function DraftBoard({
  game,
  currentStep,
  characterMap,
  previousGameBans,
}: DraftBoardProps) {
  const getName = (code: number) => characterMap.get(code)?.name ?? `#${code}`;

  const renderCharacterRow = (
    codes: number[],
    prefix: string,
    isBanned = prefix.endsWith("b")
  ) => (
    <div className="mt-1.5 flex flex-wrap justify-center gap-2">
      {codes.map((code) => {
        const imgSrc = getCharacterImage(code);
        const name = getName(code);

        return (
          <div
            key={`${prefix}-${code}`}
            className="w-32 text-center text-xs"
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
        <div className="rounded-lg border-2 border-blue-600 p-3">
          <h3 className="mb-2 font-semibold text-blue-600">Blue Team</h3>
          <div className="mb-3">
            <strong>Bans ({game.bans.blue.length}/3):</strong>
            {renderCharacterRow(game.bans.blue, "bb")}
          </div>
          <div>
            <strong>Picks ({game.picks.blue.length}/4):</strong>
            {renderCharacterRow(game.picks.blue, "bp")}
          </div>
        </div>

        {/* Red Side */}
        <div className="rounded-lg border-2 border-red-600 p-3">
          <h3 className="mb-2 font-semibold text-red-600">Red Team</h3>
          <div className="mb-3">
            <strong>Bans ({game.bans.red.length}/3):</strong>
            {renderCharacterRow(game.bans.red, "rb")}
          </div>
          <div>
            <strong>Picks ({game.picks.red.length}/4):</strong>
            {renderCharacterRow(game.picks.red, "rp")}
          </div>
        </div>
      </div>
    </section>
  );
}