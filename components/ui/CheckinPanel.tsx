"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { useAccueilStore } from "@/lib/store";
import { matchesSearch } from "@/lib/normalize";
import { Guest } from "@/lib/types";

function seatLabelsFor(guestId: string, seats: { guestId: string | null; label: string }[]) {
  return seats.filter((s) => s.guestId === guestId).map((s) => s.label);
}

export default function CheckinPanel() {
  const guests = useAccueilStore((s) => s.guests);
  const seats = useAccueilStore((s) => s.seats);
  const pendingGuestId = useAccueilStore((s) => s.pendingGuestId);
  const pendingSelection = useAccueilStore((s) => s.pendingSelection);
  const startAssignment = useAccueilStore((s) => s.startAssignment);
  const cancelSelection = useAccueilStore((s) => s.cancelSelection);
  const validateSelection = useAccueilStore((s) => s.validateSelection);
  const locateGuest = useAccueilStore((s) => s.locateGuest);
  const clearHighlight = useAccueilStore((s) => s.clearHighlight);
  const highlightGuestId = useAccueilStore((s) => s.highlightGuestId);
  const removeGuest = useAccueilStore((s) => s.removeGuest);
  const toggleCheckedIn = useAccueilStore((s) => s.toggleCheckedIn);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"tous" | "presents" | "attente">("tous");
  const [validating, setValidating] = useState(false);

  const pendingGuest = guests.find((g) => g.id === pendingGuestId) ?? null;

  const filtered = useMemo(() => {
    let list = guests;
    if (query.trim()) list = list.filter((g) => matchesSearch(g.name, query));
    if (filter === "presents") list = list.filter((g) => g.checkedIn);
    if (filter === "attente") list = list.filter((g) => !g.checkedIn);
    return list.slice().sort((a, b) => a.name.localeCompare(b.name));
  }, [guests, query, filter]);

  const arrivedCount = guests.filter((g) => g.checkedIn).length;

  async function handleValidate() {
    setValidating(true);
    try {
      await validateSelection();
    } finally {
      setValidating(false);
    }
  }

  function handleRowClick(g: Guest) {
    if (pendingGuestId === g.id) return; // déjà en cours d'édition
    if (g.checkedIn) {
      // déjà placé : on localise plutôt que de relancer une attribution à l'aveugle
      locateGuest(g.id);
    } else {
      startAssignment(g.id);
    }
  }

  return (
      <div className="space-y-4">
        {/* compteur d'appel */}
        <div className="flex items-center justify-between rounded-md border border-line bg-surface-2 px-3 py-2">
          <span className="font-mono text-xs text-paper-dim">Appel</span>
          <span className="font-mono text-sm text-paper">
          <span className="text-red">{arrivedCount}</span> / {guests.length} arrivés
        </span>
        </div>

        {/* barre d'attribution active */}
        {pendingGuest && (
            <div className="space-y-2 rounded-md border border-[#d9a23b]/50 bg-[#d9a23b]/10 p-3">
              <p className="text-sm text-paper">
                <span className="font-semibold">{pendingGuest.name}</span>
                <span className="text-paper-dim"> · {pendingGuest.ticketType}</span>
              </p>
              <p className="font-mono text-xs text-paper-dim">
                {pendingGuest.seatsCount} place{pendingGuest.seatsCount > 1 ? "s" : ""} —{" "}
                <span className="text-[#d9a23b]">{pendingSelection.length} sélectionnée
                  {pendingSelection.length > 1 ? "s" : ""}</span>, {Math.max(0, pendingGuest.seatsCount - pendingSelection.length)} restante
                {pendingGuest.seatsCount - pendingSelection.length !== 1 ? "s" : ""}
              </p>
              <p className="font-mono text-[10.5px] text-paper-dim">
                Touchez {pendingGuest.seatsCount > 1 ? "les places" : "la place"} sur le plan 3D.
              </p>
              <div className="flex gap-2 pt-1">
                <button
                    onClick={handleValidate}
                    disabled={pendingSelection.length !== pendingGuest.seatsCount || validating}
                    className="flex-1 rounded-md bg-red px-3 py-2 text-xs font-semibold text-bg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {validating ? "Validation…" : "Valider"}
                </button>
                <button
                    onClick={cancelSelection}
                    disabled={validating}
                    className="rounded-md border border-line px-3 py-2 text-xs text-paper-dim transition hover:border-red hover:text-paper"
                >
                  Annuler
                </button>
              </div>
            </div>
        )}

        {/* personne localisée (déjà placée) */}
        {highlightGuestId && !pendingGuest && (
            <div className="space-y-2 rounded-md border border-line bg-surface-2 p-3">
              {(() => {
                const g = guests.find((x) => x.id === highlightGuestId);
                if (!g) return null;
                const labels = seatLabelsFor(g.id, seats);
                return (
                    <>
                      <p className="text-sm text-paper">
                        <span className="font-semibold">{g.name}</span> est assis·e en{" "}
                        <span className="text-red">{labels.join(", ") || "—"}</span>
                      </p>
                      <div className="flex gap-2">
                        <button
                            onClick={() => startAssignment(g.id)}
                            className="rounded-md border border-line px-3 py-1.5 text-xs text-paper transition hover:border-red"
                        >
                          Modifier les places
                        </button>
                        <button
                            onClick={clearHighlight}
                            className="rounded-md border border-line px-3 py-1.5 text-xs text-paper-dim transition hover:border-red hover:text-paper"
                        >
                          Fermer
                        </button>
                      </div>
                    </>
                );
              })()}
            </div>
        )}

        {/* recherche */}
        <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Chercher un participant…"
            className="w-full rounded-md border border-line bg-surface-2 px-3 py-2 text-sm text-paper placeholder:text-paper-dim outline-none focus:border-red"
        />

        {/* filtres */}
        <div className="flex gap-2">
          {(
              [
                ["tous", "Tous"],
                ["presents", "Présents"],
                ["attente", "En attente"],
              ] as const
          ).map(([key, label]) => (
              <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={clsx(
                      "rounded-full border px-3 py-1 text-[11px] font-semibold transition",
                      filter === key
                          ? "border-red bg-red/15 text-red"
                          : "border-line text-paper-dim hover:text-paper"
                  )}
              >
                {label}
              </button>
          ))}
        </div>

        {/* liste */}
        {guests.length === 0 ? (
            <p className="py-8 text-center text-xs text-paper-dim">
              Aucun inscrit. Importez un CSV depuis l'onglet « Données ».
            </p>
        ) : filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-paper-dim">Aucun résultat.</p>
        ) : (
            <ul className="max-h-[380px] space-y-1.5 overflow-y-auto">
              {filtered.map((g) => {
                const labels = seatLabelsFor(g.id, seats);
                const isActive = pendingGuestId === g.id;
                return (
                    <li
                        key={g.id}
                        onClick={() => handleRowClick(g)}
                        className={clsx(
                            "flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 transition",
                            isActive
                                ? "border-[#d9a23b] bg-[#d9a23b]/10"
                                : g.checkedIn
                                    ? "border-red/30 bg-red/5 hover:border-red"
                                    : "border-line bg-surface-2 hover:border-red"
                        )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm text-paper">
                          {g.name}
                          {g.isWalkIn && <span className="ml-1.5 text-[10px] text-paper-dim">(walk-in)</span>}
                        </p>
                        <p className="font-mono text-[10.5px] text-paper-dim">
                          {g.ticketType} · {g.seatsCount} place{g.seatsCount > 1 ? "s" : ""}
                          {labels.length > 0 ? ` · ${labels.join(", ")}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCheckedIn(g.id, !g.checkedIn);
                            }}
                            className={clsx(
                                "rounded-md border px-2 py-1 text-[10.5px] font-semibold transition",
                                g.checkedIn
                                    ? "border-red bg-red/15 text-red"
                                    : "border-line text-paper-dim hover:text-paper"
                            )}
                        >
                          {g.checkedIn ? "✓ présent" : "marquer présent"}
                        </button>
                        <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeGuest(g.id);
                            }}
                            className="rounded-md px-1.5 py-1 text-[12px] text-paper-dim transition hover:text-red"
                            aria-label={`Retirer ${g.name}`}
                        >
                          ✕
                        </button>
                      </div>
                    </li>
                );
              })}
            </ul>
        )}
      </div>
  );
}