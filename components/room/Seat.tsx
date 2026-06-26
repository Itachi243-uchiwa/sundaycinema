"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text, useCursor } from "@react-three/drei";
import * as THREE from "three";
import { Seat, SeatVisualState, SEAT_STATE_COLOR, ZONE_AVAILABLE_COLOR } from "@/lib/types";

interface SeatMeshProps {
  seat: Seat;
  state: SeatVisualState;
  isHighlighted: boolean; // "localiser" une personne déjà placée
  onSelect: (id: string) => void;
}

export default function SeatMesh({ seat, state, isHighlighted, onSelect }: SeatMeshProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useCursor(hovered);

  useFrame((clock) => {
    if (ringRef.current && isHighlighted) {
      const t = clock.clock.elapsedTime;
      const s = 1 + Math.sin(t * 3) * 0.1;
      ringRef.current.scale.set(s, 1, s);
    }
    if (groupRef.current) {
      const targetScale = hovered ? 1.18 : state === "selecting" ? 1.08 : 1;
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.25);
    }
  });

  // Au repos (disponible), une place de zone spéciale garde sa couleur
  // d'identité (staff/responsables/intervenants). Dès qu'il y a de
  // l'activité (sélection ou attribution), la couleur d'état universelle
  // (orange/rouge) prend le dessus, pour que le flux reste lisible.
  const colorHex =
    state === "available"
      ? ZONE_AVAILABLE_COLOR[seat.zone] ?? SEAT_STATE_COLOR.available
      : SEAT_STATE_COLOR[state];

  const baseColor = useMemo(() => new THREE.Color(colorHex), [colorHex]);
  const emissiveColor = hovered ? "#ffffff" : baseColor;
  const emissiveIntensity = hovered ? 0.5 : state === "selecting" ? 0.55 : state === "occupied" ? 0.35 : 0.18;

  return (
    <group position={[seat.x, 0, seat.z]}>
      <group ref={groupRef}>
        <mesh
          position={[0, 0.22, 0]}
          castShadow
          onClick={(e) => {
            e.stopPropagation();
            onSelect(seat.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
        >
          <boxGeometry args={[0.42, 0.44, 0.42]} />
          <meshStandardMaterial
            color={baseColor}
            roughness={0.4}
            emissive={emissiveColor}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* dossier */}
        <mesh position={[0, 0.5, -0.19]} castShadow>
          <boxGeometry args={[0.42, 0.4, 0.05]} />
          <meshStandardMaterial color={baseColor} roughness={0.4} />
        </mesh>

        {/* numéro au dos du dossier (convention théâtre/cinéma réel),
            Billboard = toujours face à la caméra quel que soit l'angle */}
        <Billboard position={[0, 0.5, -0.26]}>
          <Text
            fontSize={0.15}
            color="#ece7da"
            anchorX="center"
            anchorY="middle"
            fontWeight="bold"
            outlineWidth={0.01}
            outlineColor="#0e0e10"
          >
            {seat.label}
          </Text>
        </Billboard>
      </group>

      {isHighlighted && (
        <mesh ref={ringRef} position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.42, 24]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
    </group>
  );
}
