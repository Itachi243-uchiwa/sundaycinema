"use client";

import SeatMesh from "./Seat";
import { useAccueilStore } from "@/lib/store";
import { SeatVisualState } from "@/lib/types";

export default function SeatField({
                                    onSeatTapped,
                                  }: {
  onSeatTapped: (seatId: string) => void;
}) {
  const seats = useAccueilStore((s) => s.seats);
  const pendingSelection = useAccueilStore((s) => s.pendingSelection);
  const highlightGuestId = useAccueilStore((s) => s.highlightGuestId);

  function stateFor(guestId: string | null, seatId: string): SeatVisualState {
    if (pendingSelection.includes(seatId)) return "selecting";
    if (guestId) return "occupied";
    return "available";
  }

  function isHighlighted(guestId: string | null) {
    return !!highlightGuestId && guestId === highlightGuestId;
  }

  return (
      <group>
        {seats.map((seat) => (
            <SeatMesh
                key={seat.id}
                seat={seat}
                state={stateFor(seat.guestId, seat.id)}
                isHighlighted={isHighlighted(seat.guestId)}
                onSelect={onSeatTapped}
            />
        ))}
      </group>
  );
}