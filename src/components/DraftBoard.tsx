import type { Character, DraftStep, GameState } from "../types/draft";

interface DraftBoardProps {
  game: GameState;
  currentStep: DraftStep | null;
  characterMap: Map<number, Character>;
  previousGameBans: number[];
}

export function DraftBoard({
  game,
  currentStep,
  characterMap,
  previousGameBans,
}: DraftBoardProps) {
  const getName = (code: number) => characterMap.get(code)?.name ?? `#${code}`;

  return (
    <div style={{ marginBottom: 20 }}>
      <div
        style={{
          padding: 12,
          marginBottom: 12,
          borderRadius: 8,
          background: "#1e293b",
          color: "#f8fafc",
          textAlign: "center",
          fontWeight: 600,
        }}
      >
        Game {game.game} — {game.map} |{" "}
        {currentStep
          ? `Step ${currentStep.step}/14: ${currentStep.phase} — ${currentStep.label}`
          : "Draft Complete — Set Turn Order & Pick Winner"}
      </div>

      {previousGameBans.length > 0 && (
        <div style={{ fontSize: 13, marginBottom: 12, color: "#b45309" }}>
          <strong>Previous Game Bans (Cannot ban this game, still pickable): </strong>
          {previousGameBans.map((c) => `${getName(c)} (${c})`).join(", ")}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Blue Side */}
        <div style={{ border: "2px solid #2563eb", borderRadius: 8, padding: 12 }}>
          <h3 style={{ margin: "0 0 8px", color: "#2563eb" }}>Blue Team</h3>
          <div>
            <strong>Bans ({game.bans.blue.length}/3):</strong>
            <ul>
              {game.bans.blue.map((code) => (
                <li key={`bb-${code}`}>
                  {code} — {getName(code)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <strong>Picks ({game.picks.blue.length}/4):</strong>
            <ul>
              {game.picks.blue.map((code) => (
                <li key={`bp-${code}`}>
                  {code} — {getName(code)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Red Side */}
        <div style={{ border: "2px solid #dc2626", borderRadius: 8, padding: 12 }}>
          <h3 style={{ margin: "0 0 8px", color: "#dc2626" }}>Red Team</h3>
          <div>
            <strong>Bans ({game.bans.red.length}/3):</strong>
            <ul>
              {game.bans.red.map((code) => (
                <li key={`rb-${code}`}>
                  {code} — {getName(code)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <strong>Picks ({game.picks.red.length}/4):</strong>
            <ul>
              {game.picks.red.map((code) => (
                <li key={`rp-${code}`}>
                  {code} — {getName(code)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}