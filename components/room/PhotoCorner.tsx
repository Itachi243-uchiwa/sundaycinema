"use client";

import { useMemo, useRef } from "react";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";
import { PHOTOS_ZONE } from "@/lib/roomLayout";

const GOLD = "#cda454";
const VELVET = "#5e1422";
const VELVET_DARK = "#3d0d16";
const NAVY = "#16243d";

/**
 * Génère la toile de fond "step & repeat" (logo + texte répétés en grille,
 * comme un photocall de première de cinéma) via un canvas procédural —
 * aucune image externe nécessaire.
 */
function useStepAndRepeatTexture() {
    return useMemo(() => {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 1024;
        const ctx = canvas.getContext("2d");
        if (!ctx) return new THREE.CanvasTexture(canvas);

        ctx.fillStyle = NAVY;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const cellW = 205;
        const cellH = 150;
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";

        for (let row = -1; row * cellH < canvas.height + cellH; row++) {
            const offsetX = (row % 2 === 0 ? 0 : cellW / 2) - cellW;
            for (let col = -1; col * cellW + offsetX < canvas.width + cellW; col++) {
                const x = col * cellW + offsetX;
                const y = row * cellH;

                // petit insigne cœur/pellicule
                ctx.fillStyle = GOLD;
                ctx.beginPath();
                ctx.arc(x + 26, y + 46, 11, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = NAVY;
                ctx.font = "bold 13px sans-serif";
                ctx.fillText("CC", x + 19, y + 50);

                ctx.fillStyle = "#f3efe4";
                ctx.font = "bold 25px sans-serif";
                ctx.fillText("COMPASSION", x + 4, y + 80);
                ctx.fillStyle = GOLD;
                ctx.font = "bold 30px sans-serif";
                ctx.fillText("CINÉ", x + 4, y + 110);
                ctx.fillStyle = "#cdd6e0";
                ctx.font = "12px sans-serif";
                ctx.fillText("AVANT-PREMIÈRE", x + 4, y + 128);
            }
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.needsUpdate = true;
        return tex;
    }, []);
}

function VelvetRope({ from, to }: { from: [number, number, number]; to: [number, number, number] }) {
    const curve = useMemo(() => {
        const mid: [number, number, number] = [
            (from[0] + to[0]) / 2,
            Math.min(from[1], to[1]) - 0.22,
            (from[2] + to[2]) / 2,
        ];
        return new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(...from),
            new THREE.Vector3(...mid),
            new THREE.Vector3(...to)
        );
    }, [from, to]);
    const geometry = useMemo(() => new THREE.TubeGeometry(curve, 16, 0.035, 8, false), [curve]);
    return (
        <mesh geometry={geometry} castShadow>
            <meshStandardMaterial color={VELVET} roughness={0.5} />
        </mesh>
    );
}

function Stanchion({ x, z }: { x: number; z: number }) {
    const topY = 0.95;
    return (
        <group position={[x, 0, z]}>
            <mesh position={[0, 0.02, 0]} castShadow>
                <cylinderGeometry args={[0.13, 0.15, 0.04, 20]} />
                <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[0, topY / 2, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.035, topY, 16]} />
                <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0, topY + 0.06, 0]} castShadow>
                <sphereGeometry args={[0.07, 16, 16]} />
                <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.15} />
            </mesh>
        </group>
    );
}

function CinemaArmchair({ x, z }: { x: number; z: number }) {
    return (
        <group position={[x, 0, z]}>
            {/* pied central façon fauteuil de cinéma vintage */}
            <mesh position={[0, 0.22, 0]} castShadow>
                <cylinderGeometry args={[0.05, 0.09, 0.4, 12]} />
                <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
                <cylinderGeometry args={[0.22, 0.22, 0.04, 20]} />
                <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.3} />
            </mesh>

            {/* assise */}
            <mesh position={[0, 0.46, 0.03]} castShadow>
                <boxGeometry args={[0.62, 0.16, 0.58]} />
                <meshStandardMaterial color={VELVET} roughness={0.85} />
            </mesh>
            {/* dossier, légèrement incliné */}
            <mesh position={[0, 0.82, -0.24]} rotation={[0.12, 0, 0]} castShadow>
                <boxGeometry args={[0.62, 0.72, 0.16]} />
                <meshStandardMaterial color={VELVET} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.82, -0.16]} rotation={[0.12, 0, 0]}>
                <boxGeometry args={[0.5, 0.6, 0.03]} />
                <meshStandardMaterial color={VELVET_DARK} roughness={0.9} />
            </mesh>
            {/* accoudoirs */}
            {[-1, 1].map((side) => (
                <group key={side}>
                    <mesh position={[side * 0.34, 0.58, 0.02]} castShadow>
                        <boxGeometry args={[0.1, 0.08, 0.55]} />
                        <meshStandardMaterial color={VELVET} roughness={0.85} />
                    </mesh>
                    <mesh position={[side * 0.34, 0.4, 0.2]} castShadow>
                        <boxGeometry args={[0.1, 0.4, 0.12]} />
                        <meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.35} />
                    </mesh>
                </group>
            ))}
        </group>
    );
}

function PropTable({ x, z }: { x: number; z: number }) {
    return (
        <group position={[x, 0, z]}>
            <mesh position={[0, 0.4, 0]} castShadow>
                <cylinderGeometry args={[0.03, 0.03, 0.8, 8]} />
                <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.81, 0]} castShadow>
                <cylinderGeometry args={[0.28, 0.28, 0.025, 24]} />
                <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.2} />
            </mesh>
            <Billboard position={[0, 1.05, 0]}>
                <Text fontSize={0.1} color="#f3efe4" anchorX="center">
                    PHOTOBOOTH
                </Text>
            </Billboard>
        </group>
    );
}

function TripodCamera({ x, z, rotationY = 0 }: { x: number; z: number; rotationY?: number }) {
    const legAngle = 0.38;
    return (
        <group position={[x, 0, z]} rotation={[0, rotationY, 0]}>
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a, i) => (
                <mesh
                    key={i}
                    position={[Math.sin(a) * 0.28, 0.5, Math.cos(a) * 0.28]}
                    rotation={[Math.cos(a) * legAngle, 0, -Math.sin(a) * legAngle]}
                    castShadow
                >
                    <cylinderGeometry args={[0.018, 0.018, 1.05, 6]} />
                    <meshStandardMaterial color="#2a2730" metalness={0.4} roughness={0.5} />
                </mesh>
            ))}
            <mesh position={[0, 1.05, 0]} castShadow>
                <boxGeometry args={[0.22, 0.16, 0.3]} />
                <meshStandardMaterial color="#15141a" roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.05, 0.18]} castShadow>
                <cylinderGeometry args={[0.07, 0.08, 0.16, 16]} />
                <meshStandardMaterial color="#0e0d11" roughness={0.3} />
            </mesh>
        </group>
    );
}

export default function PhotoCorner() {
    const texture = useStepAndRepeatTexture();

    // Tout est construit en coordonnées LOCALES : la toile de fond regarde
    // localement vers +Z, comme avant. Le groupe englobant ci-dessous fait
    // ensuite pivoter cet ensemble de 90° pour que +Z local devienne +X
    // monde — c'est-à-dire vers l'accueil (situé à x élevé), et non plus
    // vers la scène. Aucune position interne n'a besoin d'être recalculée
    // à la main : la rotation s'applique au bloc entier.
    const depthExtent = PHOTOS_ZONE.x1 - PHOTOS_ZONE.x0; // profondeur dispo depuis le mur
    const widthExtent = PHOTOS_ZONE.z1 - PHOTOS_ZONE.z0; // largeur dispo le long du mur

    const backdropZ = 0.18; // collée au mur (origine du groupe)
    const backdropW = widthExtent - 0.3;
    const backdropH = 2.3;
    const chairZ = 1.35;
    const ropeZ = 2.05;
    const ropeHalfSpan = backdropW / 2 + 0.1;
    const carpetCenterZ = depthExtent / 2;

    texture.repeat.set(backdropW / 1.4, backdropH / 1.4);

    // Ancre = point du mur gauche où se trouve l'origine locale (0,0,0),
    // c'est-à-dire le centre de la toile de fond une fois plaquée au mur.
    const anchorX = PHOTOS_ZONE.x0 + 0.18;
    const anchorZ = (PHOTOS_ZONE.z0 + PHOTOS_ZONE.z1) / 2;

    return (
        <group position={[anchorX, 0, anchorZ]} rotation={[0, Math.PI / 2, 0]}>
            {/* tapis rouge */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, carpetCenterZ]}>
                <planeGeometry args={[widthExtent - 0.1, depthExtent - 0.1]} />
                <meshStandardMaterial color="#7a1119" roughness={0.95} />
            </mesh>

            {/* toile de fond step & repeat */}
            <mesh position={[0, backdropH / 2, backdropZ]} castShadow>
                <planeGeometry args={[backdropW, backdropH]} />
                <meshStandardMaterial map={texture} roughness={0.85} />
            </mesh>
            {/* montants noirs façon photocall */}
            {[-1, 1].map((side) => (
                <mesh key={side} position={[(side * backdropW) / 2, backdropH / 2, backdropZ - 0.04]}>
                    <boxGeometry args={[0.05, backdropH, 0.05]} />
                    <meshStandardMaterial color="#15141a" roughness={0.6} />
                </mesh>
            ))}

            {/* enseigne "Avant-Première Mondiale" */}
            <group position={[0, backdropH + 0.35, backdropZ + 0.05]}>
                <mesh castShadow>
                    <boxGeometry args={[backdropW * 0.82, 0.55, 0.06]} />
                    <meshStandardMaterial color={NAVY} roughness={0.5} />
                </mesh>
                <Text
                    position={[0, 0.1, 0.04]}
                    fontSize={0.155}
                    color={GOLD}
                    anchorX="center"
                    anchorY="middle"
                    fontWeight="bold"
                    letterSpacing={0.02}
                    maxWidth={backdropW * 0.78}
                >
                    AVANT-PREMIÈRE
                </Text>
                <Text
                    position={[0, -0.12, 0.04]}
                    fontSize={0.155}
                    color={GOLD}
                    anchorX="center"
                    anchorY="middle"
                    fontWeight="bold"
                    letterSpacing={0.02}
                >
                    MONDIALE
                </Text>
            </group>

            <CinemaArmchair x={0} z={chairZ} />

            <Stanchion x={-ropeHalfSpan} z={ropeZ} />
            <Stanchion x={ropeHalfSpan} z={ropeZ} />
            <VelvetRope from={[-ropeHalfSpan, 0.95, ropeZ]} to={[ropeHalfSpan, 0.95, ropeZ]} />

            <PropTable x={backdropW / 2 + 0.35} z={chairZ + 0.1} />
            <TripodCamera x={-backdropW / 2 - 0.4} z={chairZ + 0.25} rotationY={Math.PI * 0.15} />

            <Billboard position={[0, backdropH + 0.95, backdropZ]}>
                <Text fontSize={0.22} color="#5fd4d4" anchorX="center" letterSpacing={0.06}>
                    PHOTOS
                </Text>
            </Billboard>
        </group>
    );
}