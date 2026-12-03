export function getAllowedOrigins(): string[] | string {
  const raw = process.env.CLIENT_ORIGIN?.trim();

  if (!raw || raw === "*") {
    return "*";
  }

  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}
