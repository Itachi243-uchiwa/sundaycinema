"use client";

import { useState } from "react";
import clsx from "clsx";
import CheckinPanel from "./CheckinPanel";
import GuestImporter from "./GuestImporter";
import WalkInForm from "./WalkInForm";
import ExportPanel from "./ExportPanel";
import SeatQuickInspector from "./SeatQuickInspector";
import { SEAT_STATE_COLOR } from "@/lib/types";

type Tab = "appel" | "donnees";

export default function SidePanel({
  inspectedSeatId,
  onCloseInspector,
}: {
  inspectedSeatId: string | null;
  onCloseInspector: () => void;
}) {
  const [tab, setTab] = useState<Tab>("appel");

  return (
    <aside className="flex h-full w-[380px] flex-none flex-col border-l border-line bg-surface">
      <div className="flex border-b border-line">
        {(["appel", "donnees"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              "flex-1 py-3 text-xs font-semibold tracking-tech transition",
              tab === t ? "border-b-2 border-red text-paper" : "text-paper-dim hover:text-paper"
            )}
          >
            {t === "appel" ? "APPEL" : "DONNÉES"}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {inspectedSeatId && (
          <div className="mb-4">
            <SeatQuickInspector seatId={inspectedSeatId} onClose={onCloseInspector} />
          </div>
        )}

        {tab === "appel" ? (
          <CheckinPanel />
        ) : (
          <div className="space-y-5">
            <GuestImporter />
            <WalkInForm />
            <ExportPanel />
          </div>
        )}

        <div className="mt-6 space-y-2 border-t border-line pt-4">
          <p className="font-mono text-[11px] uppercase tracking-tech text-paper-dim">Légende</p>
          <ul className="space-y-1.5 text-xs text-paper-dim">
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SEAT_STATE_COLOR.available }} />
              Disponible
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SEAT_STATE_COLOR.selecting }} />
              En cours de sélection
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SEAT_STATE_COLOR.occupied }} />
              Attribuée
            </li>
          </ul>
        </div>
      </div>
    </aside>
  );
}
