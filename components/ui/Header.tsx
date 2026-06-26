"use client";

import { CompassionLogo } from "@/components/CompassionLogo";
import { useAccueilStore } from "@/lib/store";

const STATUS_META = {
  connecting: { color: "#b8884c", label: "connexion…" },
  online: { color: "#2bb37a", label: "en ligne" },
  offline: { color: "#E83F3F", label: "hors ligne" },
};

export default function Header() {
  const seats = useAccueilStore((s) => s.seats);
  const regie = useAccueilStore((s) => s.regie);
  const guests = useAccueilStore((s) => s.guests);
  const connectionStatus = useAccueilStore((s) => s.connectionStatus);

  const totalPlaces = seats.length + 1;
  const assigned = seats.filter((s) => s.guestId).length + (regie.guestId ? 1 : 0);
  const arrived = guests.filter((g) => g.checkedIn).length;
  const status = STATUS_META[connectionStatus];

  return (
    <header className="flex items-center justify-between gap-6 border-b border-line bg-surface px-6 py-3">
      <div className="flex items-center gap-3">
        <CompassionLogo width={34} height={34} color="#E83F3F" />
        <div>
          <p className="font-display text-sm font-bold tracking-tech text-paper">
            PLAN DE SALLE
          </p>
          <p className="font-mono text-[11px] text-paper-dim">accueil — dimanche</p>
        </div>
      </div>

      <div className="flex items-center gap-5 font-mono text-xs text-paper-dim">
        <span className="flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: status.color }}
          />
          {status.label}
        </span>
        <span>
          <span className="text-paper">{assigned}</span>/{totalPlaces} places
        </span>
        <span>
          <span className="text-red">{arrived}</span>/{guests.length} arrivés
        </span>
      </div>
    </header>
  );
}
