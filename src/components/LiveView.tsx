import type { Character, GameState } from "../types/draft";
import { getCharacterImage } from "../utils/characterImages";

interface LiveViewProps {
  game: GameState;
  blueScore: number;
  redScore: number;
  characterMap: Map<number, Character>;
}

export function LiveView({
  game,
  blueScore,
  redScore,
  characterMap,
}: LiveViewProps) {
  const getName = (code: number) => characterMap.get(code)?.name ?? `#${code}`;

  const renderPicks = (codes: number[], prefix: string) => (
    <div className="flex flex-wrap justify-center gap-3">
      {codes.map((code) => {
        const imgSrc = getCharacterImage(code);
        const name = getName(code);

        return (
          <div key={`${prefix}-${code}`} className="w-32 text-center">
            {imgSrc && (
              <img
                src={imgSrc}
                alt={name}
                className="aspect-square w-full rounded-md border border-slate-400 object-cover dark:border-slate-600"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            )}
            <div className="mt-1 wrap-break-word text-lg font-semibold leading-tight">
              {name}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <section className="flex min-h-[85vh] flex-col items-center justify-center gap-6">
      <div className="text-sm font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Game {game.game} — {game.map}
      </div>

      <div className="grid w-full grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_auto_1fr]">
        {/* Blue Picks */}
        <div className="rounded-xl border-2 border-blue-600 p-5">
          <h2 className="mb-4 text-center text-2xl font-bold text-blue-600">
            Blue Team
          </h2>
          {renderPicks(game.picks.blue, "live-bp")}
        </div>

        {/* Center Score */}
        <div className="flex items-center justify-center gap-4 px-4 text-center">
          <span className="text-6xl font-extrabold text-blue-600">
            {blueScore}
          </span>
          <span className="text-4xl font-bold text-slate-400">-</span>
          <span className="text-6xl font-extrabold text-red-600">
            {redScore}
          </span>
        </div>

        {/* Red Picks */}
        <div className="rounded-xl border-2 border-red-600 p-5">
          <h2 className="mb-4 text-center text-2xl font-bold text-red-600">
            Red Team
          </h2>
          {renderPicks(game.picks.red, "live-rp")}
        </div>
      </div>
    </section>
  );
}