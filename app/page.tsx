"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Header from "@/components/ui/Header";
import SidePanel from "@/components/ui/SidePanel";
import { useAccueilStore } from "@/lib/store";

const Scene = dynamic(() => import("@/components/room/Scene"), {
  ssr: false,
  loading: () => (
      <div className="flex h-full items-center justify-center font-mono text-xs text-paper-dim">
        Chargement du plan…
      </div>
  ),
});

export default function Home() {
  const init = useAccueilStore((s) => s.init);
  const toggleSeatInSelection = useAccueilStore((s) => s.toggleSeatInSelection);
  const pendingGuestId = useAccueilStore((s) => s.pendingGuestId);
  const [inspectedSeatId, setInspectedSeatId] = useState<string | null>(null);

  useEffect(() => {
    init();
  }, [init]);

  // Touche un siège sur le plan 3D : si une attribution est en cours
  // (un participant est en train de se faire assigner des places), le
  // tap bascule ce siège dans/hors de la sélection. Sinon, on ouvre
  // l'inspecteur rapide pour ce siège (voir qui y est, le libérer…).
  function handleSeatTapped(seatId: string) {
    if (pendingGuestId) {
      toggleSeatInSelection(seatId);
    } else {
      setInspectedSeatId(seatId);
    }
  }

  return (
      <div className="flex h-screen flex-col bg-bg">
        <Header />
        <div className="flex flex-1 overflow-hidden">
          <main className="flex-1">
            <Scene onSeatTapped={handleSeatTapped} />
          </main>
          <SidePanel
              inspectedSeatId={inspectedSeatId}
              onCloseInspector={() => setInspectedSeatId(null)}
          />
        </div>
      </div>
  );
}