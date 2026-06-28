export type SeatZone = "responsables" | "intervenants" | "general";

export interface Seat {
  id: string;
  zone: SeatZone;
  block: string; // "Bloc1" | "Bloc2" | "Bloc3" | "Bloc4"
  label: string; // code affiché, ex: "R2", "I4", "B1-12"
  x: number; // mètres, espace salle
  z: number; // mètres, profondeur (0 = côté entrée, max = côté scène)
  guestId: string | null;
}

// Statut visuel d'une place, calculé côté client (jamais stocké en base) :
// - "available"  : libre, personne n'est dessus et elle n'est pas en cours de sélection
// - "selecting"   : cliquée dans la session d'attribution en cours, pas encore validée
// - "occupied"   : attribuée à un participant (en base)
export type SeatVisualState = "available" | "selecting" | "occupied";

// Vert/orange/rouge restent universels (essentiels au flux d'attribution).
// Mais une place "disponible" d'une zone spéciale garde sa couleur d'identité
// (staff/responsables/intervenants), pour qu'on reconnaisse ces zones au repos.
export const SEAT_STATE_COLOR: Record<SeatVisualState, string> = {
  available: "#3fae6a",
  selecting: "#d9a23b",
  occupied: "#E83F3F",
};

export const ZONE_AVAILABLE_COLOR: Partial<Record<SeatZone, string>> = {
  responsables: "#b8884c",
  intervenants: "#5b8fc4",
};

export const ZONE_META: Record<SeatZone, { label: string }> = {
  responsables: { label: "Responsables" },
  intervenants: { label: "Intervenants" },
  general: { label: "Public" },
};

// Un inscrit (importé du CSV billetterie) ou un walk-in ajouté sur place.
// Une personne peut représenter plusieurs places (groupe / famille).
export interface Guest {
  id: string;
  name: string; // nom_complet
  ticketType: string; // type_billet (ex: "Standard", "VIP"...)
  seatsCount: number; // nombre_places — nombre de sièges à attribuer
  reference?: string; // référence billet, optionnel
  checkedIn: boolean; // présent / pas encore arrivé
  isWalkIn: boolean; // ajouté sur place, pas issu du CSV
  raw?: Record<string, string>; // ligne CSV d'origine, pour référence
}