import { useMemo, useState } from "react";
import type { Character, SeriesState } from "../types/draft";
import { canSelect } from "../engine/draftEngine";
import { getCharacterImage } from "../utils/characterImages";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";

interface CharacterPoolProps {
  characters: Character[];
  state: SeriesState;
  locked?: boolean;
  onSelect: (code: number) => void;
}

export function CharacterPool({
  characters,
  state,
  locked = false,
  onSelect,
}: CharacterPoolProps) {
  const [query, setQuery] = useState("");
  const { t } = useTranslation();

  const characterMap = useMemo(
    () => new Map(characters.map((c) => [c.code, c.name])),
    [characters]
  );

  const getName = (code: number) =>
    t(`characters.${code}`, {
      defaultValue: characterMap.get(code) ?? t("pool.unknown", { code }),
    });
  const translateReason = (reason?: string) => {
    if (reason === "Draft is already complete.") return t("pool.complete");
    if (reason === "Already banned or picked this game.") return t("pool.used");
    if (reason === "Forced ban; cannot be banned or picked.")
      return t("pool.forcedBan");
    if (reason === "Banned last game; forced into pickable pool this game.")
      return t("pool.previousBan");
    return reason;
  };

  const currentGame = state.games[state.currentGame - 1];
  const forcedBans = Array.isArray(currentGame?.forcedBans)
    ? currentGame.forcedBans
    : [];
  const previousGameBans = Array.isArray(state.previousGameBans)
    ? state.previousGameBans
    : [];

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = characters.filter((c) => {
    if (!normalizedQuery) return true;

    if (
      c.name.toLowerCase().includes(normalizedQuery) ||
      String(c.code).includes(query.trim())
    ) {
      return true;
    }

    const storeData = i18n.store?.data ?? {};
    return Object.values(storeData).some((namespaces) => {
      const charactersObj = Object.values(namespaces ?? {}).reduce<Record<string, string>>(
        (acc, bundle) => {
          const chars = (bundle as { characters?: Record<string, string> })?.characters;
          return chars ? { ...acc, ...chars } : acc;
        },
        {}
      );
      const translated = charactersObj[String(c.code)];
      return typeof translated === "string" && translated.toLowerCase().includes(normalizedQuery);
    });
  });

  return (
    <section className="mt-4">
      <input
        type="text"
        placeholder={t("pool.search")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-3 w-full max-w-xs rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400"
      />

      <div className="grid grid-cols-[repeat(auto-fill,minmax(125px,1fr))] gap-2">
        {filtered.map((char) => {
          const check = canSelect(state, char.code);
          const disabled = locked || !check.ok;
          const isForcedBanned = forcedBans.includes(char.code);
          const wasPrevBanned = previousGameBans.includes(char.code);
          const imgSrc = getCharacterImage(char.code);
          const name = getName(char.code);

          return (
            <button
              key={char.code}
              disabled={disabled}
              title={
                locked
                  ? t("pool.notYourTurn")
                  : (translateReason(check.reason) ?? `${char.code} - ${name}`)
              }
              onClick={() => onSelect(char.code)}
              className={`flex flex-col gap-1.5 rounded-md p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${isForcedBanned
                ? "border-2 border-red-600"
                : wasPrevBanned
                  ? "border-2 border-dashed border-amber-600"
                  : "border border-slate-400"
                } ${!disabled
                  ? "cursor-pointer bg-white text-slate-900 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  : "cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                }`}
            >
              <div>
                <div className="text-[11px] opacity-70">{char.code}</div>
                <div className="font-semibold">{name}</div>
              </div>

              {imgSrc && (
                <img
                  src={imgSrc}
                  alt={name}
                  className={`aspect-square w-full rounded-md border border-slate-400 object-cover dark:border-slate-600${!disabled ? "" : " opacity-[0.45]"
                    }`}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}