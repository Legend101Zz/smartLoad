"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls, Text, Html } from "@react-three/drei"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import * as THREE from "three"

// Enhanced package data with detailed loading instructions
const DEMO_PACKAGES = [
    // Stop 3 - Load first (heaviest, rear of truck)
    {
        id: 'heavy1',
        name: 'Industrial Motor',
        weight: 95,
        size: [2.2, 1.8, 1.6],
        color: '#c0392b',
        destination: 'Stop 3',
        priority: 1,
        loadOrder: 1,
        instructions: "Place at rear left corner, floor level. Use forklift or team lift.",
        ergonomics: "danger",
        fragile: false
    },
    {
        id: 'heavy2',
        name: 'Steel Equipment',
        weight: 88,
        size: [2.0, 1.6, 1.8],
        color: '#c0392b',
        destination: 'Stop 3',
        priority: 1,
        loadOrder: 2,
        instructions: "Adjacent to first box, maintain wall integrity.",
        ergonomics: "danger",
        fragile: false
    },
    {
        id: 'heavy3',
        name: 'Machinery Base',
        weight: 82,
        size: [1.8, 1.4, 1.7],
        color: '#c0392b',
        destination: 'Stop 3',
        priority: 1,
        loadOrder: 3,
        instructions: "Complete rear wall foundation.",
        ergonomics: "danger",
        fragile: false
    },

    // Stop 2 - Load second (medium weight, middle section)
    {
        id: 'medium1',
        name: 'Appliances',
        weight: 45,
        size: [1.6, 1.2, 1.4],
        color: '#e67e22',
        destination: 'Stop 2',
        priority: 2,
        loadOrder: 4,
        instructions: "Power zone placement - 75-150cm height for worker safety.",
        ergonomics: "power",
        fragile: false
    },
    {
        id: 'medium2',
        name: 'Electronics',
        weight: 38,
        size: [1.4, 1.0, 1.2],
        color: '#e67e22',
        destination: 'Stop 2',
        priority: 2,
        loadOrder: 5,
        instructions: "Fragile - handle with care, secure positioning.",
        ergonomics: "power",
        fragile: true
    },
    {
        id: 'medium3',
        name: 'Office Furniture',
        weight: 42,
        size: [1.7, 1.1, 1.3],
        color: '#e67e22',
        destination: 'Stop 2',
        priority: 2,
        loadOrder: 6,
        instructions: "Stack on heavy base for stability.",
        ergonomics: "power",
        fragile: false
    },
    {
        id: 'medium4',
        name: 'Computer Equipment',
        weight: 32,
        size: [1.3, 0.9, 1.1],
        color: '#e67e22',
        destination: 'Stop 2',
        priority: 2,
        loadOrder: 7,
        instructions: "Fragile electronics - top of stack, secure well.",
        ergonomics: "acceptable",
        fragile: true
    },

    // Stop 1 - Load last (light weight, front section - first to unload)
    {
        id: 'light1',
        name: 'Textiles',
        weight: 22,
        size: [1.4, 0.8, 1.1],
        color: '#27ae60',
        destination: 'Stop 1',
        priority: 3,
        loadOrder: 8,
        instructions: "Front section for easy first-stop access.",
        ergonomics: "power",
        fragile: false
    },
    {
        id: 'light2',
        name: 'Packaging',
        weight: 18,
        size: [1.2, 0.7, 1.0],
        color: '#27ae60',
        destination: 'Stop 1',
        priority: 3,
        loadOrder: 9,
        instructions: "Stack systematically for quick unload.",
        ergonomics: "power",
        fragile: false
    },
    {
        id: 'fragile1',
        name: 'Glassware',
        weight: 25,
        size: [1.2, 1.0, 1.0],
        color: '#8e44ad',
        destination: 'Stop 1',
        priority: 3,
        loadOrder: 10,
        instructions: "Top layer, maximum protection, easy access.",
        ergonomics: "power",
        fragile: true
    },
    {
        id: 'fragile2',
        name: 'Art Supplies',
        weight: 20,
        size: [1.1, 0.9, 0.9],
        color: '#8e44ad',
        destination: 'Stop 1',
        priority: 3,
        loadOrder: 11,
        instructions: "Final placement - most accessible position.",
        ergonomics: "power",
        fragile: true
    },
]

// Detailed loading phases with worker guidance
const LOADING_PHASES = [
    {
        phase: 'Pre-Loading Setup',
        description: 'Preparing loading area and reviewing delivery sequence',
        duration: 2000,
        icon: '📋',
        workerGuidance: 'Check route sheet, prepare equipment, verify package list'
    },
    {
        phase: 'Heavy Foundation Layer',
        description: 'Loading heaviest items first for truck stability',
        duration: 8000,
        icon: '🏗️',
        workerGuidance: 'Use proper lifting techniques, team lifts, or mechanical aids'
    },
    {
        phase: 'Medium Weight Stacking',
        description: 'Building upon foundation with medium-weight items',
        duration: 6000,
        icon: '📦',
        workerGuidance: 'Maintain power zone placement (75-150cm) for worker safety'
    },
    {
        phase: 'Light & Fragile Completion',
        description: 'Completing load with accessible light items',
        duration: 4000,
        icon: '🎯',
        workerGuidance: 'Ensure easy access for first delivery stop'
    },
    {
        phase: 'Load Verification',
        description: 'Final safety check and load securing',
        duration: 2000,
        icon: '✅',
        workerGuidance: 'Verify weight distribution, secure load, safety inspection'
    }
]

// Realistic truck with loading indicators
function DetailedTruck({ activeLoadingZone }: { activeLoadingZone: string | null }) {
    return (
        <group position={[0, 0, 0]}>
            {/* Truck bed with sections */}
            <mesh position={[0, 0, 0]} receiveShadow>
                <boxGeometry args={[8, 0.3, 12]} />
                <meshStandardMaterial color="#34495e" roughness={0.8} />
            </mesh>

            {/* Loading zone indicators */}
            {activeLoadingZone && (
                <>
                    {/* Rear zone highlight */}
                    {activeLoadingZone === 'rear' && (
                        <mesh position={[0, 0.16, -3]} rotation={[-Math.PI / 2, 0, 0]}>
                            <planeGeometry args={[7.8, 4]} />
                            <meshBasicMaterial color="#e74c3c" transparent opacity={0.3} />
                        </mesh>
                    )}
                    {/* Middle zone highlight */}
                    {activeLoadingZone === 'middle' && (
                        <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <planeGeometry args={[7.8, 4]} />
                            <meshBasicMaterial color="#f39c12" transparent opacity={0.3} />
                        </mesh>
                    )}
                    {/* Front zone highlight */}
                    {activeLoadingZone === 'front' && (
                        <mesh position={[0, 0.16, 3]} rotation={[-Math.PI / 2, 0, 0]}>
                            <planeGeometry args={[7.8, 4]} />
                            <meshBasicMaterial color="#27ae60" transparent opacity={0.3} />
                        </mesh>
                    )}
                </>
            )}

            {/* Truck walls */}
            <mesh position={[-4, 2.5, 0]} receiveShadow>
                <boxGeometry args={[0.15, 5, 12]} />
                <meshStandardMaterial color="#7f8c8d" />
            </mesh>
            <mesh position={[4, 2.5, 0]} receiveShadow>
                <boxGeometry args={[0.15, 5, 12]} />
                <meshStandardMaterial color="#7f8c8d" />
            </mesh>
            <mesh position={[0, 2.5, -6]} receiveShadow>
                <boxGeometry args={[8, 5, 0.15]} />
                <meshStandardMaterial color="#7f8c8d" />
            </mesh>

            {/* Loading guides - floor markings */}
            <group position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                {/* Zone dividers */}
                <mesh position={[0, -2, 0]}>
                    <planeGeometry args={[8, 0.1]} />
                    <meshBasicMaterial color="#ffffff" />
                </mesh>
                <mesh position={[0, 2, 0]}>
                    <planeGeometry args={[8, 0.1]} />
                    <meshBasicMaterial color="#ffffff" />
                </mesh>

                {/* Center line */}
                <mesh position={[0, 0, 0]}>
                    <planeGeometry args={[0.1, 12]} />
                    <meshBasicMaterial color="#ffff00" />
                </mesh>
            </group>

            {/* Truck cab */}
            <mesh position={[0, 2, 8]} castShadow>
                <boxGeometry args={[6, 4, 4]} />
                <meshStandardMaterial color="#2c3e50" />
            </mesh>

            {/* Wheels */}
            {[[-2.8, -0.8, 7.5], [2.8, -0.8, 7.5], [-2.8, -0.8, -4], [2.8, -0.8, -4], [-2.8, -0.8, -1], [2.8, -0.8, -1]].map((pos, i) => (
                <mesh key={i} position={pos} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.9, 0.9, 0.6]} />
                    <meshStandardMaterial color="#111" />
                </mesh>
            ))}
        </group>
    )
}

// Enhanced package with detailed positioning and instructions
function DetailedPackage({ pkg, currentStep, isActive, targetPosition, showInstructions }: any) {
    const meshRef = useRef<THREE.Mesh>(null)
    const groupRef = useRef<THREE.Group>(null)
    const [position, setPosition] = useState([-15, pkg.size[1] / 2, (pkg.loadOrder - 6) * 1.5])
    const [isMoving, setIsMoving] = useState(false)
    const [hasBeenPlaced, setHasBeenPlaced] = useState(false)

    useEffect(() => {
        if (targetPosition && currentStep === pkg.loadOrder && !hasBeenPlaced) {
            setIsMoving(true)
            const startTime = Date.now()
            const duration = 3000 // Slower for better visibility
            const startPos = [...position]

            const animate = () => {
                const elapsed = Date.now() - startTime
                const progress = Math.min(elapsed / duration, 1)

                // Very smooth easing for realistic movement
                const easeInOut = (t: number) => {
                    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
                }

                const easedProgress = easeInOut(progress)

                const newPos = [
                    startPos[0] + (targetPosition[0] - startPos[0]) * easedProgress,
                    startPos[1] + (targetPosition[1] - startPos[1]) * easedProgress,
                    startPos[2] + (targetPosition[2] - startPos[2]) * easedProgress,
                ]

                setPosition(newPos)

                if (progress < 1) {
                    requestAnimationFrame(animate)
                } else {
                    setIsMoving(false)
                    setHasBeenPlaced(true)
                }
            }

            animate()
        }
    }, [targetPosition, currentStep, pkg.loadOrder, hasBeenPlaced])

    useFrame(() => {
        if (groupRef.current) {
            // Subtle highlight animation for active package
            if (isActive && !hasBeenPlaced) {
                const float = Math.sin(Date.now() * 0.006) * 0.15
                const glow = Math.sin(Date.now() * 0.004) * 0.1
                groupRef.current.position.set(position[0], position[1] + float, position[2])
                groupRef.current.scale.setScalar(1 + glow * 0.1)
            } else {
                groupRef.current.position.set(position[0], position[1], position[2])
                groupRef.current.scale.setScalar(1)
            }
        }
    })

    const getErgonomicColor = (zone: string) => {
        switch (zone) {
            case 'power': return '#27ae60'
            case 'acceptable': return '#f39c12'
            case 'danger': return '#e74c3c'
            default: return '#7f8c8d'
        }
    }

    return (
        <group ref={groupRef}>
            {/* Main package */}
            <mesh ref={meshRef} castShadow receiveShadow>
                <boxGeometry args={pkg.size} />
                <meshStandardMaterial
                    color={pkg.color}
                    transparent={!hasBeenPlaced && !isActive}
                    opacity={hasBeenPlaced || isActive ? 1 : 0.6}
                    roughness={0.4}
                    metalness={0.1}
                    emissive={isActive ? pkg.color : '#000000'}
                    emissiveIntensity={isActive ? 0.3 : 0}
                />
            </mesh>

            {/* Package border */}
            <lineSegments>
                <edgesGeometry args={[new THREE.BoxGeometry(...pkg.size)]} />
                <lineBasicMaterial color="#000000" linewidth={2} />
            </lineSegments>

            {/* Load order indicator */}
            <Html
                position={[0, pkg.size[1] / 2 + 0.6, 0]}
                center
                style={{ pointerEvents: 'none' }}
            >
                <div className={`rounded-full w-8 h-8 flex items-center justify-center text-white font-bold text-sm ${isActive ? 'bg-yellow-500 animate-pulse' :
                        hasBeenPlaced ? 'bg-green-500' : 'bg-gray-600'
                    }`}>
                    {pkg.loadOrder}
                </div>
            </Html>

            {/* Package info */}
            <Html
                position={[0, pkg.size[1] / 2 + 1.2, 0]}
                center
                style={{ pointerEvents: 'none' }}
            >
                <div className="bg-black/90 text-white px-3 py-2 rounded-lg text-center max-w-xs">
                    <div className="font-bold text-sm">{pkg.name}</div>
                    <div className="text-xs text-gray-300">{pkg.weight}lbs • {pkg.destination}</div>
                    {pkg.fragile && <div className="text-red-400 text-xs">FRAGILE</div>}
                    <div className={`text-xs mt-1 px-2 py-1 rounded ${pkg.ergonomics === 'power' ? 'bg-green-600' :
                            pkg.ergonomics === 'acceptable' ? 'bg-yellow-600' :
                                'bg-red-600'
                        }`}>
                        {pkg.ergonomics.toUpperCase()} ZONE
                    </div>
                </div>
            </Html>

            {/* Active package instructions */}
            {isActive && showInstructions && (
                <Html
                    position={[3, pkg.size[1] / 2, 0]}
                    style={{ pointerEvents: 'none' }}
                >
                    <div className="bg-blue-900/95 border border-blue-500 text-white p-4 rounded-lg max-w-md animate-pulse">
                        <div className="font-bold text-yellow-400 mb-2">Loading Instruction:</div>
                        <div className="text-sm">{pkg.instructions}</div>
                        <div className="text-xs text-gray-300 mt-2">
                            Ergonomic Zone: <span className={`font-bold ${pkg.ergonomics === 'power' ? 'text-green-400' :
                                    pkg.ergonomics === 'acceptable' ? 'text-yellow-400' :
                                        'text-red-400'
                                }`}>
                                {pkg.ergonomics.toUpperCase()}
                            </span>
                        </div>
                    </div>
                </Html>
            )}

            {/* Ergonomic zone indicator */}
            <mesh position={[0, -pkg.size[1] / 2 - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.8, 1.0, 8]} />
                <meshBasicMaterial color={getErgonomicColor(pkg.ergonomics)} transparent opacity={0.6} />
            </mesh>
        </group>
    )
}

// Main enhanced demo
export function SmartLoadDemo() {
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentPhase, setCurrentPhase] = useState(0)
    const [currentStep, setCurrentStep] = useState(0)
    const [progress, setProgress] = useState(0)
    const [packagePositions, setPackagePositions] = useState<any[]>([])
    const [activePackage, setActivePackage] = useState<string | null>(null)
    const [showInstructions, setShowInstructions] = useState(true)
    const [loadingStats, setLoadingStats] = useState({
        totalTime: 0,
        currentPackageTime: 0,
        efficiency: 0,
        safetyScore: 100
    })
    const [activeZone, setActiveZone] = useState<string | null>(null)
    const [unloadingDemo, setUnloadingDemo] = useState(false)

    // Calculate systematic loading positions
    const calculateLoadingPositions = () => {
        const positions: any[] = []

        // Rear section (Stop 3 - Heavy items)
        positions.push([-3.2, 0.15 + 1.8 / 2, -4.5]) // heavy1
        positions.push([-0.8, 0.15 + 1.6 / 2, -4.5]) // heavy2  
        positions.push([1.5, 0.15 + 1.4 / 2, -4.5])  // heavy3

        // Middle section (Stop 2 - Medium items) - Power zone
        positions.push([-3.2, 0.15 + 1.8 + 1.2 / 2, -1]) // medium1 on top of heavy1
        positions.push([-0.8, 0.15 + 1.6 + 1.0 / 2, -1]) // medium2 on top of heavy2
        positions.push([1.5, 0.15 + 1.4 + 1.1 / 2, -1])  // medium3 on top of heavy3
        positions.push([-3.2, 0.15 + 1.8 + 1.2 + 0.9 / 2, -1]) // medium4 on stack

        // Front section (Stop 1 - Light items) - Easy access
        positions.push([-2.5, 0.15 + 0.8 / 2, 3.5])  // light1
        positions.push([-0.8, 0.15 + 0.7 / 2, 3.5])  // light2
        positions.push([1.2, 0.15 + 1.0 / 2, 3.5])   // fragile1
        positions.push([2.8, 0.15 + 0.9 / 2, 3.5])   // fragile2

        return positions
    }

    const resetDemo = () => {
        setIsPlaying(false)
        setCurrentPhase(0)
        setCurrentStep(0)
        setProgress(0)
        setPackagePositions([])
        setActivePackage(null)
        setActiveZone(null)
        setUnloadingDemo(false)
        setLoadingStats({ totalTime: 0, currentPackageTime: 0, efficiency: 0, safetyScore: 100 })
    }

    const startLoadingDemo = async () => {
        setIsPlaying(true)
        setUnloadingDemo(false)
        setProgress(0)

        // Phase 1: Setup
        setCurrentPhase(0)
        await new Promise(resolve => setTimeout(resolve, LOADING_PHASES[0].duration))

        // Calculate positions
        const positions = calculateLoadingPositions()
        setPackagePositions(positions)

        // Phase 2-4: Load packages step by step
        for (let phase = 1; phase < LOADING_PHASES.length - 1; phase++) {
            setCurrentPhase(phase)

            // Set active zone based on phase
            if (phase === 1) setActiveZone('rear')
            else if (phase === 2) setActiveZone('middle')
            else if (phase === 3) setActiveZone('front')

            // Load packages for this phase
            const packagesInPhase = DEMO_PACKAGES.filter(pkg => {
                if (phase === 1) return pkg.priority === 1 // Heavy items
                if (phase === 2) return pkg.priority === 2 // Medium items
                if (phase === 3) return pkg.priority === 3 // Light items
                return false
            })

            for (const pkg of packagesInPhase) {
                setActivePackage(pkg.id)
                setCurrentStep(pkg.loadOrder)
                setProgress((pkg.loadOrder / DEMO_PACKAGES.length) * 100)

                // Simulate realistic loading time based on weight and complexity
                const loadTime = pkg.weight > 60 ? 4000 : pkg.weight > 30 ? 3000 : 2500
                setLoadingStats(prev => ({
                    ...prev,
                    currentPackageTime: loadTime / 1000,
                    totalTime: prev.totalTime + loadTime / 1000,
                    efficiency: Math.min(95, 60 + (pkg.loadOrder * 3)),
                    safetyScore: pkg.ergonomics === 'danger' ? 85 : pkg.ergonomics === 'power' ? 100 : 95
                }))

                await new Promise(resolve => setTimeout(resolve, loadTime))
            }
        }

        // Final phase: Verification
        setCurrentPhase(4)
        setActiveZone(null)
        setActivePackage(null)
        await new Promise(resolve => setTimeout(resolve, LOADING_PHASES[4].duration))

        setIsPlaying(false)
    }

    const startUnloadingDemo = async () => {
        if (packagePositions.length === 0) return

        setUnloadingDemo(true)
        setIsPlaying(true)

        // Reverse order for LIFO unloading
        const unloadOrder = [...DEMO_PACKAGES].sort((a, b) => b.loadOrder - a.loadOrder)

        for (let i = 0; i < unloadOrder.length; i++) {
            const pkg = unloadOrder[i]
            setActivePackage(pkg.id)

            // Highlight unloading zone
            if (pkg.priority === 3) setActiveZone('front')
            else if (pkg.priority === 2) setActiveZone('middle')
            else setActiveZone('rear')

            // Simulate unloading time (faster than loading)
            const unloadTime = pkg.weight > 60 ? 2500 : pkg.weight > 30 ? 1800 : 1200
            await new Promise(resolve => setTimeout(resolve, unloadTime))
        }

        setActivePackage(null)
        setActiveZone(null)
        setUnloadingDemo(false)
        setIsPlaying(false)
    }

    const sortedPackages = [...DEMO_PACKAGES].sort((a, b) => a.loadOrder - b.loadOrder)

    return (
        <div className="h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white flex">
            {/* Enhanced 3D Scene */}
            <div className="flex-1 relative overflow-hidden">
                <Canvas
                    shadows
                    camera={{ position: [20, 14, 20], fov: 45 }}
                    gl={{ antialias: true, shadowMap: { enabled: true, type: THREE.PCFSoftShadowMap } }}
                >
                    {/* Lighting */}
                    <ambientLight intensity={0.4} color="#e8f4fd" />
                    <directionalLight
                        position={[15, 20, 10]}
                        intensity={1.5}
                        castShadow
                        shadow-mapSize-width={4096}
                        shadow-mapSize-height={4096}
                        color="#fffae6"
                    />
                    <pointLight position={[-12, 8, 8]} intensity={0.6} color="#87ceeb" />
                    <spotLight position={[0, 15, 0]} intensity={0.8} angle={0.6} penumbra={0.3} castShadow />

                    {/* Ground */}
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]} receiveShadow>
                        <planeGeometry args={[100, 100]} />
                        <meshStandardMaterial color="#2c3e50" roughness={0.9} />
                    </mesh>

                    {/* Detailed truck with zone highlighting */}
                    <DetailedTruck activeLoadingZone={activeZone} />

                    {/* Step-by-step packages */}
                    {sortedPackages.map((pkg, index) => (
                        <DetailedPackage
                            key={pkg.id}
                            pkg={pkg}
                            currentStep={currentStep}
                            isActive={activePackage === pkg.id}
                            targetPosition={packagePositions[index]}
                            showInstructions={showInstructions}
                        />
                    ))}

                    <OrbitControls
                        enablePan={true}
                        enableZoom={true}
                        enableRotate={true}
                        maxPolarAngle={Math.PI / 2.1}
                        minDistance={15}
                        maxDistance={50}
                        target={[0, 3, 0]}
                    />
                </Canvas>

                {/* Current instruction overlay */}
                {isPlaying && currentPhase < LOADING_PHASES.length && (
                    <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-10">
                        <div className="bg-gradient-to-r from-blue-900/95 to-purple-900/95 backdrop-blur-sm text-white px-8 py-6 rounded-xl border border-blue-500/50 shadow-2xl max-w-2xl">
                            <div className="flex items-center space-x-4 mb-3">
                                <div className="text-4xl animate-pulse">{LOADING_PHASES[currentPhase]?.icon}</div>
                                <div>
                                    <div className="text-xl font-bold text-blue-300">
                                        {LOADING_PHASES[currentPhase]?.phase}
                                    </div>
                                    <div className="text-sm text-gray-300">
                                        {LOADING_PHASES[currentPhase]?.description}
                                    </div>
                                </div>
                            </div>
                            <div className="bg-yellow-900/30 border border-yellow-500/50 rounded-lg p-3">
                                <div className="text-sm font-medium text-yellow-300">Worker Guidance:</div>
                                <div className="text-sm text-yellow-100">
                                    {LOADING_PHASES[currentPhase]?.workerGuidance}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Loading statistics */}
                {isPlaying && (
                    <div className="absolute bottom-6 left-6 z-10">
                        <div className="bg-black/80 backdrop-blur-sm text-white p-4 rounded-lg border border-gray-600">
                            <div className="text-sm font-bold text-cyan-400 mb-2">Loading Statistics</div>
                            <div className="space-y-1 text-xs">
                                <div className="flex justify-between">
                                    <span>Total Time:</span>
                                    <span>{Math.floor(loadingStats.totalTime / 60)}:{(loadingStats.totalTime % 60).toFixed(0).padStart(2, '0')}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Efficiency:</span>
                                    <span className="text-green-400">{loadingStats.efficiency}%</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Safety Score:</span>
                                    <span className={loadingStats.safetyScore > 95 ? 'text-green-400' : 'text-yellow-400'}>
                                        {loadingStats.safetyScore}%
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Current Package:</span>
                                    <span>{loadingStats.currentPackageTime}s</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Enhanced control panel */}
            <div className="w-96 bg-gradient-to-b from-gray-900 to-gray-800 border-l border-gray-600 flex flex-col">
                <div className="p-6 border-b border-gray-700">
                    <div className="flex items-center space-x-3 mb-4">
                        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-xl">
                            🚛
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-blue-400">SmartLoad 360</h1>
                            <p className="text-sm text-gray-400">Step-by-Step Loading System</p>
                        </div>
                    </div>

                    {/* Enhanced controls */}
                    <div className="space-y-3">
                        <Button
                            onClick={startLoadingDemo}
                            disabled={isPlaying}
                            className="w-full bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700 h-12 text-lg font-semibold"
                        >
                            {isPlaying && !unloadingDemo ? 'Loading in Progress...' : 'Start Step-by-Step Loading'}
                        </Button>

                        <Button
                            onClick={startUnloadingDemo}
                            disabled={isPlaying || packagePositions.length === 0}
                            className="w-full bg-gradient-to-r from-green-600 to-orange-600 hover:from-green-700 hover:to-orange-700 h-12 text-lg font-semibold"
                        >
                            {unloadingDemo ? 'Unloading...' : 'Demo LIFO Unloading'}
                        </Button>

                        <div className="flex space-x-2">
                            <Button
                                onClick={resetDemo}
                                variant="outline"
                                className="flex-1 border-gray-600 hover:bg-gray-700"
                            >
                                Reset Demo
                            </Button>
                            <Button
                                onClick={() => setShowInstructions(!showInstructions)}
                                variant="outline"
                                className={`flex-1 border-gray-600 ${showInstructions ? 'bg-blue-600/20 border-blue-500' : 'hover:bg-gray-700'}`}
                            >
                                {showInstructions ? 'Hide' : 'Show'} Instructions
                            </Button>
                        </div>
                    </div>

                    {/* Progress indicator */}
                    {isPlaying && (
                        <div className="mt-4 space-y-2">
                            <div className="flex justify-between text-sm">
                                <span>{unloadingDemo ? 'Unloading' : 'Loading'} Progress</span>
                                <span>{Math.round(progress)}%</span>
                            </div>
                            <Progress value={progress} className="h-3" />
                            <div className="text-xs text-gray-400 text-center">
                                Step {currentStep} of {DEMO_PACKAGES.length}
                            </div>
                        </div>
                    )}
                </div>

                {/* Scrollable content */}
                <div className="flex-1 overflow-y-auto">
                    {/* Loading sequence with detailed steps */}
                    <div className="p-6 border-b border-gray-700">
                        <h3 className="text-lg font-semibold text-yellow-400 mb-4">Systematic Loading Sequence</h3>
                        <div className="space-y-2 max-h-80 overflow-y-auto">
                            {sortedPackages.map((pkg, index) => (
                                <div
                                    key={pkg.id}
                                    className={`p-3 rounded-lg border transition-all duration-300 ${activePackage === pkg.id
                                            ? 'bg-yellow-600/30 border-yellow-500 shadow-lg transform scale-105'
                                            : currentStep > pkg.loadOrder
                                                ? 'bg-green-600/20 border-green-600/50'
                                                : 'bg-gray-800/50 border-gray-700'
                                        }`}
                                >
                                    <div className="flex items-start space-x-3">
                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${activePackage === pkg.id ? 'bg-yellow-500 animate-pulse' :
                                                currentStep > pkg.loadOrder ? 'bg-green-500' : 'bg-gray-600'
                                            }`}>
                                            {pkg.loadOrder}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-sm font-medium">{pkg.name}</span>
                                                <Badge variant="outline" className="text-xs">
                                                    {pkg.destination}
                                                </Badge>
                                            </div>
                                            <div className="text-xs text-gray-400 mb-2">
                                                {pkg.weight}lbs • {pkg.fragile ? 'FRAGILE • ' : ''}{pkg.ergonomics} zone
                                            </div>
                                            <div className="text-xs text-gray-300 bg-gray-700/50 p-2 rounded">
                                                {pkg.instructions}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Loading principles */}
                    <div className="p-6">
                        <h3 className="text-lg font-semibold text-purple-400 mb-4">Loading Principles</h3>
                        <div className="space-y-3 text-sm">
                            <div className="flex items-start space-x-3">
                                <span className="text-red-400 mt-0.5">1️⃣</span>
                                <div>
                                    <div className="font-medium">LIFO Sequence</div>
                                    <div className="text-gray-400 text-xs">Last stop loads first for efficient unloading</div>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3">
                                <span className="text-orange-400 mt-0.5">2️⃣</span>
                                <div>
                                    <div className="font-medium">Weight Foundation</div>
                                    <div className="text-gray-400 text-xs">Heavy items at bottom for stability</div>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3">
                                <span className="text-green-400 mt-0.5">3️⃣</span>
                                <div>
                                    <div className="font-medium">Ergonomic Zones</div>
                                    <div className="text-gray-400 text-xs">Power zone (75-150cm) for worker safety</div>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3">
                                <span className="text-blue-400 mt-0.5">4️⃣</span>
                                <div>
                                    <div className="font-medium">Systematic Placement</div>
                                    <div className="text-gray-400 text-xs">Left to right, rear to front pattern</div>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3">
                                <span className="text-purple-400 mt-0.5">5️⃣</span>
                                <div>
                                    <div className="font-medium">Access Optimization</div>
                                    <div className="text-gray-400 text-xs">Easy reach for first delivery items</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}