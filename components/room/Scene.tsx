"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import RoomModel from "./RoomModel";
import SeatField from "./SeatField";
import { ROOM } from "@/lib/roomLayout";
import { useAccueilStore } from "@/lib/store";

export default function Scene({ onSeatTapped }: { onSeatTapped: (seatId: string) => void }) {
  const clearHighlight = useAccueilStore((s) => s.clearHighlight);
  const centerX = ROOM.width / 2;
  const centerZ = ROOM.depth / 2;

  // Caméra côté ENTRÉE (z négatif), regardant vers la scène — position
  // d'origine du projet. Avec cette caméra, le calcul caméra inverse
  // l'axe x à l'écran (x grand -> apparaît à gauche). Pour que Bloc1
  // reste bien affiché à GAUCHE malgré ça, roomLayout.ts construit les
  // blocs dans l'ordre inverse (Bloc4→Bloc1, x croissant) ; voir le
  // commentaire en tête de roomLayout.ts pour le détail.
  return (
      <Canvas
          shadows
          camera={{ position: [centerX, 18, -10], fov: 48 }}
          onPointerMissed={() => clearHighlight()}
          gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.5 }}
      >
        <color attach="background" args={["#1c1b22"]} />
        <fog attach="fog" args={["#1c1b22", 28, 52]} />

        <hemisphereLight color="#fff3e2" groundColor="#2a2730" intensity={0.9} />
        <ambientLight intensity={0.85} />
        <directionalLight
            position={[centerX - 6, 14, centerZ + 5]}
            intensity={1.1}
            castShadow
            shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[centerX + 8, 10, centerZ - 6]} intensity={0.5} />

        <RoomModel />
        <SeatField onSeatTapped={onSeatTapped} />

        <OrbitControls
            target={[centerX, 1, centerZ]}
            maxPolarAngle={Math.PI / 2.05}
            minDistance={4}
            maxDistance={42}
        />
      </Canvas>
  );
}