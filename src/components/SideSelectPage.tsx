import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AVAILABLE_MAP_IDS } from "../data/rules";
import type { MapSelection } from "../types/draft";

interface SideSelectPageProps {
  onCreateRoom: (blueName: string, maps: MapSelection) => void;
  creating: boolean;
  error: string | null;
}

export function SideSelectPage({
  onCreateRoom,
  creating,
  error,
}: SideSelectPageProps) {
  const [teamName, setTeamName] = useState("");
  const [maps, setMaps] = useState<MapSelection>([
    AVAILABLE_MAP_IDS[0],
    AVAILABLE_MAP_IDS[1],
    AVAILABLE_MAP_IDS[2],
  ]);
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-md px-4 py-12 text-center">
      <div className="mb-6 rounded-lg bg-slate-800 p-4 font-semibold text-slate-50">
        {t("create.title")}
      </div>
      <p className="mb-6 text-sm text-slate-600 dark:text-slate-300">
        {t("create.description")}
      </p>

      <div className="mb-6 text-left">
        <label
          htmlFor="team-name"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {t("create.blueTeamName")}
        </label>
        <input
          id="team-name"
          type="text"
          value={teamName}
          onChange={(event) => setTeamName(event.target.value)}
          placeholder={t("create.blueTeam")}
          maxLength={24}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-slate-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      <fieldset className="mb-6 space-y-3 text-left">
        <legend className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          {t("create.mapSelection")}
        </legend>
        {maps.map((map, gameIndex) => (
          <label
            key={gameIndex}
            className="block text-sm text-slate-700 dark:text-slate-300"
          >
            <span className="mb-1 block">{t(`create.game${gameIndex + 1}`)}</span>
            <select
              value={map}
              onChange={(event) => {
                const nextMaps: MapSelection = [...maps];
                nextMaps[gameIndex] = event.target.value;
                setMaps(nextMaps);
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-slate-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {AVAILABLE_MAP_IDS.map((mapId) => (
                <option key={mapId} value={mapId}>
                  {t(`maps.${mapId}`)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={creating}
        onClick={() =>
          onCreateRoom(teamName.trim() || t("create.blueTeam"), maps)
        }
        className="w-full cursor-pointer rounded-md bg-slate-800 px-6 py-3 font-semibold text-slate-50 hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60"
      >
        {creating ? t("create.creating") : t("create.createRoom")}
      </button>
    </section>
  );
}
