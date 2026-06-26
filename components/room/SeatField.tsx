"use client";

import { Text } from "@react-three/drei";
import SeatMesh from "./Seat";
import { useAccueilStore } from "@/lib/store";
import { SeatVisualState } from "@/lib/types";

export default function SeatField({
  onSeatTapped,
}: {
  onSeatTapped: (seatId: string) => void;
}) {
  const seats = useAccueilStore((s) => s.seats);
  const regie = useAccueilStore((s) => s.regie);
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

      {/* station régie - pupitre, traité comme une place à part (toujours 1 place) */}
      <group
        position={[regie.x, 0, regie.z]}
        onClick={(e) => {
          e.stopPropagation();
          onSeatTapped(regie.id);
        }}
      >
        <mesh position={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[0.7, 0.8, 0.45]} />
          <meshStandardMaterial
            color="#221f26"
            emissive={
              pendingSelection.includes(regie.id)
                ? "#d9a23b"
                : regie.guestId
                ? "#E83F3F"
                : "#3fae6a"
            }
            emissiveIntensity={0.5}
          />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.7, 0.02, 0.45]} />
          <meshStandardMaterial color="#E83F3F" emissive="#E83F3F" emissiveIntensity={0.5} />
        </mesh>
        <Text position={[0, 1.1, 0]} fontSize={0.16} color="#ece7da" anchorX="center">
          RÉGIE
        </Text>
      </group>
    </group>
  );
}
