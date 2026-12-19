import { useState } from "react";
import type { Character, SeriesState } from "../types/draft";
import { canSelect } from "../engine/draftEngine";

const characterImages = import.meta.glob("../img/characters/*.png", {
  eager: true,
  import: "default",
}) as Record<string, string>;

function getCharacterImage(code: number): string | undefined {
  return characterImages[`../img/characters/${code}.png`];
}

interface CharacterPoolProps {
  characters: Character[];
  state: SeriesState;
  onSelect: (code: number) => void;
}

export function CharacterPool({
  characters,
  state,
  onSelect,
}: CharacterPoolProps) {
  const [query, setQuery] = useState("");

  const filtered = characters.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      String(c.code).includes(query)
  );

  return (
    <div style={{ marginTop: 16 }}>
      <input
        type="text"
        placeholder="Search by name or code (e.g. 101 or Mimi)..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{
          width: "100%",
          maxWidth: 320,
          padding: "8px 12px",
          marginBottom: 12,
          borderRadius: 6,
          border: "1px solid #cbd5e1",
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(125px, 1fr))",
          gap: 8,
        }}
      >
        {filtered.map((char) => {
          const check = canSelect(state, char.code);
          const wasPrevBanned = state.previousGameBans.includes(char.code);
          const imgSrc = getCharacterImage(char.code);

          return (
            <div
              key={char.code}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              <button
                disabled={!check.ok}
                title={check.reason ?? `${char.code} - ${char.name}`}
                onClick={() => onSelect(char.code)}
                style={{
                  padding: "10px 8px",
                  borderRadius: 6,
                  border: wasPrevBanned ? "2px dashed #d97706" : "1px solid #94a3b8",
                  background: check.ok ? "#ffffff" : "#e2e8f0",
                  color: check.ok ? "#0f172a" : "#64748b",
                  cursor: check.ok ? "pointer" : "not-allowed",
                  textAlign: "left",
                }}
              >
                <div style={{ fontSize: 11, opacity: 0.7 }}>{char.code}</div>
                <div style={{ fontWeight: 600 }}>{char.name}</div>
              </button>

              {imgSrc && (
                <img
                  src={imgSrc}
                  alt={char.name}
                  style={{
                    width: "100%",
                    aspectRatio: "1 / 1",
                    objectFit: "cover",
                    borderRadius: 6,
                    border: "1px solid #94a3b8",
                    opacity: check.ok ? 1 : 0.45,
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}