"use client"

import { useRef, useEffect, useState } from "react"
import { useBox } from "@react-three/cannon"
import { useFrame } from "@react-three/fiber"
import { Html } from "@react-three/drei" // ADD THIS IMPORT
import { useOptimizationStore } from "@/store/optimization-store"
import type { Box } from "@/types/box"
import * as THREE from "three"

interface EnhancedPhysicsBoxProps {
    box: Box
}

export function EnhancedPhysicsBox({ box }: EnhancedPhysicsBoxProps) {
    const { recordCollision, updateBoxPositionPhysics, boxDamages, calculateCollisionDamage } = useOptimizationStore() // ADD calculateCollisionDamage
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

                // Find the other box
                const otherBox = useOptimizationStore.getState().boxes.find(b => b.id === otherBoxId)
                if (otherBox && impactVelocity > 0.5) { // Only record significant collisions
                    const collisionData = calculateCollisionDamage(box, otherBox, impactVelocity)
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

        // Check for pre-existing damage first
        if (box.isDamaged && box.damageLevel && box.damageLevel > 0) {
            if (box.damageLevel > 60) {
                color = "#8B0000" // Dark red for severe pre-existing damage
                emissive = "#2D0000"
            } else if (box.damageLevel > 30) {
                color = "#B8860B" // Dark goldenrod for moderate damage  
                emissive = "#3D2B02"
            } else {
                color = "#DAA520" // Goldenrod for light damage
                emissive = "#453516"
            }
        }
        // Then check for real-time collision damage
        else if (isColliding) {
            color = "#ff0000"  // Bright red for active collision
            emissive = "#330000"
        } else if (damageLevel > 50) {
            color = "#ff4444" // Bright red for severe runtime damage
            emissive = "#110000"
        } else if (damageLevel > 20) {
            color = "#ffaa00" // Orange for moderate runtime damage
            emissive = "#221100"
        } else if (damageLevel > 5) {
            color = "#ffff00" // Yellow for light runtime damage  
            emissive = "#222200"
        } else {
            // Normal color based on temperature zone
            switch (box.temperatureZone) {
                case "frozen": color = "#00bcd4"; break
                case "cold": color = "#2196f3"; break
                case "regular": color = "#666666"; break
            }
        }

        // Calculate opacity - damaged boxes are more transparent
        const totalDamage = (box.damageLevel || 0) + damageLevel
        const opacity = Math.max(0.4, 1 - (totalDamage / 150))

        return { color, emissive, opacity }
    }

    const appearance = getBoxAppearance()

    // DEFINE totalDamage HERE WHERE IT'S NEEDED
    const totalDamage = (box.damageLevel || 0) + damageLevel

    return (
        <group>
            <mesh ref={ref}>
                <boxGeometry args={[box.width, box.height, box.length]} />
                <meshStandardMaterial
                    color={appearance.color}
                    emissive={appearance.emissive}
                    transparent={totalDamage > 0 || appearance.opacity < 1}
                    opacity={appearance.opacity}
                />
            </mesh>

            {/* Enhanced damage indicator */}
            {(damageLevel > 10 || (box.isDamaged && box.damageLevel && box.damageLevel > 10)) && (
                <mesh position={[0, box.height / 2 + 0.1, 0]}>
                    <sphereGeometry args={[0.1 + (totalDamage / 400), 8, 8]} />
                    <meshBasicMaterial
                        color={
                            box.isDamaged ? "#8B4513" : // Brown for pre-existing damage
                                totalDamage > 50 ? "#ff0000" : "#ffaa00" // Red/Orange for runtime damage
                        }
                        transparent
                        opacity={0.8}
                    />

                    {/* Damage cost indicator */}
                    {box.damageCost && box.damageCost > 0 && (
                        <Html position={[0, 0.3, 0]} center>
                            <div className="bg-red-900/90 text-white px-2 py-1 rounded text-xs border border-red-600">
                                ${box.damageCost.toFixed(0)} damage
                            </div>
                        </Html>
                    )}
                </mesh>
            )}

            {/* Collision flash effect */}
            {isColliding && (
                <mesh>
                    <boxGeometry args={[box.width + 0.2, box.height + 0.2, box.length + 0.2]} />
                    <meshStandardMaterial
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