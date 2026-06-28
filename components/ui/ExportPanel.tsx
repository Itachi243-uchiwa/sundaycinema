"use client";

import { useState } from "react";
import { useAccueilStore } from "@/lib/store";
import { buildAttendanceCsv, downloadCsv } from "@/lib/exportCsv";

export default function ExportPanel() {
    const guests = useAccueilStore((s) => s.guests);
    const seats = useAccueilStore((s) => s.seats);
    const [exported, setExported] = useState(false);

    function handleExport() {
        const csv = buildAttendanceCsv(guests, seats);
        const date = new Date().toISOString().slice(0, 10);
        downloadCsv(`presence-${date}.csv`, csv);
        setExported(true);
        setTimeout(() => setExported(false), 2000);
    }

    return (
        <div className="space-y-2 rounded-md border border-line bg-surface-2 p-3">
            <p className="font-mono text-[11px] uppercase tracking-tech text-paper-dim">Export</p>
            <p className="text-[11px] text-paper-dim">
                Présence + plan d'occupation, au format CSV (nom, billet, places, présence, sièges).
            </p>
            <button
                onClick={handleExport}
                disabled={guests.length === 0}
                className="w-full rounded-md border border-line px-3 py-2 text-xs text-paper transition hover:border-red disabled:cursor-not-allowed disabled:opacity-40"
            >
                {exported ? "✓ Téléchargé" : "Exporter en CSV"}
            </button>
        </div>
    );
}