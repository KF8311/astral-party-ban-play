import { useState } from "react";
import type { Team } from "../types/draft";

interface SideSelectPageProps {
  onConfirm: (role: Team, teamName: string) => void;
}

export function SideSelectPage({ onConfirm }: SideSelectPageProps) {
  const [selected, setSelected] = useState<Team>("blue");
  const [teamName, setTeamName] = useState("");

  const trimmedName = teamName.trim();
  const displayName =
    trimmedName || (selected === "blue" ? "Blue Team" : "Red Team");

  return (
    <section className="mx-auto max-w-md px-4 py-12 text-center">
      <div className="mb-6 rounded-lg bg-slate-800 p-4 font-semibold text-slate-50">
        Join Draft As
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setSelected("blue")}
          className={`cursor-pointer rounded-lg border-2 p-6 font-semibold transition-colors ${
            selected === "blue"
              ? "border-blue-600 bg-blue-600 text-white"
              : "border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950"
          }`}
        >
          Blue Team
        </button>

        <button
          type="button"
          onClick={() => setSelected("red")}
          className={`cursor-pointer rounded-lg border-2 p-6 font-semibold transition-colors ${
            selected === "red"
              ? "border-red-600 bg-red-600 text-white"
              : "border-red-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
          }`}
        >
          Red Team
        </button>
      </div>

      <div className="mb-6 text-left">
        <label
          htmlFor="team-name"
          className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          Team Name
        </label>
        <input
          id="team-name"
          type="text"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          placeholder={selected === "blue" ? "Blue Team" : "Red Team"}
          maxLength={24}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-slate-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      <button
        type="button"
        onClick={() => onConfirm(selected, displayName)}
        className="w-full cursor-pointer rounded-md bg-slate-800 px-6 py-3 font-semibold text-slate-50 hover:bg-slate-700"
      >
        Enter as {displayName}
      </button>
    </section>
  );
}