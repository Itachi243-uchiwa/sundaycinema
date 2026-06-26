import { Seat, SeatZone, RegieStation } from "./types";

/*
  Repère du plan (mètres), vue de dessus :
    x : 0 -> gauche, croît vers la droite
    z : 0 -> côté entrée / accueil, croît vers la scène (fond de salle)

  La salle principale fait 22m (largeur) x 18m (profondeur).
  Une allée centrale de 1.4m sépare le bloc gauche et le bloc droit,
  exactement comme sur le croquis (deux blocs de chaises séparés par un couloir).

  Ordre, du fond de salle vers l'entrée (comme sur le croquis) :
    scène -> climatisations -> staff/intervenants -> responsables -> public -> accueil
*/

export const ROOM = {
  width: 22,
  depth: 18,
  aisleCenterX: 11,
  aisleWidth: 2,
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
  { id: "clim-3", x: ROOM.aisleCenterX, z: 0.6 },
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
  Bloc principal (gauche ou droite) : grille régulière de `cols` colonnes
  x `rows` rangées, où la rangée 0 (la plus proche de la scène, z le plus
  grand) est PARTAGÉE entre deux zones : les premières colonnes restent en
  zone générale, les colonnes suivantes appartiennent à la zone spéciale
  (responsables / intervenants). Toutes les rangées utilisent EXACTEMENT
  les mêmes positions de colonnes : la rangée spéciale est donc bien DANS
  l'alignement des rangées générales, juste devant — pas une forme détachée.
*/
function buildBlock(opts: {
  prefix: string;
  generalZone: SeatZone;
  specialZone: SeatZone;
  specialPrefix: string;
  cols: number;
  rows: number; // total, rangée spéciale incluse
  specialCols: number; // nombre de colonnes (à partir de la droite du bloc gauche / de la gauche du bloc droit) en zone spéciale, sur la rangée 0
  specialSide: "start" | "end"; // de quel côté de la rangée 0 commence la zone spéciale
  xStart: number;
  xEnd: number;
  zStage: number; // z de la rangée 0 (la plus proche de la scène)
  zEntrance: number; // z de la dernière rangée (la plus proche de l'entrée)
}): Seat[] {
  const {
    prefix,
    generalZone,
    specialZone,
    specialPrefix,
    cols,
    rows,
    specialCols,
    specialSide,
    xStart,
    xEnd,
    zStage,
    zEntrance,
  } = opts;

  const colStep = (xEnd - xStart) / (cols - 1);
  const rowStep = (zStage - zEntrance) / (rows - 1);

  const seats: Seat[] = [];
  let generalN = 1;
  let specialN = 1;

  for (let r = 0; r < rows; r++) {
    const z = zEntrance + r * rowStep; // r=0 -> entrée ; r=rows-1 -> scène
    const isFrontRow = r === rows - 1;
    for (let c = 0; c < cols; c++) {
      const x = xStart + c * colStep;
      const inSpecialRange =
        isFrontRow &&
        (specialSide === "end" ? c >= cols - specialCols : c < specialCols);

      if (inSpecialRange) {
        seats.push({
          id: `${specialPrefix}-${specialN}`,
          zone: specialZone,
          label: `${specialPrefix}${specialN}`,
          x,
          z,
          guestId: null,
        });
        specialN++;
      } else {
        seats.push({
          id: `${prefix}-${generalN}`,
          zone: generalZone,
          label: String(generalN),
          x,
          z,
          guestId: null,
        });
        generalN++;
      }
    }
  }
  return seats;
}

export function buildSeatLayout(): { seats: Seat[]; regie: RegieStation } {
  const seats: Seat[] = [];

  // Ilot Staff / Comité — 2 colonnes x 4 rangées, collé au mur du fond,
  // juste à côté de l'estrade (même profondeur que la scène).
  {
    const cols = 2;
    const rows = 4;
    const xStart = 19.3;
    const xEnd = 20.7;
    const zNear = 15.6; // rangée la plus proche de l'entrée (du bloc staff)
    const zFar = 17.8; // rangée collée au mur du fond
    const colStep = (xEnd - xStart) / (cols - 1);
    const rowStep = (zFar - zNear) / (rows - 1);
    let n = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        seats.push({
          id: `S-${n}`,
          zone: "staff",
          label: `S${n}`,
          x: xStart + c * colStep,
          z: zNear + r * rowStep,
          guestId: null,
        });
        n++;
      }
    }
  }

  // Bloc gauche (visuellement) — contient Responsables. 9 colonnes x 7
  // rangées. La rangée la plus proche de la scène contient : 6 places
  // Responsables (côté allée centrale, donc proches de xEnd) + 3 places
  // générales (côté mur, proches de xStart), alignées dans la rangée.
  seats.push(
    ...buildBlock({
      prefix: "GL",
      generalZone: "general-left",
      specialZone: "responsables",
      specialPrefix: "R",
      cols: 9,
      rows: 7,
      specialCols: 6,
      specialSide: "start",
      xStart: 12,
      xEnd: 21,
      zStage: 13.8,
      zEntrance: 6.6,
    })
  );

  // Bloc droit (visuellement) — contient Intervenants. 9 colonnes x 7
  // rangées. La rangée la plus proche de la scène contient : 7 places
  // Intervenants (côté allée centrale, proches de xEnd) + 2 places
  // générales (côté mur, proches de xStart), alignées dans la rangée.
  seats.push(
    ...buildBlock({
      prefix: "GR",
      generalZone: "general-right",
      specialZone: "intervenants",
      specialPrefix: "I",
      cols: 9,
      rows: 7,
      specialCols: 7,
      specialSide: "end",
      xStart: 1,
      xEnd: 10,
      zStage: 13.8,
      zEntrance: 6.6,
    })
  );

  const regie: RegieStation = {
    id: "regie-danny",
    label: "Régie",
    x: 11.3,
    z: 12.6, // 2ème rangée à partir de la scène, près de l'allée
    guestId: null,
  };

  return { seats, regie };
}
