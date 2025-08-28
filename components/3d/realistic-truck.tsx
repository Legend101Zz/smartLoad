"use client"
import { useRef, useEffect } from "react"
import { useFrame } from "@react-three/fiber"
import { useBox } from "@react-three/cannon"
import { Edges } from "@react-three/drei"
import { useOptimizationStore } from "@/store/optimization-store"
import * as THREE from "three"

interface RealisticTruckProps {
    dimensions: {
        width: number
        length: number
        height: number
    }
}

// Animation state for wheels and steering
const truckAnimationState = {
    wheelRotation: 0,
    steeringRotation: 0,
    speed: 0,
    turning: 0,
    acceleration: 0,
    braking: false
}


// Truck dimensions
const cabLength = 4 // Fixed cab length
const cabHeight = 3.5 // Cab height
const wheelRadius = 0.9
const wheelWidth = 0.4
const groundClearance = 0.3 // Space between truck bottom and ground
const truckElevation = wheelRadius + groundClearance // Total truck lift
const TRUCK_ELEVATION = truckElevation;

export function RealisticTruck({ dimensions }: RealisticTruckProps) {
    const { width, length, height } = dimensions
    const { isSimulationRunning } = useOptimizationStore()
    const cabWidth = width

    // Refs for animated parts
    const frontLeftWheelRef = useRef<THREE.Mesh>(null)
    const frontRightWheelRef = useRef<THREE.Mesh>(null)
    const rearLeftWheelRef = useRef<THREE.Mesh>(null)
    const rearRightWheelRef = useRef<THREE.Mesh>(null)
    const steeringWheelRef = useRef<THREE.Mesh>(null)

    // Physics bodies for truck parts - ADJUSTED FOR NEW HEIGHT
    const [floorRef] = useBox(() => ({
        position: [0, truckElevation - 0.05, 0], // Lifted up
        args: [width, 0.1, length],
        type: "Static",
    }))

    const [leftWallRef] = useBox(() => ({
        position: [-width / 2 - 0.05, truckElevation + height / 2, 0], // Lifted up
        args: [0.1, height, length],
        type: "Static",
    }))

    const [rightWallRef] = useBox(() => ({
        position: [width / 2 + 0.05, truckElevation + height / 2, 0], // Lifted up
        args: [0.1, height, length],
        type: "Static",
    }))

    const [backWallRef] = useBox(() => ({
        position: [0, truckElevation + height / 2, -length / 2 - 0.05], // Lifted up
        args: [width, height, 0.1],
        type: "Static",
    }))

    // Animation logic
    useFrame// Enhanced animation logic with more responsive wheel behavior
    useFrame((state, delta) => {
        if (!isSimulationRunning) {
            // Idle state - gradual wheel stop
            truckAnimationState.speed = Math.max(0, truckAnimationState.speed - delta * 2)
            truckAnimationState.acceleration = 0
            truckAnimationState.turning = Math.max(0, Math.abs(truckAnimationState.turning) - delta * 1) * Math.sign(truckAnimationState.turning)
            truckAnimationState.braking = false
        } else {
            // Simulate more realistic truck movement patterns
            const time = state.clock.getElapsedTime()

            // Enhanced acceleration patterns
            const baseAcceleration = Math.cos(time * 0.7) * 0.8
            const speedVariation = Math.sin(time * 0.5) * 1.5 + Math.sin(time * 0.3) * 1.0
            const turningVariation = Math.sin(time * 0.4) * 1.2

            // More dramatic acceleration changes
            truckAnimationState.acceleration = baseAcceleration
            truckAnimationState.braking = baseAcceleration < -0.3

            // Speed responds more dramatically to acceleration
            if (truckAnimationState.acceleration > 0.2) {
                // Accelerating - increase speed faster
                truckAnimationState.speed += truckAnimationState.acceleration * delta * 3
            } else if (truckAnimationState.braking) {
                // Braking - decrease speed quickly
                truckAnimationState.speed = Math.max(0, truckAnimationState.speed - Math.abs(truckAnimationState.acceleration) * delta * 4)
            } else {
                // Coasting - maintain or slightly adjust speed
                truckAnimationState.speed = Math.max(0, speedVariation * 0.8 + truckAnimationState.speed * 0.9)
            }

            // Enhanced turning with more dramatic steering
            truckAnimationState.turning = turningVariation
        }

        // Calculate wheel rotation with more responsive behavior
        const speedMultiplier = isSimulationRunning ?
            (truckAnimationState.acceleration > 0.2 ? 4 : // Fast spinning when accelerating
                truckAnimationState.braking ? 0.3 : // Slow spinning when braking  
                    2) : 0.1 // Very slow when idle

        truckAnimationState.wheelRotation += (truckAnimationState.speed * delta * speedMultiplier)

        // More dramatic steering response
        const targetSteering = truckAnimationState.turning * (isSimulationRunning ? 1.2 : 0.2)
        truckAnimationState.steeringRotation += (targetSteering - truckAnimationState.steeringRotation) * delta * 3

        // Apply enhanced animations to wheels with different behaviors
        const wheelSpeed = truckAnimationState.speed * (isSimulationRunning ? speedMultiplier : 0.1)

        if (frontLeftWheelRef.current) {
            frontLeftWheelRef.current.rotation.x = truckAnimationState.wheelRotation
            // Add subtle turning rotation to front wheels
            frontLeftWheelRef.current.rotation.y = truckAnimationState.steeringRotation * 0.3
        }
        if (frontRightWheelRef.current) {
            frontRightWheelRef.current.rotation.x = truckAnimationState.wheelRotation
            // Add subtle turning rotation to front wheels
            frontRightWheelRef.current.rotation.y = truckAnimationState.steeringRotation * 0.3
        }
        if (rearLeftWheelRef.current) {
            rearLeftWheelRef.current.rotation.x = truckAnimationState.wheelRotation
        }
        if (rearRightWheelRef.current) {
            rearRightWheelRef.current.rotation.x = truckAnimationState.wheelRotation
        }

        // Enhanced steering wheel animation
        if (steeringWheelRef.current) {
            steeringWheelRef.current.rotation.z = truckAnimationState.steeringRotation
        }
    })

    return (
        <group>
            {/* =============== TRUCK CAB (Front Section) - LIFTED UP =============== */}
            <group position={[0, truckElevation + cabHeight / 2, length / 2 + cabLength / 2]}>
                {/* Main Cab Body */}
                <mesh castShadow receiveShadow>
                    <boxGeometry args={[cabWidth - 0.2, cabHeight, cabLength]} />
                    <meshStandardMaterial
                        color="#0053E2" // Walmart Blue
                        roughness={0.3}
                        metalness={0.7}
                    />
                    <Edges color="#FFC220" lineWidth={2} />
                </mesh>

                {/* Cab Windows */}
                <group>
                    {/* Windshield */}
                    <mesh position={[0, 0.5, cabLength / 2 - 0.05]} rotation={[0.1, 0, 0]}>
                        <planeGeometry args={[cabWidth - 0.5, cabHeight - 0.8]} />
                        <meshStandardMaterial
                            color="#87CEEB"
                            transparent
                            opacity={0.3}
                            roughness={0.1}
                            metalness={0.9}
                        />
                    </mesh>

                    {/* Side Windows */}
                    <mesh position={[-cabWidth / 2 + 0.05, 0.3, 0]} rotation={[0, Math.PI / 2, 0]}>
                        <planeGeometry args={[cabLength - 1, cabHeight - 1]} />
                        <meshStandardMaterial
                            color="#87CEEB"
                            transparent
                            opacity={0.3}
                            roughness={0.1}
                            metalness={0.9}
                        />
                    </mesh>

                    <mesh position={[cabWidth / 2 - 0.05, 0.3, 0]} rotation={[0, -Math.PI / 2, 0]}>
                        <planeGeometry args={[cabLength - 1, cabHeight - 1]} />
                        <meshStandardMaterial
                            color="#87CEEB"
                            transparent
                            opacity={0.3}
                            roughness={0.1}
                            metalness={0.9}
                        />
                    </mesh>
                </group>

                {/* Steering Wheel */}
                <mesh
                    ref={steeringWheelRef}
                    position={[-1, 0, cabLength / 2 - 1]}
                    rotation={[Math.PI / 2, 0, 0]}
                >
                    <torusGeometry args={[0.4, 0.05, 8, 16]} />
                    <meshStandardMaterial color="#222222" roughness={0.8} />
                </mesh>

                {/* Dashboard */}
                <mesh position={[0, -0.8, cabLength / 2 - 0.8]}>
                    <boxGeometry args={[cabWidth - 0.4, 0.3, 1]} />
                    <meshStandardMaterial color="#333333" roughness={0.9} />
                </mesh>

                {/* Headlights */}
                <mesh position={[-cabWidth / 3, 0, cabLength / 2]} castShadow>
                    <cylinderGeometry args={[0.3, 0.3, 0.2, 8]} />
                    <meshStandardMaterial
                        color="#FFFFFF"
                        emissive={isSimulationRunning ? "#FFFFAA" : "#000000"}
                        emissiveIntensity={isSimulationRunning ? 0.5 : 0}
                    />
                </mesh>

                <mesh position={[cabWidth / 3, 0, cabLength / 2]} castShadow>
                    <cylinderGeometry args={[0.3, 0.3, 0.2, 8]} />
                    <meshStandardMaterial
                        color="#FFFFFF"
                        emissive={isSimulationRunning ? "#FFFFAA" : "#000000"}
                        emissiveIntensity={isSimulationRunning ? 0.5 : 0}
                    />
                </mesh>

                {/* Grille */}
                <mesh position={[0, -0.5, cabLength / 2]} castShadow>
                    <boxGeometry args={[cabWidth - 0.6, 0.8, 0.1]} />
                    <meshStandardMaterial color="#FFC220" roughness={0.7} metalness={0.8} />
                    <Edges color="#000000" lineWidth={1} />
                </mesh>
            </group>

            {/* =============== TRUCK BED/CONTAINER - LIFTED UP =============== */}
            <group>
                {/* Floor with enhanced styling - LIFTED UP */}
                <mesh ref={floorRef} receiveShadow position={[0, truckElevation - 0.05, 0]}>
                    <boxGeometry args={[width, 0.1, length]} />
                    <meshStandardMaterial
                        color="#2a2a2a"
                        roughness={0.8}
                        metalness={0.2}
                    />
                    <Edges color="#FFC220" lineWidth={1} />
                </mesh>

                {/* Enhanced Walls - LIFTED UP */}
                <mesh ref={leftWallRef} position={[-width / 2 - 0.05, truckElevation + height / 2, 0]}>
                    <boxGeometry args={[0.1, height, length]} />
                    <meshStandardMaterial color="#0053E2" transparent opacity={0.4} roughness={0.9} />
                    <Edges color="#FFC220" lineWidth={1} />
                </mesh>

                <mesh ref={rightWallRef} position={[width / 2 + 0.05, truckElevation + height / 2, 0]}>
                    <boxGeometry args={[0.1, height, length]} />
                    <meshStandardMaterial color="#0053E2" transparent opacity={0.4} roughness={0.9} />
                    <Edges color="#FFC220" lineWidth={1} />
                </mesh>

                <mesh ref={backWallRef} position={[0, truckElevation + height / 2, -length / 2 - 0.05]}>
                    <boxGeometry args={[width, height, 0.1]} />
                    <meshStandardMaterial color="#0053E2" transparent opacity={0.4} roughness={0.9} />
                    <Edges color="#FFC220" lineWidth={1} />
                </mesh>

                {/* Grid lines for reference - LIFTED UP */}
                <group position={[0, truckElevation, 0]}>
                    {Array.from({ length: Math.floor(width) + 1 }, (_, i) => (
                        <mesh key={`width-${i}`} position={[-width / 2 + i, 0.01, 0]}>
                            <boxGeometry args={[0.02, 0.01, length]} />
                            <meshStandardMaterial color="#FFC220" transparent opacity={0.3} />
                        </mesh>
                    ))}
                    {Array.from({ length: Math.floor(length) + 1 }, (_, i) => (
                        <mesh key={`length-${i}`} position={[0, 0.01, -length / 2 + i]}>
                            <boxGeometry args={[width, 0.01, 0.02]} />
                            <meshStandardMaterial color="#FFC220" transparent opacity={0.3} />
                        </mesh>
                    ))}
                </group>
            </group>

            {/* =============== WHEELS/TIRES - FIXED ROTATION =============== */}
            <group>
                {/* Front Left Wheel - ROTATED TO BE VERTICAL */}
                <mesh
                    ref={frontLeftWheelRef}
                    position={[-cabWidth / 2 - 0.3, wheelRadius, length / 2 + cabLength / 3]}
                    rotation={[0, 0, Math.PI / 2]} // THIS MAKES THE WHEEL VERTICAL!
                    castShadow
                    receiveShadow
                >
                    <cylinderGeometry args={[wheelRadius, wheelRadius, wheelWidth, 16]} />
                    <meshStandardMaterial color="#222222" roughness={0.9} />
                    <Edges color="#444444" lineWidth={1} />
                </mesh>

                {/* Front Right Wheel - ROTATED TO BE VERTICAL */}
                <mesh
                    ref={frontRightWheelRef}
                    position={[cabWidth / 2 + 0.3, wheelRadius, length / 2 + cabLength / 3]}
                    rotation={[0, 0, Math.PI / 2]} // THIS MAKES THE WHEEL VERTICAL!
                    castShadow
                    receiveShadow
                >
                    <cylinderGeometry args={[wheelRadius, wheelRadius, wheelWidth, 16]} />
                    <meshStandardMaterial color="#222222" roughness={0.9} />
                    <Edges color="#444444" lineWidth={1} />
                </mesh>

                {/* Rear Left Wheel - ROTATED TO BE VERTICAL */}
                <mesh
                    ref={rearLeftWheelRef}
                    position={[-width / 2 - 0.3, wheelRadius, -length / 3]}
                    rotation={[0, 0, Math.PI / 2]} // THIS MAKES THE WHEEL VERTICAL!
                    castShadow
                    receiveShadow
                >
                    <cylinderGeometry args={[wheelRadius, wheelRadius, wheelWidth, 16]} />
                    <meshStandardMaterial color="#222222" roughness={0.9} />
                    <Edges color="#444444" lineWidth={1} />
                </mesh>

                {/* Rear Right Wheel - ROTATED TO BE VERTICAL */}
                <mesh
                    ref={rearRightWheelRef}
                    position={[width / 2 + 0.3, wheelRadius, -length / 3]}
                    rotation={[0, 0, Math.PI / 2]} // THIS MAKES THE WHEEL VERTICAL!
                    castShadow
                    receiveShadow
                >
                    <cylinderGeometry args={[wheelRadius, wheelRadius, wheelWidth, 16]} />
                    <meshStandardMaterial color="#222222" roughness={0.9} />
                    <Edges color="#444444" lineWidth={1} />
                </mesh>

                {/* Wheel Rims - ADJUSTED POSITIONS */}
                {[
                    [-cabWidth / 2 - 0.3, wheelRadius, length / 2 + cabLength / 3],
                    [cabWidth / 2 + 0.3, wheelRadius, length / 2 + cabLength / 3],
                    [-width / 2 - 0.3, wheelRadius, -length / 3],
                    [width / 2 + 0.3, wheelRadius, -length / 3],
                ].map((position, index) => (
                    <mesh
                        key={`rim-${index}`}
                        position={position as [number, number, number]}
                        rotation={[0, 0, Math.PI / 2]} // RIMS ALSO VERTICAL
                    >
                        <cylinderGeometry args={[wheelRadius - 0.1, wheelRadius - 0.1, wheelWidth + 0.05, 16]} />
                        <meshStandardMaterial color="#666666" roughness={0.3} metalness={0.8} />
                    </mesh>
                ))}
            </group>

            {/* =============== TRUCK UNDERBODY/CHASSIS - LIFTED UP =============== */}
            <mesh position={[0, wheelRadius, 0]} castShadow>
                <boxGeometry args={[width + 0.5, 0.4, length + cabLength]} />
                <meshStandardMaterial color="#333333" roughness={0.8} metalness={0.5} />
                <Edges color="#555555" lineWidth={1} />
            </mesh>

            {/* =============== SUSPENSION/AXLES =============== */}
            {/* Front Axle */}
            <mesh position={[0, wheelRadius - 0.2, length / 2 + cabLength / 3]} castShadow>
                <cylinderGeometry args={[0.1, 0.1, cabWidth + 1, 8]} />
                <meshStandardMaterial color="#444444" roughness={0.8} metalness={0.6} />
            </mesh>

            {/* Rear Axle */}
            <mesh position={[0, wheelRadius - 0.2, -length / 3]} castShadow>
                <cylinderGeometry args={[0.1, 0.1, width + 1, 8]} />
                <meshStandardMaterial color="#444444" roughness={0.8} metalness={0.6} />
            </mesh>
        </group>
    )
}

// Export animation state for external use
export { truckAnimationState, TRUCK_ELEVATION }