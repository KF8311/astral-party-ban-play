import type { Character, Team } from "../types/draft";
import { useTranslation } from "react-i18next";

interface TurnOrderProps {
  team: Team;
  picks: number[];
  order: number[];
  characterMap: Map<number, Character>;
  onChangeOrder: (team: Team, orderedCodes: number[]) => void;
  readOnly?: boolean;
}

export function TurnOrder({
  team,
  picks,
  order,
  characterMap,
  onChangeOrder,
  readOnly = false,
}: TurnOrderProps) {
  const { t } = useTranslation();
  const getName = (code: number) =>
    t(`characters.${code}`, {
      defaultValue: characterMap.get(code)?.name ?? t("pool.unknown", { code }),
    });

  const togglePick = (code: number) => {
    if (order.includes(code)) {
      onChangeOrder(
        team,
        order.filter((c) => c !== code)
      );
    } else if (order.length < picks.length) {
      onChangeOrder(team, [...order, code]);
    }
  };

  return (
    <section
      className={`rounded-lg border p-3 ${team === "blue" ? "border-blue-600" : "border-red-600"
        }`}
    >
      <h2 className="mb-2 text-base font-semibold capitalize">
        {t("turnOrder.title", {
          team: t(`turnOrder.${team}`),
          count: order.length,
        })}
      </h2>
      <div className="mb-2 flex flex-wrap gap-2">
        {picks.map((code) => {
          const idx = order.indexOf(code);
          return (
            <button
              key={code}
              disabled={readOnly}
              onClick={() => togglePick(code)}
              className={`rounded-md border border-slate-400 px-2.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed ${idx !== -1
                ? "bg-slate-900 text-white dark:bg-slate-700"
                : "bg-slate-50 text-slate-900 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                }`}
            >
              {idx !== -1 ? `${idx + 1}. ` : ""}
              {getName(code)}
            </button>
          );
        })}
      </div>
      {order.length > 0 && !readOnly && (
        <button
          className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          onClick={() => onChangeOrder(team, [])}
        >
          {t("turnOrder.clear")}
        </button>
      )}
    </section>
  );
}