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
  const pendingGuestId = useAccueilStore((s) => s.pendingGuestId);
  const toggleSeatInSelection = useAccueilStore((s) => s.toggleSeatInSelection);
  const [inspectedSeatId, setInspectedSeatId] = useState<string | null>(null);

  useEffect(() => {
    init();
  }, [init]);

  function handleSeatTapped(seatId: string) {
    if (pendingGuestId) {
      // une attribution est en cours : le clic sélectionne/désélectionne la place
      toggleSeatInSelection(seatId);
    } else {
      // pas d'attribution en cours : ouvre l'inspection rapide (qui est assis ici / libérer)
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
