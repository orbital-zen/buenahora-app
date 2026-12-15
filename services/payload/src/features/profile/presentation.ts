export const palettes = ["lila", "menta", "rosa", "cielo"] as const;
export const portraits = [
  "initials",
  "rizo",
  "onda",
  "corto",
  "largo",
] as const;
export function presentation(input: unknown) {
  const value = input as Record<string, unknown>;
  function field(key: string, max: number) {
    const raw = value?.[key];
    if (typeof raw !== "string" || raw.length > max)
      throw Error("Campo no válido");
    return raw.trim();
  }
  const name = field("name", 80);
  const palette = value.palette as (typeof palettes)[number];
  const portrait = value.portrait as (typeof portraits)[number];
  if (!name || !palettes.includes(palette) || !portraits.includes(portrait))
    throw Error("Perfil no válido");
  return {
    name,
    palette,
    portrait,
    pronouns: field("pronouns", 32),
    bio: field("bio", 160),
    approach: field("approach", 300),
    specialties: field("specialties", 300),
  };
}
export type Presentation = ReturnType<typeof presentation>;
