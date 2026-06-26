"use client";

import { useRef, useState } from "react";
import { parseGuestsCsv, CsvImportResult } from "@/lib/csv";
import { useAccueilStore } from "@/lib/store";

export default function GuestImporter() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<CsvImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const importGuests = useAccueilStore((s) => s.importGuests);
  const guests = useAccueilStore((s) => s.guests);

  function handleFile(file: File) {
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || "");
        const result = parseGuestsCsv(text);
        if (result.guests.length === 0) {
          setError("Aucune ligne valide trouvée. Vérifiez qu'une colonne « nom » existe.");
          return;
        }
        setPreview(result);
      } catch {
        setError("Le fichier n'a pas pu être lu comme un CSV.");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  const [importing, setImporting] = useState(false);

  async function confirmImport(mode: "replace" | "append") {
    if (!preview) return;
    setImporting(true);
    try {
      await importGuests(preview.guests, mode);
      setPreview(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch {
      setError("L'import a échoué (connexion à la base). Réessayez.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      <button
        onClick={() => inputRef.current?.click()}
        className="w-full rounded-md border border-line bg-surface-2 px-3 py-2 text-left text-sm text-paper transition hover:border-red"
      >
        Importer un fichier CSV…
      </button>
      <p className="font-mono text-[11px] text-paper-dim">
        Colonnes : <span className="text-paper">nom_complet</span> (obligatoire),{" "}
        <span className="text-paper">type_billet</span>,{" "}
        <span className="text-paper">nombre_places</span>,{" "}
        <span className="text-paper">référence</span> (optionnelles)
      </p>

      {error && (
        <p className="rounded-md border border-red/40 bg-red-dim/30 px-3 py-2 text-xs text-paper">
          {error}
        </p>
      )}

      {preview && (
        <div className="space-y-2 rounded-md border border-line bg-surface-2 p-3">
          <p className="text-sm text-paper">
            {preview.guests.length} inscrit{preview.guests.length > 1 ? "s" : ""} détecté
            {preview.guests.length > 1 ? "s" : ""}
            {preview.skipped > 0 ? ` · ${preview.skipped} ligne(s) ignorée(s)` : ""}
          </p>
          {!preview.seatsColumnFound && (
            <p className="rounded-md border border-[#d9a23b]/40 bg-[#d9a23b]/10 px-2 py-1.5 text-[11px] text-paper">
              Aucune colonne « nombre_places » détectée — 1 place par défaut pour tout le monde.
            </p>
          )}
          <ul className="max-h-32 space-y-1 overflow-y-auto font-mono text-[11px] text-paper-dim">
            {preview.guests.slice(0, 6).map((g) => (
              <li key={g.id}>
                {g.name} <span className="text-paper-dim/70">— {g.ticketType} · {g.seatsCount} place{g.seatsCount > 1 ? "s" : ""}</span>
              </li>
            ))}
            {preview.guests.length > 6 && <li>… et {preview.guests.length - 6} autres</li>}
          </ul>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => confirmImport("append")}
              disabled={importing}
              className="flex-1 rounded-md bg-red px-3 py-2 text-xs font-semibold text-bg transition hover:brightness-110 disabled:opacity-50"
            >
              {importing ? "Import…" : `Ajouter à la liste${guests.length > 0 ? ` (${guests.length} existants)` : ""}`}
            </button>
            <button
              onClick={() => confirmImport("replace")}
              disabled={importing}
              className="rounded-md border border-line px-3 py-2 text-xs text-paper-dim transition hover:border-red hover:text-paper disabled:opacity-50"
            >
              Remplacer
            </button>
            <button
              onClick={() => setPreview(null)}
              disabled={importing}
              className="rounded-md border border-line px-3 py-2 text-xs text-paper-dim transition hover:border-red hover:text-paper disabled:opacity-50"
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
