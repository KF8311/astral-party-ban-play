const characterImages = import.meta.glob("../img/characters/*.png", {
  eager: true,
  import: "default",
}) as Record<string, string>;

export function getCharacterImage(code: number): string | undefined {
  return characterImages[`../img/characters/${code}.png`];
}