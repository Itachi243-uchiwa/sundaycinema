"use client";

import { useState } from "react";
import { useAccueilStore } from "@/lib/store";

export default function WalkInForm() {
  const addWalkIn = useAccueilStore((s) => s.addWalkIn);
  const startAssignment = useAccueilStore((s) => s.startAssignment);
  const [name, setName] = useState("");
  const [ticketType, setTicketType] = useState("Walk-in");
  const [seatsCount, setSeatsCount] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  async function handleAdd() {
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const guest = await addWalkIn(name.trim(), ticketType.trim() || "Walk-in", seatsCount);
      setName("");
      setTicketType("Walk-in");
      setSeatsCount(1);
      startAssignment(guest.id); // démarre tout de suite l'attribution de places
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-2 rounded-md border border-line bg-surface-2 p-3">
      <p className="font-mono text-[11px] uppercase tracking-tech text-paper-dim">
        Ajouter une personne (walk-in)
      </p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nom complet"
        className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-paper outline-none focus:border-red"
      />
      <div className="flex gap-2">
        <input
          value={ticketType}
          onChange={(e) => setTicketType(e.target.value)}
          placeholder="Type"
          className="flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-paper outline-none focus:border-red"
        />
        <input
          type="number"
          min={1}
          value={seatsCount}
          onChange={(e) => setSeatsCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
          className="w-20 rounded-md border border-line bg-surface px-3 py-2 text-sm text-paper outline-none focus:border-red"
        />
      </div>
      <button
        onClick={handleAdd}
        disabled={!name.trim() || submitting}
        className="w-full rounded-md bg-red px-3 py-2 text-xs font-semibold text-bg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting ? "Ajout…" : "Ajouter et attribuer des places"}
      </button>
    </div>
  );
}
