import { create } from "zustand";
import { supabase } from "./supabaseClient";
import { Seat, Guest, RegieStation } from "./types";
import { buildSeatLayout } from "./roomLayout";

const layout = buildSeatLayout();

interface AccueilState {
  seats: Seat[];
  regie: RegieStation;
  guests: Guest[];
  connectionStatus: "connecting" | "online" | "offline";

  // ---- session d'attribution en cours (jamais persistée tant que non validée) ----
  pendingGuestId: string | null;
  pendingSelection: string[]; // ids de sièges (ou "regie-danny") sélectionnés mais pas validés
  highlightGuestId: string | null; // pour "Localiser" une personne déjà placée

  init: () => Promise<void>;

  // recherche / attribution
  startAssignment: (guestId: string) => void;
  toggleSeatInSelection: (seatId: string) => void;
  cancelSelection: () => void;
  validateSelection: () => Promise<void>;
  locateGuest: (guestId: string) => void;
  clearHighlight: () => void;

  // correction
  releaseSeat: (seatId: string) => Promise<void>;

  // walk-in / présence manuelle
  addWalkIn: (name: string, ticketType: string, seatsCount: number) => Promise<Guest>;
  toggleCheckedIn: (guestId: string, value: boolean) => Promise<void>;
  removeGuest: (guestId: string) => Promise<void>;

  // import
  importGuests: (guests: Guest[], mode: "replace" | "append") => Promise<void>;
}

let realtimeBound = false;

function seatIdsForGuest(seats: Seat[], regie: RegieStation, guestId: string): string[] {
  const ids = seats.filter((s) => s.guestId === guestId).map((s) => s.id);
  if (regie.guestId === guestId) ids.push(regie.id);
  return ids;
}

export const useAccueilStore = create<AccueilState>()((set, get) => ({
  seats: layout.seats,
  regie: layout.regie,
  guests: [],
  connectionStatus: "connecting",
  pendingGuestId: null,
  pendingSelection: [],
  highlightGuestId: null,

  init: async () => {
    try {
      const [{ data: guestRows, error: gErr }, { data: seatRows, error: sErr }, { data: regieRow, error: rErr }] =
        await Promise.all([
          supabase.from("guests").select("*"),
          supabase.from("seats").select("*"),
          supabase.from("regie_station").select("*").eq("id", "regie-danny").maybeSingle(),
        ]);

      if (gErr || sErr || rErr) {
        console.error("[supabase] erreur de chargement", gErr ?? sErr ?? rErr);
        set({ connectionStatus: "offline" });
        return;
      }

      const guests: Guest[] = (guestRows ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        ticketType: r.ticket_type ?? "Standard",
        seatsCount: r.seats_count ?? 1,
        reference: r.reference ?? undefined,
        checkedIn: !!r.checked_in,
        isWalkIn: !!r.is_walk_in,
        raw: r.raw ?? undefined,
      }));

      const seatGuestMap = new Map<string, string | null>(
        (seatRows ?? []).map((r) => [r.id, r.guest_id])
      );

      const seats = get().seats.map((s) => ({
        ...s,
        guestId: seatGuestMap.has(s.id) ? seatGuestMap.get(s.id)! : null,
      }));

      const regie = { ...get().regie, guestId: regieRow?.guest_id ?? null };

      set({ guests, seats, regie, connectionStatus: "online" });

      if (!realtimeBound) {
        realtimeBound = true;
        bindRealtime();
      }
    } catch (e) {
      console.error("[supabase] init a échoué", e);
      set({ connectionStatus: "offline" });
    }
  },

  // ----------------------------------------------------------------
  // Démarre une session d'attribution pour ce participant.
  // Si la personne a déjà des places, elles sont pré-sélectionnées
  // (mode "modifier" : valider ne fera que la différence).
  // ----------------------------------------------------------------
  startAssignment: (guestId) => {
    const { seats, regie } = get();
    const existing = seatIdsForGuest(seats, regie, guestId);
    set({
      pendingGuestId: guestId,
      pendingSelection: existing,
      highlightGuestId: null,
    });
  },

  toggleSeatInSelection: (seatId) => {
    const { pendingGuestId, pendingSelection, seats, regie, guests } = get();
    if (!pendingGuestId) return;
    const guest = guests.find((g) => g.id === pendingGuestId);
    if (!guest) return;

    const seatGuestId =
      seatId === regie.id ? regie.guestId : seats.find((s) => s.id === seatId)?.guestId ?? null;

    const alreadyPending = pendingSelection.includes(seatId);

    if (alreadyPending) {
      set({ pendingSelection: pendingSelection.filter((id) => id !== seatId) });
      return;
    }

    // Place déjà occupée par QUELQU'UN D'AUTRE : impossible de la sélectionner (anti-doublon)
    if (seatGuestId && seatGuestId !== pendingGuestId) return;

    if (pendingSelection.length >= guest.seatsCount) return; // déjà au quota

    set({ pendingSelection: [...pendingSelection, seatId] });
  },

  cancelSelection: () => set({ pendingGuestId: null, pendingSelection: [] }),

  validateSelection: async () => {
    const { pendingGuestId, pendingSelection, seats, regie } = get();
    if (!pendingGuestId) return;

    const previous = seatIdsForGuest(seats, regie, pendingGuestId);
    const toRelease = previous.filter((id) => !pendingSelection.includes(id));
    const toAssign = pendingSelection.filter((id) => !previous.includes(id));

    // mise à jour optimiste locale
    set((state) => ({
      seats: state.seats.map((s) => {
        if (toRelease.includes(s.id)) return { ...s, guestId: null };
        if (toAssign.includes(s.id) && s.id !== regie.id) return { ...s, guestId: pendingGuestId };
        return s;
      }),
      regie: toAssign.includes(state.regie.id)
        ? { ...state.regie, guestId: pendingGuestId }
        : toRelease.includes(state.regie.id)
        ? { ...state.regie, guestId: null }
        : state.regie,
      guests: state.guests.map((g) => (g.id === pendingGuestId ? { ...g, checkedIn: true } : g)),
      pendingGuestId: null,
      pendingSelection: [],
    }));

    const now = new Date().toISOString();
    const writes: PromiseLike<unknown>[] = [];

    toRelease
      .filter((id) => id !== regie.id)
      .forEach((id) =>
        writes.push(supabase.from("seats").upsert({ id, guest_id: null, updated_at: now }))
      );
    toAssign
      .filter((id) => id !== regie.id)
      .forEach((id) =>
        writes.push(supabase.from("seats").upsert({ id, guest_id: pendingGuestId, updated_at: now }))
      );
    if (toAssign.includes(regie.id)) {
      writes.push(
        supabase.from("regie_station").update({ guest_id: pendingGuestId, updated_at: now }).eq("id", regie.id)
      );
    }
    if (toRelease.includes(regie.id)) {
      writes.push(
        supabase.from("regie_station").update({ guest_id: null, updated_at: now }).eq("id", regie.id)
      );
    }
    writes.push(supabase.from("guests").update({ checked_in: true }).eq("id", pendingGuestId));

    const results = await Promise.all(writes);
    const failed = results.find((r: any) => r?.error);
    if (failed) console.error("[supabase] validation de la sélection a échoué", failed);
  },

  locateGuest: (guestId) => set({ highlightGuestId: guestId }),
  clearHighlight: () => set({ highlightGuestId: null }),

  releaseSeat: async (seatId) => {
    const { regie } = get();
    set((state) => ({
      seats: state.seats.map((s) => (s.id === seatId ? { ...s, guestId: null } : s)),
      regie: state.regie.id === seatId ? { ...state.regie, guestId: null } : state.regie,
    }));
    if (seatId === regie.id) {
      const { error } = await supabase
        .from("regie_station")
        .update({ guest_id: null, updated_at: new Date().toISOString() })
        .eq("id", seatId);
      if (error) console.error("[supabase] libération régie a échoué", error);
    } else {
      const { error } = await supabase
        .from("seats")
        .upsert({ id: seatId, guest_id: null, updated_at: new Date().toISOString() });
      if (error) console.error("[supabase] libération siège a échoué", error);
    }
  },

  addWalkIn: async (name, ticketType, seatsCount) => {
    const guest: Guest = {
      id: `g-${Date.now()}`,
      name,
      ticketType: ticketType || "Walk-in",
      seatsCount: Math.max(1, seatsCount || 1),
      checkedIn: false,
      isWalkIn: true,
    };
    set((state) => ({ guests: [...state.guests, guest] }));
    const { error } = await supabase.from("guests").insert({
      id: guest.id,
      name: guest.name,
      ticket_type: guest.ticketType,
      seats_count: guest.seatsCount,
      reference: null,
      checked_in: false,
      is_walk_in: true,
      raw: null,
    });
    if (error) console.error("[supabase] ajout walk-in a échoué", error);
    return guest;
  },

  toggleCheckedIn: async (guestId, value) => {
    set((state) => ({
      guests: state.guests.map((g) => (g.id === guestId ? { ...g, checkedIn: value } : g)),
    }));
    const { error } = await supabase.from("guests").update({ checked_in: value }).eq("id", guestId);
    if (error) console.error("[supabase] mise à jour présence a échoué", error);
  },

  removeGuest: async (guestId) => {
    set((state) => ({
      guests: state.guests.filter((g) => g.id !== guestId),
      seats: state.seats.map((s) => (s.guestId === guestId ? { ...s, guestId: null } : s)),
      regie: state.regie.guestId === guestId ? { ...state.regie, guestId: null } : state.regie,
      pendingGuestId: state.pendingGuestId === guestId ? null : state.pendingGuestId,
      pendingSelection: state.pendingGuestId === guestId ? [] : state.pendingSelection,
    }));
    const { error } = await supabase.from("guests").delete().eq("id", guestId);
    if (error) console.error("[supabase] suppression invité a échoué", error);
  },

  importGuests: async (newGuests, mode) => {
    if (mode === "replace") {
      const ids = get().guests.map((g) => g.id);
      if (ids.length > 0) await supabase.from("guests").delete().in("id", ids);
    }
    const rows = newGuests.map((g) => ({
      id: g.id,
      name: g.name,
      ticket_type: g.ticketType,
      seats_count: g.seatsCount,
      reference: g.reference ?? null,
      checked_in: g.checkedIn,
      is_walk_in: g.isWalkIn,
      raw: g.raw ?? null,
    }));
    const { error } = await supabase.from("guests").insert(rows);
    if (error) {
      console.error("[supabase] import a échoué", error);
      return;
    }
    set((state) => ({
      guests: mode === "replace" ? newGuests : [...state.guests, ...newGuests],
    }));
  },
}));

// ----------------------------------------------------------------
// Realtime : répercute les changements faits par d'autres tablettes.
// ----------------------------------------------------------------
function bindRealtime() {
  supabase
    .channel("seats-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "seats" }, (payload) => {
      const row = (payload.new ?? payload.old) as { id: string; guest_id: string | null };
      useAccueilStore.setState((state) => ({
        seats: state.seats.map((s) =>
          s.id === row.id ? { ...s, guestId: payload.eventType === "DELETE" ? null : row.guest_id } : s
        ),
      }));
    })
    .subscribe();

  supabase
    .channel("regie-changes")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "regie_station", filter: "id=eq.regie-danny" },
      (payload) => {
        const row = payload.new as { guest_id: string | null };
        useAccueilStore.setState((state) => ({ regie: { ...state.regie, guestId: row.guest_id } }));
      }
    )
    .subscribe();

  supabase
    .channel("guests-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "guests" }, (payload) => {
      useAccueilStore.setState((state) => {
        if (payload.eventType === "INSERT") {
          const r = payload.new as any;
          if (state.guests.some((g) => g.id === r.id)) return state;
          return {
            guests: [
              ...state.guests,
              {
                id: r.id,
                name: r.name,
                ticketType: r.ticket_type ?? "Standard",
                seatsCount: r.seats_count ?? 1,
                reference: r.reference ?? undefined,
                checkedIn: !!r.checked_in,
                isWalkIn: !!r.is_walk_in,
                raw: r.raw ?? undefined,
              },
            ],
          };
        }
        if (payload.eventType === "DELETE") {
          const r = payload.old as any;
          return { guests: state.guests.filter((g) => g.id !== r.id) };
        }
        if (payload.eventType === "UPDATE") {
          const r = payload.new as any;
          return {
            guests: state.guests.map((g) =>
              g.id === r.id
                ? {
                    ...g,
                    name: r.name,
                    ticketType: r.ticket_type ?? g.ticketType,
                    seatsCount: r.seats_count ?? g.seatsCount,
                    checkedIn: !!r.checked_in,
                  }
                : g
            ),
          };
        }
        return state;
      });
    })
    .subscribe();
}
