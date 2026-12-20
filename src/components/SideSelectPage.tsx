import { useState } from "react";
import type { Team } from "../types/draft";

interface SideSelectPageProps {
  onConfirm: (role: Team) => void;
}

export function SideSelectPage({ onConfirm }: SideSelectPageProps) {
  const [selected, setSelected] = useState<Team>("blue");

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

      <button
        type="button"
        onClick={() => onConfirm(selected)}
        className="w-full cursor-pointer rounded-md bg-slate-800 px-6 py-3 font-semibold text-slate-50 hover:bg-slate-700"
      >
        Enter as {selected === "blue" ? "Blue" : "Red"}
      </button>
    </section>
  );
}