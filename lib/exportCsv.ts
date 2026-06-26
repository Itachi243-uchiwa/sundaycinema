import Papa from "papaparse";
import { Guest, Seat, RegieStation } from "./types";

export function buildAttendanceCsv(
  guests: Guest[],
  seats: Seat[],
  regie: RegieStation
): string {
  const seatLabelsByGuest = new Map<string, string[]>();
  seats.forEach((s) => {
    if (s.guestId) {
      const arr = seatLabelsByGuest.get(s.guestId) ?? [];
      arr.push(s.label);
      seatLabelsByGuest.set(s.guestId, arr);
    }
  });
  if (regie.guestId) {
    const arr = seatLabelsByGuest.get(regie.guestId) ?? [];
    arr.push("Régie");
    seatLabelsByGuest.set(regie.guestId, arr);
  }

  const rows = guests
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((g) => ({
      nom_complet: g.name,
      type_billet: g.ticketType,
      nombre_places: g.seatsCount,
      reference: g.reference ?? "",
      present: g.checkedIn ? "oui" : "non",
      walk_in: g.isWalkIn ? "oui" : "non",
      sieges_attribues: (seatLabelsByGuest.get(g.id) ?? []).sort().join(" | "),
    }));

  return Papa.unparse(rows);
}

export function downloadCsv(filename: string, csvContent: string) {
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
