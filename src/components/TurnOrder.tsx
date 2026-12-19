import type { Character, Team } from "../types/draft";

interface TurnOrderProps {
  team: Team;
  picks: number[];
  order: number[];
  characterMap: Map<number, Character>;
  onChangeOrder: (team: Team, orderedCodes: number[]) => void;
}

export function TurnOrder({
  team,
  picks,
  order,
  characterMap,
  onChangeOrder,
}: TurnOrderProps) {
  const getName = (code: number) => characterMap.get(code)?.name ?? `#${code}`;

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
    <div
      style={{
        border: `1px solid ${team === "blue" ? "#2563eb" : "#dc2626"}`,
        borderRadius: 8,
        padding: 12,
      }}
    >
      <h4 style={{ margin: "0 0 8px", textTransform: "capitalize" }}>
        {team} Turn Order ({order.length}/4)
      </h4>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
        {picks.map((code) => {
          const idx = order.indexOf(code);
          return (
            <button
              key={code}
              onClick={() => togglePick(code)}
              style={{
                padding: "6px 10px",
                borderRadius: 6,
                border: "1px solid #94a3b8",
                background: idx !== -1 ? "#0f172a" : "#f8fafc",
                color: idx !== -1 ? "#fff" : "#0f172a",
                cursor: "pointer",
              }}
            >
              {idx !== -1 ? `${idx + 1}. ` : ""}
              {getName(code)}
            </button>
          );
        })}
      </div>
      {order.length > 0 && (
        <button onClick={() => onChangeOrder(team, [])} style={{ fontSize: 12 }}>
          Clear Order
        </button>
      )}
    </div>
  );
}