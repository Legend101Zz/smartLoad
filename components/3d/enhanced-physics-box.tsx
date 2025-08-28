// Create components/3d/enhanced-physics-box.tsx
"use client"

import { useRef, useEffect, useState } from "react"
import { useBox } from "@react-three/cannon"
import { useFrame } from "@react-three/fiber"
import { useOptimizationStore } from "@/store/optimization-store"
import type { Box } from "@/types/box"
import * as THREE from "three"

interface EnhancedPhysicsBoxProps {
    box: Box
}

export function EnhancedPhysicsBox({ box }: EnhancedPhysicsBoxProps) {
    const { recordCollision, updateBoxPositionPhysics, boxDamages } = useOptimizationStore()
    const previousPosition = useRef<THREE.Vector3>(new THREE.Vector3())
    const previousVelocity = useRef<THREE.Vector3>(new THREE.Vector3())
    const [isColliding, setIsColliding] = useState(false)

    // Get damage data for this box
    const boxDamage = boxDamages.find(d => d.boxId === box.id)
    const damageLevel = boxDamage?.totalDamage || 0

    // Physics body with collision detection
    const [ref, api] = useBox(() => ({
        mass: box.weight / 100,
        position: [box.position.x, box.position.y, box.position.z],
        args: [box.width, box.height, box.length],
        material: {
            friction: box.isFragile ? 0.8 : 0.4,
            restitution: box.isFragile ? 0.1 : 0.3,
        },
        type: "Dynamic",
        onCollide: (e) => {
            console.log('Collision detected!', e)
            setIsColliding(true)

            // Calculate collision damage
            const otherBoxId = e.target.userData?.boxId
            if (otherBoxId) {
                // Get velocity at collision
                const currentVelocity = new THREE.Vector3()
                api.velocity.subscribe(v => currentVelocity.set(v[0], v[1], v[2]))

                const impactVelocity = currentVelocity.length()
                const collisionArea = Math.min(box.width * box.height, 4) // Simplified area calc

                // Find the other box
                const otherBox = useOptimizationStore.getState().boxes.find(b => b.id === otherBoxId)
                if (otherBox && impactVelocity > 0.5) { // Only record significant collisions
                    const collisionData = calculateCollisionDamage(box, otherBox, impactVelocity, collisionArea)
                    recordCollision(collisionData)
                }
            }

            // Reset collision flag after a short time
            setTimeout(() => setIsColliding(false), 1000)
        },
    }))

    // Subscribe to position updates
    useEffect(() => {
        const unsubscribe = api.position.subscribe((position) => {
            updateBoxPositionPhysics(box.id, {
                x: position[0],
                y: position[1],
                z: position[2],
            })
            previousPosition.current.set(position[0], position[1], position[2])
        })

        return unsubscribe
    }, [api.position, box.id, updateBoxPositionPhysics])

    // Get visual representation based on damage
    const getBoxAppearance = () => {
        let color = "#666666"
        let emissive = "#000000"

        if (isColliding) {
            color = "#ff0000"
            emissive = "#330000"
        } else if (damageLevel > 50) {
            color = "#ff4444" // Severely damaged - red
            emissive = "#110000"
        } else if (damageLevel > 20) {
            color = "#ffaa00" // Moderately damaged - orange
            emissive = "#221100"
        } else if (damageLevel > 5) {
            color = "#ffff00" // Lightly damaged - yellow
            emissive = "#222200"
        } else {
            // Normal color based on temperature zone
            switch (box.temperatureZone) {
                case "frozen": color = "#00bcd4"; break
                case "cold": color = "#2196f3"; break
                case "regular": color = "#666666"; break
            }
        }

        return { color, emissive, opacity: Math.max(0.5, 1 - (damageLevel / 200)) }
    }

    const appearance = getBoxAppearance()

    return (
        <group>
            <mesh ref={ref}>
                <boxGeometry args={[box.width, box.height, box.length]} />
                <meshStandardMaterial
                    {...appearance}
                    transparent={damageLevel > 0}
                />
            </mesh>

            {/* Damage indicator */}
            {damageLevel > 10 && (
                <mesh position={[0, box.height / 2 + 0.1, 0]}>
                    <sphereGeometry args={[0.1 + (damageLevel / 500), 8, 8]} />
                    <meshBasicMaterial
                        color={damageLevel > 50 ? "#ff0000" : "#ffaa00"}
                        transparent
                        opacity={0.8}
                    />
                </mesh>
            )}

            {/* Collision flash effect */}
            {isColliding && (
                <mesh>
                    <boxGeometry args={[box.width + 0.2, box.height + 0.2, box.length + 0.2]} />
                    <meshBasicMaterial
                        color="#ffffff"
                        transparent
                        opacity={0.5}
                        emissive="#ff0000"
                        emissiveIntensity={0.5}
                    />
                </mesh>
            )}
        </group>
    )
}