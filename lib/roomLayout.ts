import { Seat, SeatZone } from "./types";

/*
  Repère du plan (mètres), vue de dessus :
    x : 0 -> gauche, croît vers la droite
    z : 0 -> côté entrée / accueil, croît vers la scène (fond de salle)

  La salle principale fait 22m (largeur) x 18m (profondeur).

  Disposition réelle (cf. photos + PDF "Blocs des chaises") : 4 blocs de
  chaises en éventail / arc de cercle, tous centrés sur un même point focal
  situé devant la scène — PAS une grille rectangulaire. Chaque bloc a ses
  propres rangées concentriques (rayon croissant en s'éloignant de la
  scène), avec un nombre de chaises différent par rangée. Une vraie allée
  (BLOCK_GAP_DEG) sépare chaque bloc, visible à l'écran.

  Ordre gauche -> droite À L'ÉCRAN : Bloc1, Bloc2, Bloc3, Bloc4 (Bloc1 et
  Bloc4 sont les petits blocs latéraux ; Bloc2 et Bloc3 sont les grands
  arcs centraux). La caméra par défaut est placée côté ENTRÉE (regardant
  vers la scène) ; avec cette caméra, l'axe x de la salle s'inverse à
  l'écran (gauche-écran = x grand). Pour que Bloc1 apparaisse bien à
  GAUCHE malgré cet effet, les blocs sont construits dans l'ordre inverse
  ci-dessous (Bloc4 → Bloc1, donc x croissant pour Bloc4→Bloc1), ce qui
  compense exactement le miroir de cette caméra.

  Numérotation : un seul numéro de 1 à 110, en "serpentin" par profondeur
  de rangée à travers tous les blocs (rang 1 = le plus proche de la
  scène) : rang 1 Bloc1, rang 1 Bloc2, rang 1 Bloc3, rang 1 Bloc4, puis
  rang 2 Bloc1, rang 2 Bloc2, etc. Quand un bloc n'a plus de rangée à une
  profondeur donnée (les blocs n'ont pas tous le même nombre de rangs),
  on le saute simplement et on continue avec les blocs suivants. Il n'y a
  plus de préfixe R/I — Responsables et Intervenants gardent leur zone
  (couleur/identité) mais portent un numéro de la même séquence 1-110.

  Zones spéciales à l'intérieur des blocs (le reste est public général) :
    - Bloc2, rang 1 (le plus proche de la scène, 8 chaises) -> Intervenants
    - Bloc3, rang 1 (le plus proche de la scène, 6 chaises) -> Responsables
*/

export const ROOM = {
  width: 22,
  depth: 18,
};

export const STAGE = {
  x0: 6,
  x1: 16,
  z0: 16,
  z1: 18,
  height: 0.45,
};

export const CLIM_UNITS: { id: string; x: number; z: number }[] = [
  { id: "clim-1", x: STAGE.x0, z: 15.3 },
  { id: "clim-2", x: STAGE.x1, z: 15.3 },
  { id: "clim-3", x: ROOM.width / 2, z: 0.6 },
];

export const RECEPTION_DESK = {
  x: 20.9,
  z: 2.4,
  width: 1.6,
  depth: 0.7,
};

export const DOORS: { id: string; x: number; z: number; side: "left" | "right" }[] = [
  { id: "door-pop-corn", x: 22, z: 2.2, side: "right" },
  { id: "door-photos", x: 0, z: 1.4, side: "left" },
];

export const POUBELLES_ALCOVE = { x0: -1.6, x1: 0, z0: 10, z1: 12.2 };
export const PHOTOS_ZONE = { x0: 0.7, x1: 4, z0: 0.6, z1: 3.1 };
export const POPCORN_ANNEX = { x0: 22, x1: 26.2, z0: 0, z1: 3 };
export const EXTERIOR_ZONE = { x0: 26.2, x1: 30.4, z0: 0, z1: 7 };

/*
  Géométrie en éventail : un même point focal (FOCAL_X, FOCAL_Z) sert de
  centre à toutes les rangées concentriques de tous les blocs. Le rang 1
  (le plus proche de la scène) a le plus petit rayon ; chaque rangée
  suivante s'éloigne du point focal de ROW_RADIAL_SPACING mètres, donc se
  rapproche de l'entrée. L'angle 0° pointe droit vers l'entrée (-Z) depuis
  le point focal ; les angles négatifs vont vers la gauche (x petit), les
  angles positifs vers la droite (x grand) — exactement comme x croît vers
  la droite dans notre repère.
*/
const FOCAL_X = 11;
const FOCAL_Z = 16.5;
const BASE_RADIUS = 6.0; // rayon du rang 1 (le plus proche de la scène)
const ROW_RADIAL_SPACING = 0.8; // mètres entre deux rangées
const CHAIR_ARC_SPACING = 0.55; // mètres entre deux chaises sur une même rangée
const BLOCK_GAP_DEG = 8; // allée angulaire entre deux blocs (≈0.8m à la rangée scène)

interface BlockSpec {
  name: string;
  rowCounts: number[]; // du rang 1 (scène) au dernier rang (entrée)
  // zone spéciale optionnelle, uniquement sur le rang 1 (index 0)
  specialZoneOnRow1?: SeatZone;
}

// Construits dans l'ordre Bloc4 → Bloc1 (x croissant) pour que, avec la
// caméra côté entrée (qui inverse l'axe x à l'écran), Bloc1 ressorte bien
// à GAUCHE et Bloc4 à DROITE — voir le commentaire en tête de fichier.
const BLOCKS_BUILD_ORDER: BlockSpec[] = [
  { name: "Bloc4", rowCounts: [3, 3, 4] },
  { name: "Bloc3", rowCounts: [6, 7, 7, 5], specialZoneOnRow1: "responsables" },
  { name: "Bloc2", rowCounts: [8, 9, 10, 10, 11], specialZoneOnRow1: "intervenants" },
  { name: "Bloc1", rowCounts: [3, 4, 5, 6, 5, 4] },
];

function angleSpanDeg(count: number, radius: number): number {
  if (count <= 1) return 0;
  const arcLength = count * CHAIR_ARC_SPACING;
  return (arcLength / radius) * (180 / Math.PI);
}

// Position (x, z) de chaque siège, par bloc, SANS numéro ni id encore —
// la numérotation globale 1-110 est calculée séparément (voir
// buildSeatLayout) car elle traverse les blocs rang par rang.
function buildFanBlockPositions(spec: BlockSpec, angleStartDeg: number): { rows: { x: number; z: number }[][]; angleEndDeg: number } {
  const blockSpanDeg = Math.max(
      ...spec.rowCounts.map((count, i) => angleSpanDeg(count, BASE_RADIUS + i * ROW_RADIAL_SPACING))
  );

  const rows: { x: number; z: number }[][] = [];

  spec.rowCounts.forEach((count, rowIndex) => {
    const radius = BASE_RADIUS + rowIndex * ROW_RADIAL_SPACING;
    const rowSpanDeg = angleSpanDeg(count, radius);
    const rowStartDeg = angleStartDeg + (blockSpanDeg - rowSpanDeg) / 2;

    const rowPositions: { x: number; z: number }[] = [];
    for (let c = 0; c < count; c++) {
      const thetaDeg = count === 1 ? rowStartDeg + rowSpanDeg / 2 : rowStartDeg + (rowSpanDeg * c) / (count - 1);
      const theta = (thetaDeg * Math.PI) / 180;
      rowPositions.push({
        x: FOCAL_X + radius * Math.sin(theta),
        z: FOCAL_Z - radius * Math.cos(theta),
      });
    }
    rows.push(rowPositions);
  });

  return { rows, angleEndDeg: angleStartDeg + blockSpanDeg };
}

export function buildSeatLayout(): { seats: Seat[] } {
  const blockSpans = BLOCKS_BUILD_ORDER.map((spec) =>
      Math.max(...spec.rowCounts.map((count, i) => angleSpanDeg(count, BASE_RADIUS + i * ROW_RADIAL_SPACING)))
  );
  const totalSpan = blockSpans.reduce((a, b) => a + b, 0) + BLOCK_GAP_DEG * (BLOCKS_BUILD_ORDER.length - 1);

  // Positions géométriques de tous les blocs, gardées par bloc/par rang
  // (ordre de construction Bloc4→Bloc1, peu importe pour la suite : on
  // ré-associera chaque bloc à ses positions par son nom).
  let cursor = -totalSpan / 2;
  const positionsByBlock = new Map<string, { x: number; z: number }[][]>();
  BLOCKS_BUILD_ORDER.forEach((spec) => {
    const { rows, angleEndDeg } = buildFanBlockPositions(spec, cursor);
    positionsByBlock.set(spec.name, rows);
    cursor = angleEndDeg + BLOCK_GAP_DEG;
  });

  // Numérotation globale 1-110 : on parcourt rang par rang (1 = scène),
  // et pour chaque profondeur de rang, on parcourt les blocs dans l'ordre
  // d'AFFICHAGE gauche->droite (Bloc1, Bloc2, Bloc3, Bloc4), en sautant
  // les blocs qui n'ont plus de rangée à cette profondeur.
  const DISPLAY_ORDER = ["Bloc1", "Bloc2", "Bloc3", "Bloc4"];
  const specByName = new Map(BLOCKS_BUILD_ORDER.map((s) => [s.name, s]));
  const maxRows = Math.max(...BLOCKS_BUILD_ORDER.map((s) => s.rowCounts.length));

  const seats: Seat[] = [];
  let seatNumber = 1;

  for (let rowIndex = 0; rowIndex < maxRows; rowIndex++) {
    for (const blockName of DISPLAY_ORDER) {
      const spec = specByName.get(blockName)!;
      if (rowIndex >= spec.rowCounts.length) continue; // ce bloc n'a pas de rangée à cette profondeur

      const rowPositions = positionsByBlock.get(blockName)![rowIndex];
      const isSpecialRow = rowIndex === 0 && spec.specialZoneOnRow1;
      const zone: SeatZone = isSpecialRow ? spec.specialZoneOnRow1! : "general";

      rowPositions.forEach((pos) => {
        seats.push({
          id: `seat-${seatNumber}`,
          zone,
          block: blockName,
          label: `${seatNumber}`,
          x: pos.x,
          z: pos.z,
          guestId: null,
        });
        seatNumber++;
      });
    }
  }

  return { seats };
}