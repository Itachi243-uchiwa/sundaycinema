import Papa from "papaparse";
import { Guest } from "./types";

const NAME_KEYS = ["nom_complet", "nom complet", "nom", "name", "full name", "fullname"];
const TICKET_KEYS = ["type_billet", "type billet", "ticket_type", "type", "billet", "category", "categorie"];
const SEATS_KEYS = [
  "nombre_places",
  "nombre de places",
  "places",
  "nb_places",
  "seats",
  "seats_count",
  "number_of_seats",
];
const REF_KEYS = ["reference", "référence", "ref", "ticket_ref", "code"];

function findKey(row: Record<string, string>, candidates: string[]): string | null {
  const keys = Object.keys(row);
  for (const c of candidates) {
    const hit = keys.find((k) => k.trim().toLowerCase() === c);
    if (hit) return hit;
  }
  return null;
}

export interface CsvImportResult {
  guests: Guest[];
  skipped: number;
  total: number;
  seatsColumnFound: boolean;
}

export function parseGuestsCsv(fileText: string): CsvImportResult {
  const parsed = Papa.parse<Record<string, string>>(fileText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const rows = parsed.data;
  const guests: Guest[] = [];
  let skipped = 0;
  let seatsColumnFound = false;

  rows.forEach((row, i) => {
    const nameKey = findKey(row, NAME_KEYS);
    const name = nameKey ? row[nameKey]?.trim() : "";
    if (!name) {
      skipped++;
      return;
    }

    const ticketKey = findKey(row, TICKET_KEYS);
    const ticketType = (ticketKey ? row[ticketKey]?.trim() : "") || "Standard";

    const seatsKey = findKey(row, SEATS_KEYS);
    let seatsCount = 1;
    if (seatsKey) {
      seatsColumnFound = true;
      const parsedCount = parseInt(row[seatsKey]?.trim() ?? "", 10);
      if (Number.isFinite(parsedCount) && parsedCount > 0) {
        seatsCount = parsedCount;
      }
    }

    const refKey = findKey(row, REF_KEYS);
    const reference = refKey ? row[refKey]?.trim() || undefined : undefined;

    guests.push({
      id: `g-${Date.now()}-${i}`,
      name,
      ticketType,
      seatsCount,
      reference,
      checkedIn: false,
      isWalkIn: false,
      raw: row,
    });
  });

  return { guests, skipped, total: rows.length, seatsColumnFound };
}
