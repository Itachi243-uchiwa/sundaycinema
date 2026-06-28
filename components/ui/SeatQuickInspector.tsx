"use client";

import { useAccueilStore } from "@/lib/store";
import { ZONE_META } from "@/lib/types";

export default function SeatQuickInspector({
                                             seatId,
                                             onClose,
                                           }: {
  seatId: string;
  onClose: () => void;
}) {
  const seats = useAccueilStore((s) => s.seats);
  const guests = useAccueilStore((s) => s.guests);
  const releaseSeat = useAccueilStore((s) => s.releaseSeat);
  const startAssignment = useAccueilStore((s) => s.startAssignment);

  const seat = seats.find((s) => s.id === seatId);
  if (!seat) return null;

  const guest = guests.find((g) => g.id === seat.guestId) ?? null;

  return (
      <div className="space-y-3 rounded-md border border-line bg-surface-2 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display text-sm font-bold text-paper">Place {seat.label}</p>
            <p className="font-mono text-[11px] text-paper-dim">{ZONE_META[seat.zone].label}</p>
          </div>
          <button onClick={onClose} className="text-paper-dim transition hover:text-red" aria-label="Fermer">
            ✕
          </button>
        </div>

        {guest ? (
            <>
              <p className="text-sm text-paper">
                Occupée par <span className="font-semibold">{guest.name}</span>
              </p>
              <p className="font-mono text-[11px] text-paper-dim">
                {guest.ticketType} · {guest.seatsCount} place{guest.seatsCount > 1 ? "s" : ""}
              </p>
              <div className="flex gap-2 pt-1">
                <button
                    onClick={() => {
                      startAssignment(guest.id);
                      onClose();
                    }}
                    className="flex-1 rounded-md border border-line px-3 py-2 text-xs text-paper transition hover:border-red"
                >
                  Modifier
                </button>
                <button
                    onClick={async () => {
                      await releaseSeat(seatId);
                      onClose();
                    }}
                    className="rounded-md border border-red/50 px-3 py-2 text-xs text-red transition hover:bg-red/10"
                >
                  Libérer cette place
                </button>
              </div>
            </>
        ) : (
            <p className="font-mono text-[11px] text-paper-dim">
              Place libre — recherchez un participant dans l'onglet Appel pour l'attribuer.
            </p>
        )}
      </div>
  );
}