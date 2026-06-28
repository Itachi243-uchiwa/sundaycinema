"use client";

import { Suspense } from "react";
import { Billboard, Text, useTexture } from "@react-three/drei";
import * as THREE from "three";
import PhotoCorner from "./PhotoCorner";
import {
    ROOM,
    STAGE,
    CLIM_UNITS,
    RECEPTION_DESK,
    DOORS,
    POUBELLES_ALCOVE,
    POPCORN_ANNEX,
    EXTERIOR_ZONE,
} from "@/lib/roomLayout";

const PAPER = "#ece7da";
const RED = "#E83F3F";

function Floor() {
    return (
        <group>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROOM.width / 2, 0, ROOM.depth / 2]} receiveShadow>
                <planeGeometry args={[ROOM.width, ROOM.depth]} />
                <meshStandardMaterial color="#28262e" roughness={0.92} />
            </mesh>
            {/* grille technique au sol, type plan CAD */}
            <gridHelper
                args={[Math.max(ROOM.width, ROOM.depth) * 1.4, Math.max(ROOM.width, ROOM.depth) * 1.4 * 2, "#3a3742", "#322f38"]}
                position={[ROOM.width / 2, 0.001, ROOM.depth / 2]}
            />
        </group>
    );
}

function WallSegment({
                         x0,
                         z0,
                         x1,
                         z1,
                         height = 3,
                     }: {
    x0: number;
    z0: number;
    x1: number;
    z1: number;
    height?: number;
}) {
    const length = Math.hypot(x1 - x0, z1 - z0);
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const angle = Math.atan2(z1 - z0, x1 - x0);
    return (
        <mesh position={[cx, height / 2, cz]} rotation={[0, -angle, 0]} castShadow receiveShadow>
            <boxGeometry args={[length, height, 0.18]} />
            <meshStandardMaterial color="#36333d" roughness={0.8} />
        </mesh>
    );
}

function RoomWalls() {
    const { width, depth } = ROOM;
    return (
        <group>
            {/* mur du fond (scène) - segments de part et d'autre de la scène */}
            <WallSegment x0={0} z0={depth} x1={STAGE.x0} z1={depth} />
            <WallSegment x0={STAGE.x1} z0={depth} x1={width} z1={depth} />
            {/* mur avant (entrée) */}
            <WallSegment x0={0} z0={0} x1={width} z1={0} height={2.2} />
            {/* mur gauche, avec alcôve poubelles */}
            <WallSegment x0={0} z0={0} x1={0} z1={POUBELLES_ALCOVE.z0} />
            <WallSegment x0={0} z0={POUBELLES_ALCOVE.z1} x1={0} z1={depth} />
            {/* mur droit, avec ouverture porte pop-corn proche de l'entrée */}
            <WallSegment x0={width} z0={3} x1={width} z1={depth} />
        </group>
    );
}

// Écran géant sur l'estrade, affichant l'affiche de l'événement.
// La face avec l'affiche regarde les sièges (normale vers -Z, côté
// entrée, où se trouve la caméra par défaut) ; côté scène, on voit un
// dos sobre — un vrai écran de cinéma n'est pas transparent ni à
// l'envers de son propre dos.
function StageScreen() {
    const texture = useTexture("/stage-screen.png");
    const cx = (STAGE.x0 + STAGE.x1) / 2;
    const screenW = 10.0;
    const screenH = 6.4;
    const screenY = screenH / 2 + STAGE.height + 0.3;
    const screenZ = STAGE.z1 - 0.15; // collé au mur du fond

    return (
        <group position={[cx, screenY, screenZ]}>
            {/* face avant : affiche, tournée vers les sièges */}
            <mesh rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[screenW, screenH]} />
                <meshBasicMaterial map={texture} toneMapped={false} />
            </mesh>
            <lineSegments rotation={[0, Math.PI, 0]} position={[0, 0, -0.01]}>
                <edgesGeometry args={[new THREE.PlaneGeometry(screenW, screenH)]} />
                <lineBasicMaterial color={RED} />
            </lineSegments>

            {/* dos de l'écran, visible depuis la caméra par défaut (côté entrée) */}
            <mesh position={[0, 0, 0.02]}>
                <planeGeometry args={[screenW, screenH]} />
                <meshStandardMaterial color="#1a1820" roughness={0.7} />
            </mesh>
            <lineSegments position={[0, 0, 0.03]}>
                <edgesGeometry args={[new THREE.PlaneGeometry(screenW, screenH)]} />
                <lineBasicMaterial color={RED} />
            </lineSegments>
        </group>
    );
}

function Stage() {
    const cx = (STAGE.x0 + STAGE.x1) / 2;
    const cz = (STAGE.z0 + STAGE.z1) / 2;
    const w = STAGE.x1 - STAGE.x0;
    const d = STAGE.z1 - STAGE.z0;
    return (
        <group>
            <mesh position={[cx, STAGE.height / 2, cz]} castShadow receiveShadow>
                <boxGeometry args={[w, STAGE.height, d]} />
                <meshStandardMaterial color="#2b2730" roughness={0.65} />
            </mesh>
            {/* liseré rouge au bord avant de l'estrade */}
            <mesh position={[cx, STAGE.height + 0.01, STAGE.z0]}>
                <boxGeometry args={[w, 0.03, 0.08]} />
                <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.8} />
            </mesh>
            <spotLight
                position={[cx, 6.5, cz + 0.5]}
                angle={0.55}
                penumbra={0.6}
                intensity={32}
                color="#ffe9d2"
                castShadow
                target-position={[cx, 0, STAGE.z0]}
            />
            <Suspense fallback={null}>
                <StageScreen />
            </Suspense>
            <Billboard position={[cx, STAGE.height + 0.35, STAGE.z0 - 0.6]}>
                <Text fontSize={0.35} color={PAPER} anchorX="center" anchorY="middle" letterSpacing={0.08}>
                    ESTRADE
                </Text>
            </Billboard>
        </group>
    );
}

function ClimUnits() {
    return (
        <>
            {CLIM_UNITS.map((c) => (
                <group key={c.id} position={[c.x, 1.4, c.z]}>
                    <mesh>
                        <boxGeometry args={[0.5, 0.22, 0.22]} />
                        <meshStandardMaterial color="#4a4654" />
                    </mesh>
                    <Billboard position={[0, 0.3, 0]}>
                        <Text fontSize={0.16} color="#b8b3a8" anchorX="center">
                            CLIM
                        </Text>
                    </Billboard>
                </group>
            ))}
        </>
    );
}

function ReceptionDesk() {
    return (
        <group position={[RECEPTION_DESK.x, 0, RECEPTION_DESK.z]}>
            <mesh position={[0, 0.45, 0]} castShadow>
                <boxGeometry args={[RECEPTION_DESK.width, 0.9, RECEPTION_DESK.depth]} />
                <meshStandardMaterial color="#2b2730" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.91, 0]}>
                <boxGeometry args={[RECEPTION_DESK.width, 0.02, RECEPTION_DESK.depth]} />
                <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.4} />
            </mesh>
            <Billboard position={[0, 1.3, 0]}>
                <Text fontSize={0.22} color={PAPER} anchorX="center">
                    ACCUEIL
                </Text>
            </Billboard>
        </group>
    );
}

function Door({ x, z, side }: { x: number; z: number; side: "left" | "right" }) {
    return (
        <group position={[x, 0, z]}>
            <mesh position={[side === "left" ? 0.02 : -0.02, 1.05, 0]}>
                <boxGeometry args={[0.05, 2.1, 0.9]} />
                <meshStandardMaterial color="#4a4654" />
            </mesh>
            <Billboard position={[side === "left" ? 0.4 : -0.4, 2.3, 0]}>
                <Text fontSize={0.18} color="#b8b3a8" anchorX="center">
                    PORTE
                </Text>
            </Billboard>
        </group>
    );
}

function MarkedZone({
                        x0,
                        x1,
                        z0,
                        z1,
                        label,
                        color,
                    }: {
    x0: number;
    x1: number;
    z0: number;
    z1: number;
    label: string;
    color: string;
}) {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const w = x1 - x0;
    const d = z1 - z0;
    return (
        <group>
            <mesh position={[cx, 0.01, cz]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[w, d]} />
                <meshStandardMaterial color={color} transparent opacity={0.16} />
            </mesh>
            <lineSegments position={[cx, 0.02, cz]} rotation={[-Math.PI / 2, 0, 0]}>
                <edgesGeometry args={[new THREE.PlaneGeometry(w, d)]} />
                <lineBasicMaterial color={color} />
            </lineSegments>
            <Billboard position={[cx, 0.55, cz]}>
                <Text fontSize={0.24} color={color} anchorX="center" letterSpacing={0.06}>
                    {label}
                </Text>
            </Billboard>
        </group>
    );
}

function Annexes() {
    return (
        <group>
            {/* annexe pop-corn + couloir extérieur, à droite de la salle */}
            <WallSegment x0={POPCORN_ANNEX.x0} z0={POPCORN_ANNEX.z0} x1={POPCORN_ANNEX.x0} z1={POPCORN_ANNEX.z1} height={2.2} />
            <WallSegment x0={POPCORN_ANNEX.x0} z0={POPCORN_ANNEX.z1} x1={POPCORN_ANNEX.x1} z1={POPCORN_ANNEX.z1} height={2.2} />
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[(POPCORN_ANNEX.x0 + POPCORN_ANNEX.x1) / 2, 0, (POPCORN_ANNEX.z0 + POPCORN_ANNEX.z1) / 2]}
                receiveShadow
            >
                <planeGeometry args={[POPCORN_ANNEX.x1 - POPCORN_ANNEX.x0, POPCORN_ANNEX.z1 - POPCORN_ANNEX.z0]} />
                <meshStandardMaterial color="#221f26" roughness={0.92} />
            </mesh>
            <Billboard position={[(POPCORN_ANNEX.x0 + POPCORN_ANNEX.x1) / 2, 1.3, (POPCORN_ANNEX.z0 + POPCORN_ANNEX.z1) / 2]}>
                <Text fontSize={0.18} color="#b8b3a8" anchorX="center">
                    STAND POP-CORN
                </Text>
            </Billboard>

            {/* zone extérieure - simple bande au sol, pas de murs, juste un repère */}
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[(EXTERIOR_ZONE.x0 + EXTERIOR_ZONE.x1) / 2, -0.01, (EXTERIOR_ZONE.z0 + EXTERIOR_ZONE.z1) / 2]}
            >
                <planeGeometry args={[EXTERIOR_ZONE.x1 - EXTERIOR_ZONE.x0, EXTERIOR_ZONE.z1 - EXTERIOR_ZONE.z0]} />
                <meshStandardMaterial color="#19181d" roughness={1} />
            </mesh>
            <Billboard position={[(EXTERIOR_ZONE.x0 + EXTERIOR_ZONE.x1) / 2, 0.4, EXTERIOR_ZONE.z0 + 1]}>
                <Text fontSize={0.24} color="#736d60" anchorX="center" letterSpacing={0.05}>
                    EXTÉRIEURE
                </Text>
            </Billboard>

            <MarkedZone {...POUBELLES_ALCOVE} label="POUBELLES" color="#7d8fa5" />
            <Suspense fallback={null}>
                <PhotoCorner />
            </Suspense>
        </group>
    );
}

export default function RoomModel() {
    return (
        <group>
            <Floor />
            <RoomWalls />
            <Stage />
            <ClimUnits />
            <ReceptionDesk />
            {DOORS.map((d) => (
                <Door key={d.id} x={d.x} z={d.z} side={d.side} />
            ))}
            <Annexes />
        </group>
    );
}