import type { Character, GameState, Team } from "../types/draft";
import { getCharacterImage } from "../utils/characterImages";
import { useTranslation } from "react-i18next";

interface LiveViewProps {
    game: GameState;
    blueScore: number;
    redScore: number;
    characterMap: Map<number, Character>;
    teamNames: Record<Team, string>;
}

export function LiveView({
    game,
    blueScore,
    redScore,
    characterMap,
    teamNames,
}: LiveViewProps) {
    const { t } = useTranslation();
    const getName = (code: number) =>
        t(`characters.${code}`, {
            defaultValue: characterMap.get(code)?.name ?? t("pool.unknown", { code }),
        });

    const renderPicks = (codes: number[], prefix: string) => (
        <div className="flex flex-nowrap justify-center gap-2">
            {codes.map((code) => {
                const imgSrc = getCharacterImage(code);
                const name = getName(code);

                return (
                    <div key={`${prefix}-${code}`} className="w-20 shrink-0 text-center">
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
                        <div className="mt-0.5 truncate text-xs font-semibold leading-tight">
                            {name}
                        </div>
                    </div>
                );
            })}
        </div>
    );

    return (
        <section className="flex w-full flex-col items-center gap-2">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t("live.gameMap", { game: game.game, map: game.map })}
            </div>

            <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3">
                {/* Blue Picks */}
                <div className="rounded-xl border-2 border-blue-600 p-2">
                    <h2 className="mb-1.5 text-center text-xl font-bold text-blue-600">
                        {teamNames.blue}
                    </h2>
                    {renderPicks(game.picks.blue, "live-bp")}
                </div>

                {/* Center Score */}
                <div className="flex items-center justify-center gap-2 px-2 text-center">
                    <span className="text-4xl font-extrabold text-blue-600">
                        {blueScore}
                    </span>
                    <span className="text-2xl font-bold text-slate-400">-</span>
                    <span className="text-4xl font-extrabold text-red-600">
                        {redScore}
                    </span>
                </div>

                {/* Red Picks */}
                <div className="rounded-xl border-2 border-red-600 p-2">
                    <h2 className="mb-1.5 text-center text-xl font-bold text-red-600">
                        {teamNames.red}
                    </h2>
                    {renderPicks(game.picks.red, "live-rp")}
                </div>
            </div>
        </section>
    );
}