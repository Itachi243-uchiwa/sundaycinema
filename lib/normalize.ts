/**
 * Normalise une chaîne pour la recherche : minuscules, accents retirés.
 * "Israël" / "ISRAEL" / "israël" deviennent tous "israel".
 */
export function normalizeSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesSearch(haystack: string, query: string): boolean {
  const q = normalizeSearch(query);
  if (!q) return true;
  return normalizeSearch(haystack).includes(q);
}
