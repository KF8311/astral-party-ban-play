import { useState } from "react";
import { useTranslation } from "react-i18next";

interface SideSelectPageProps {
  onCreateRoom: (blueName: string) => void;
  creating: boolean;
  error: string | null;
}

export function SideSelectPage({
  onCreateRoom,
  creating,
  error,
}: SideSelectPageProps) {
  const [teamName, setTeamName] = useState("");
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

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={creating}
        onClick={() => onCreateRoom(teamName.trim() || t("create.blueTeam"))}
        className="w-full cursor-pointer rounded-md bg-slate-800 px-6 py-3 font-semibold text-slate-50 hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60"
      >
        {creating ? t("create.creating") : t("create.createRoom")}
      </button>
    </section>
  );
}
