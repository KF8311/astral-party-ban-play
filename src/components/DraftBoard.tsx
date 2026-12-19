import type { Character, DraftStep, GameState } from "../types/draft";
import { getCharacterImage } from "../utils/characterImages";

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

  const renderCharacterRow = (
    codes: number[],
    prefix: string,
    isBanned = prefix.endsWith("b")
  ) => (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
      {codes.map((code) => {
        const imgSrc = getCharacterImage(code);
        const name = getName(code);

        return (
          <div
            key={`${prefix}-${code}`}
            style={{ width: 64, textAlign: "center", fontSize: 12 }}
          >
            {imgSrc && (
              <div style={{ position: "relative", width: "100%", aspectRatio: "1 / 1" }}>
                <img
                  src={imgSrc}
                  alt={name}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    borderRadius: 6,
                    border: "1px solid #94a3b8",
                    opacity: isBanned ? 0.5 : 1,
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                {isBanned && (
                  <svg
                    viewBox="0 0 24 24"
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      pointerEvents: "none",
                    }}
                  >
                    <line
                      x1="4"
                      y1="4"
                      x2="20"
                      y2="20"
                      stroke="#dc2626"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1="20"
                      y1="4"
                      x2="4"
                      y2="20"
                      stroke="#dc2626"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
            )}
            <div style={{ marginTop: 2, wordBreak: "break-word" }}>
              {name}
            </div>
          </div>
        );
      })}
    </div>
  );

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
          <div style={{ marginBottom: 12 }}>
            <strong>Bans ({game.bans.blue.length}/3):</strong>
            {renderCharacterRow(game.bans.blue, "bb")}
          </div>
          <div>
            <strong>Picks ({game.picks.blue.length}/4):</strong>
            {renderCharacterRow(game.picks.blue, "bp")}
          </div>
        </div>

        {/* Red Side */}
        <div style={{ border: "2px solid #dc2626", borderRadius: 8, padding: 12 }}>
          <h3 style={{ margin: "0 0 8px", color: "#dc2626" }}>Red Team</h3>
          <div style={{ marginBottom: 12 }}>
            <strong>Bans ({game.bans.red.length}/3):</strong>
            {renderCharacterRow(game.bans.red, "rb")}
          </div>
          <div>
            <strong>Picks ({game.picks.red.length}/4):</strong>
            {renderCharacterRow(game.picks.red, "rp")}
          </div>
        </div>
      </div>
    </div>
  );
}