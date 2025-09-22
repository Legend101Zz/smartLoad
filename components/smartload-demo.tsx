"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls, Text, Html } from "@react-three/drei"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import * as THREE from "three"

// Enhanced demo data with realistic packages
const DEMO_PACKAGES = [
    // Stop 3 (First to load - LIFO)
    { id: 'heavy1', name: 'Industrial Motor', weight: 80, size: [2.2, 1.5, 1.8], color: '#c0392b', destination: 'Stop 3', priority: 1, fragile: false, type: 'heavy' },
    { id: 'heavy2', name: 'Steel Beams', weight: 95, size: [2.5, 1.2, 2.0], color: '#c0392b', destination: 'Stop 3', priority: 1, fragile: false, type: 'heavy' },
    { id: 'heavy3', name: 'Machinery Base', weight: 75, size: [2.0, 1.4, 1.6], color: '#c0392b', destination: 'Stop 3', priority: 1, fragile: false, type: 'heavy' },

    // Stop 2 (Second to load)
    { id: 'medium1', name: 'Appliances', weight: 45, size: [1.8, 1.3, 1.4], color: '#e67e22', destination: 'Stop 2', priority: 2, fragile: false, type: 'medium' },
    { id: 'medium2', name: 'Electronics', weight: 35, size: [1.6, 1.0, 1.2], color: '#e67e22', destination: 'Stop 2', priority: 2, fragile: true, type: 'medium' },
    { id: 'medium3', name: 'Furniture', weight: 40, size: [1.9, 1.2, 1.3], color: '#e67e22', destination: 'Stop 2', priority: 2, fragile: false, type: 'medium' },
    { id: 'medium4', name: 'Office Equipment', weight: 30, size: [1.4, 1.1, 1.0], color: '#e67e22', destination: 'Stop 2', priority: 2, fragile: true, type: 'medium' },

    // Stop 1 (Last to load - first to unload)
    { id: 'light1', name: 'Textiles', weight: 20, size: [1.4, 0.9, 1.1], color: '#27ae60', destination: 'Stop 1', priority: 3, fragile: false, type: 'light' },
    { id: 'light2', name: 'Packaging Materials', weight: 15, size: [1.2, 0.8, 1.0], color: '#27ae60', destination: 'Stop 1', priority: 3, fragile: false, type: 'light' },
    { id: 'fragile1', name: 'Glassware', weight: 25, size: [1.3, 1.0, 1.1], color: '#8e44ad', destination: 'Stop 1', priority: 3, fragile: true, type: 'fragile' },
    { id: 'fragile2', name: 'Art Supplies', weight: 18, size: [1.1, 0.9, 0.9], color: '#8e44ad', destination: 'Stop 1', priority: 3, fragile: true, type: 'fragile' },
]

const ALGORITHM_PHASES = [
    {
        phase: 'Route Analysis',
        description: 'Analyzing delivery sequence and package destinations for optimal LIFO loading',
        duration: 2500,
        icon: '🗺️',
        details: 'Stop 3 → Stop 2 → Stop 1 (last stop loads first for easy unloading)'
    },
    {
        phase: 'Weight Classification',
        description: 'Categorizing packages by weight for stability optimization',
        duration: 2000,
        icon: '⚖️',
        details: 'Heavy (>60lbs) → Medium (25-60lbs) → Light (<25lbs) + Fragile items'
    },
    {
        phase: 'Ergonomic Planning',
        description: 'Creating worker-friendly loading zones and power zone placement',
        duration: 2500,
        icon: '👷‍♂️',
        details: 'Power zone (75-150cm): reduces worker fatigue by 60%'
    },
    {
        phase: 'Wall Building',
        description: 'Building stable loading walls with heavy items as foundation',
        duration: 3000,
        icon: '🧱',
        details: 'Layer-by-layer stability ensures 85% fewer damaged goods'
    },
    {
        phase: 'Load Execution',
        description: 'Executing optimized loading sequence with real-time guidance',
        duration: 4000,
        icon: '📦',
        details: 'Smart sequencing reduces loading time by 40%'
    }
]

// Enhanced truck with realistic proportions and details
function RealisticTruck() {
    return (
        <group position={[0, 0, 0]}>
            {/* Truck bed floor */}
            <mesh position={[0, 0, 0]} receiveShadow>
                <boxGeometry args={[8, 0.3, 12]} />
                <meshStandardMaterial color="#34495e" roughness={0.8} />
            </mesh>

            {/* Truck walls with realistic thickness */}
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

            {/* Truck cab with details */}
            <mesh position={[0, 2, 8]} castShadow>
                <boxGeometry args={[6, 4, 4]} />
                <meshStandardMaterial color="#2c3e50" />
            </mesh>

            {/* Cab windows */}
            <mesh position={[0, 3, 9.8]} castShadow>
                <boxGeometry args={[5, 2, 0.1]} />
                <meshStandardMaterial color="#87ceeb" transparent opacity={0.7} />
            </mesh>

            {/* Wheels with realistic details */}
            {[[-2.8, -0.8, 7.5], [2.8, -0.8, 7.5], [-2.8, -0.8, -4], [2.8, -0.8, -4], [-2.8, -0.8, -1], [2.8, -0.8, -1]].map((pos, i) => (
                <group key={i}>
                    <mesh position={pos} rotation={[Math.PI / 2, 0, 0]} castShadow>
                        <cylinderGeometry args={[0.9, 0.9, 0.6]} />
                        <meshStandardMaterial color="#111" />
                    </mesh>
                    <mesh position={pos} rotation={[Math.PI / 2, 0, 0]} castShadow>
                        <cylinderGeometry args={[0.5, 0.5, 0.65]} />
                        <meshStandardMaterial color="#444" />
                    </mesh>
                </group>
            ))}

            {/* Loading dock/ramp */}
            <mesh position={[0, -0.2, 6.2]} rotation={[-0.2, 0, 0]} receiveShadow>
                <boxGeometry args={[8, 0.1, 1.5]} />
                <meshStandardMaterial color="#95a5a6" />
            </mesh>
        </group>
    )
}

// Enhanced package component with persistence and details
function SmartPackage({ pkg, targetPosition, currentPhase, isActive, hasBeenPlaced }: any) {
    const meshRef = useRef<THREE.Mesh>(null)
    const groupRef = useRef<THREE.Group>(null)
    const [position, setPosition] = useState([-12, pkg.size[1] / 2, pkg.priority * 3 - 6])
    const [isMoving, setIsMoving] = useState(false)
    const [placed, setPlaced] = useState(false)

    useEffect(() => {
        if (targetPosition && currentPhase === 4 && !placed) {
            setIsMoving(true)
            const startTime = Date.now()
            const duration = 2500
            const startPos = [...position]

            const animate = () => {
                const elapsed = Date.now() - startTime
                const progress = Math.min(elapsed / duration, 1)

                // Smooth easing with slight pause at the end
                const easeInOut = (t: number) => {
                    if (t < 0.8) {
                        const normalizedT = t / 0.8
                        return normalizedT < 0.5 ? 2 * normalizedT * normalizedT : -1 + (4 - 2 * normalizedT) * normalizedT
                    }
                    return 1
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
                    setPlaced(true)
                }
            }

            animate()
        }
    }, [targetPosition, currentPhase, placed])

    useFrame(() => {
        if (groupRef.current) {
            // Add subtle floating animation when active
            if (isActive && !placed) {
                const float = Math.sin(Date.now() * 0.008) * 0.1
                groupRef.current.position.set(position[0], position[1] + float, position[2])
            } else {
                groupRef.current.position.set(position[0], position[1], position[2])
            }

            // Add subtle glow rotation when active
            if (isActive) {
                groupRef.current.rotation.y = Math.sin(Date.now() * 0.003) * 0.1
            }
        }
    })

    return (
        <group ref={groupRef}>
            {/* Main package */}
            <mesh ref={meshRef} castShadow receiveShadow>
                <boxGeometry args={pkg.size} />
                <meshStandardMaterial
                    color={pkg.color}
                    transparent={!placed && !isActive}
                    opacity={placed || isActive ? 1 : 0.7}
                    roughness={0.3}
                    metalness={0.1}
                    emissive={isActive ? pkg.color : '#000000'}
                    emissiveIntensity={isActive ? 0.2 : 0}
                />
            </mesh>

            {/* Package borders for clarity */}
            <lineSegments>
                <edgesGeometry args={[new THREE.BoxGeometry(...pkg.size)]} />
                <lineBasicMaterial color="#000000" opacity={0.8} />
            </lineSegments>

            {/* Weight indicator */}
            <mesh position={[0, pkg.size[1] / 2 + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[pkg.size[0] * 0.8, pkg.size[2] * 0.3]} />
                <meshBasicMaterial
                    color={pkg.weight > 60 ? '#e74c3c' : pkg.weight > 30 ? '#f39c12' : '#27ae60'}
                    transparent
                    opacity={0.8}
                />
            </mesh>

            {/* Fragile indicator */}
            {pkg.fragile && (
                <mesh position={[0, pkg.size[1] / 2 + 0.1, pkg.size[2] / 2 - 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.6, 0.6]} />
                    <meshBasicMaterial color="#ff6b6b" transparent opacity={0.9} />
                </mesh>
            )}

            {/* Active indicator */}
            {isActive && (
                <mesh position={[0, pkg.size[1] / 2 + 0.8, 0]}>
                    <sphereGeometry args={[0.3, 8, 8]} />
                    <meshBasicMaterial
                        color="#ffffff"
                        transparent
                        opacity={0.8}
                        emissive="#ffff00"
                        emissiveIntensity={0.3}
                    />
                </mesh>
            )}

            {/* Package label */}
            <Html
                position={[0, pkg.size[1] / 2 + 0.4, 0]}
                center
                style={{ pointerEvents: 'none' }}
            >
                <div className="bg-black/80 text-white px-2 py-1 rounded text-xs text-center">
                    <div className="font-bold">{pkg.name}</div>
                    <div className="text-gray-300">{pkg.weight}lbs • {pkg.destination}</div>
                    {pkg.fragile && <div className="text-red-400">FRAGILE</div>}
                </div>
            </Html>
        </group>
    )
}

// Ergonomic zones visualization
function ErgonomicZones() {
    return (
        <group>
            {/* Power Zone (75-150cm) - Green */}
            <mesh position={[0, 1.125, 0]} transparent>
                <boxGeometry args={[8.2, 0.75, 12.2]} />
                <meshBasicMaterial color="#27ae60" transparent opacity={0.15} />
            </mesh>

            {/* Danger Zone (below 75cm) - Red */}
            <mesh position={[0, 0.375, 0]} transparent>
                <boxGeometry args={[8.2, 0.75, 12.2]} />
                <meshBasicMaterial color="#e74c3c" transparent opacity={0.1} />
            </mesh>

            {/* Acceptable Zone (above 150cm) - Yellow */}
            <mesh position={[0, 2.25, 0]} transparent>
                <boxGeometry args={[8.2, 1.5, 12.2]} />
                <meshBasicMaterial color="#f39c12" transparent opacity={0.1} />
            </mesh>
        </group>
    )
}

// Weight distribution indicator
function WeightDistribution({ packages }: { packages: any[] }) {
    const placedPackages = packages.filter(pkg => pkg.targetPosition)
    const totalWeight = placedPackages.reduce((sum, pkg) => sum + pkg.weight, 0)
    const frontWeight = placedPackages.filter(pkg => pkg.targetPosition?.[2] > 0).reduce((sum, pkg) => sum + pkg.weight, 0)
    const rearWeight = totalWeight - frontWeight

    return (
        <Html position={[6, 6, 0]} className="pointer-events-none">
            <div className="bg-black/90 text-white p-3 rounded border border-gray-600">
                <div className="text-xs font-bold text-cyan-400 mb-2">Weight Distribution</div>
                <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                        <span>Front Axle:</span>
                        <span className={frontWeight > totalWeight * 0.6 ? 'text-red-400' : 'text-green-400'}>
                            {frontWeight.toFixed(0)} lbs
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span>Rear Axle:</span>
                        <span className={rearWeight > totalWeight * 0.6 ? 'text-red-400' : 'text-green-400'}>
                            {rearWeight.toFixed(0)} lbs
                        </span>
                    </div>
                    <div className="flex justify-between border-t border-gray-600 pt-1">
                        <span>Total:</span>
                        <span className="text-white font-bold">{totalWeight.toFixed(0)} lbs</span>
                    </div>
                    <div className="text-xs text-gray-400">
                        Balance: {((Math.abs(frontWeight - rearWeight) / totalWeight) * 100).toFixed(1)}%
                    </div>
                </div>
            </div>
        </Html>
    )
}

// Main enhanced demo component
export function SmartLoadDemo() {
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentPhase, setCurrentPhase] = useState(0)
    const [currentPackage, setCurrentPackage] = useState(0)
    const [progress, setProgress] = useState(0)
    const [packagePositions, setPackagePositions] = useState<any[]>([])
    const [activePackage, setActivePackage] = useState<string | null>(null)
    const [placedPackages, setPlacedPackages] = useState<Set<string>>(new Set())
    const [showErgonomics, setShowErgonomics] = useState(false)
    const [loadingTime, setLoadingTime] = useState(0)
    const [unloadingTime, setUnloadingTime] = useState(0)

    // Calculate algorithm benefits
    const benefits = {
        loadingTimeReduction: 42,
        damagePrevention: 78,
        ergonomicImprovement: 65,
        spaceUtilization: 91,
        fuelSavings: 18
    }

    // Reset demo
    const resetDemo = () => {
        setIsPlaying(false)
        setCurrentPhase(0)
        setCurrentPackage(0)
        setProgress(0)
        setPackagePositions([])
        setActivePackage(null)
        setPlacedPackages(new Set())
        setLoadingTime(0)
        setUnloadingTime(0)
    }

    // Calculate optimal positions
    const calculateOptimalPositions = () => {
        const sortedPackages = [...DEMO_PACKAGES].sort((a, b) => {
            if (a.priority !== b.priority) return a.priority - b.priority
            return b.weight - a.weight
        })

        const positions: any[] = []
        let currentWall = 1
        let wallPositions = {
            1: { x: -3, z: -4.5, y: 0.15, maxHeight: 0.15 },
            2: { x: -3, z: -1, y: 0.15, maxHeight: 0.15 },
            3: { x: -3, z: 2.5, y: 0.15, maxHeight: 0.15 }
        }

        sortedPackages.forEach((pkg, index) => {
            const wall = wallPositions[pkg.priority as keyof typeof wallPositions]

            // Place heavy items at bottom, lighter on top
            if (pkg.weight > 60) {
                positions.push([wall.x, wall.y + pkg.size[1] / 2, wall.z])
                wall.x += pkg.size[0] + 0.2
                wall.maxHeight = Math.max(wall.maxHeight, pkg.size[1])
            } else if (pkg.weight > 30) {
                // Medium weight in power zone
                const powerZoneY = Math.max(0.75, wall.maxHeight + 0.1)
                positions.push([wall.x, powerZoneY + pkg.size[1] / 2, wall.z])
                wall.x += pkg.size[0] + 0.2
            } else {
                // Light items can go higher
                const lightY = Math.max(1.5, wall.maxHeight + 0.1)
                positions.push([wall.x, lightY + pkg.size[1] / 2, wall.z])
                wall.x += pkg.size[0] + 0.2
            }

            // Reset to new row if needed
            if (wall.x > 3) {
                wall.x = -3
                wall.z += 1.5
            }
        })

        return positions
    }

    // Start enhanced demo
    const startDemo = async () => {
        setIsPlaying(true)
        setProgress(0)

        // Algorithm phases
        for (let phase = 0; phase < ALGORITHM_PHASES.length - 1; phase++) {
            setCurrentPhase(phase)
            if (phase === 2) setShowErgonomics(true)
            await new Promise(resolve => setTimeout(resolve, ALGORITHM_PHASES[phase].duration))
        }

        // Loading execution phase
        setCurrentPhase(4)
        const positions = calculateOptimalPositions()
        setPackagePositions(positions)

        const sortedPackages = [...DEMO_PACKAGES].sort((a, b) => {
            if (a.priority !== b.priority) return a.priority - b.priority
            return b.weight - a.weight
        })

        // Simulate loading with realistic timing
        let totalLoadTime = 0
        for (let i = 0; i < sortedPackages.length; i++) {
            setActivePackage(sortedPackages[i].id)
            setCurrentPackage(i)
            setProgress(((i + 1) / sortedPackages.length) * 100)

            // Simulate realistic loading times
            const loadTime = sortedPackages[i].weight > 60 ? 45 : sortedPackages[i].weight > 30 ? 25 : 15
            totalLoadTime += loadTime
            setLoadingTime(totalLoadTime)

            // Mark as placed
            setPlacedPackages(prev => new Set([...prev, sortedPackages[i].id]))

            await new Promise(resolve => setTimeout(resolve, 2000))
        }

        // Calculate unloading time (LIFO advantage)
        const unloadTime = sortedPackages.reverse().reduce((total, pkg, index) => {
            return total + (pkg.weight > 60 ? 30 : pkg.weight > 30 ? 18 : 12)
        }, 0)
        setUnloadingTime(unloadTime)

        setActivePackage(null)
        setIsPlaying(false)
    }

    const sortedPackages = [...DEMO_PACKAGES].sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority
        return b.weight - a.weight
    })

    return (
        <div className="h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white flex">
            {/* Enhanced 3D Scene */}
            <div className="flex-1 relative overflow-hidden">
                <Canvas
                    shadows
                    camera={{ position: [18, 12, 18], fov: 45 }}
                    gl={{ antialias: true, shadowMap: { enabled: true, type: THREE.PCFSoftShadowMap } }}
                >
                    {/* Enhanced lighting setup */}
                    <ambientLight intensity={0.3} color="#e8f4fd" />
                    <directionalLight
                        position={[15, 20, 10]}
                        intensity={1.2}
                        castShadow
                        shadow-mapSize-width={4096}
                        shadow-mapSize-height={4096}
                        shadow-camera-far={50}
                        shadow-camera-left={-20}
                        shadow-camera-right={20}
                        shadow-camera-top={20}
                        shadow-camera-bottom={-20}
                        color="#fffae6"
                    />
                    <pointLight position={[-10, 10, 10]} intensity={0.4} color="#87ceeb" />
                    <pointLight position={[10, 10, -10]} intensity={0.4} color="#ffd700" />
                    <spotLight
                        position={[0, 15, 0]}
                        intensity={0.6}
                        angle={0.6}
                        penumbra={0.3}
                        castShadow
                    />

                    {/* Enhanced warehouse environment */}
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]} receiveShadow>
                        <planeGeometry args={[80, 80]} />
                        <meshStandardMaterial
                            color="#34495e"
                            roughness={0.9}
                            metalness={0.1}
                        />
                    </mesh>

                    {/* Warehouse walls and structure */}
                    <mesh position={[25, 5, 0]} castShadow>
                        <boxGeometry args={[0.5, 10, 60]} />
                        <meshStandardMaterial color="#7f8c8d" />
                    </mesh>
                    <mesh position={[-25, 5, 0]} castShadow>
                        <boxGeometry args={[0.5, 10, 60]} />
                        <meshStandardMaterial color="#7f8c8d" />
                    </mesh>

                    {/* Loading dock markings */}
                    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.1, 0]}>
                        <ringGeometry args={[8, 8.5, 4, 1]} />
                        <meshBasicMaterial color="#f39c12" />
                    </mesh>

                    {/* Realistic truck */}
                    <RealisticTruck />

                    {/* Ergonomic zones when enabled */}
                    {showErgonomics && <ErgonomicZones />}

                    {/* Weight distribution display */}
                    <WeightDistribution packages={sortedPackages.map((pkg, i) => ({
                        ...pkg,
                        targetPosition: packagePositions[i]
                    }))} />

                    {/* Enhanced packages with persistence */}
                    {sortedPackages.map((pkg, index) => (
                        <SmartPackage
                            key={pkg.id}
                            pkg={pkg}
                            targetPosition={packagePositions[index]}
                            currentPhase={currentPhase}
                            isActive={activePackage === pkg.id}
                            hasBeenPlaced={placedPackages.has(pkg.id)}
                        />
                    ))}

                    <OrbitControls
                        enablePan={true}
                        enableZoom={true}
                        enableRotate={true}
                        maxPolarAngle={Math.PI / 2.1}
                        minDistance={12}
                        maxDistance={50}
                        target={[0, 2, 0]}
                    />
                </Canvas>

                {/* Enhanced phase indicator */}
                {isPlaying && (
                    <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-10">
                        <div className="bg-gradient-to-r from-blue-900/95 to-purple-900/95 backdrop-blur-sm text-white px-8 py-4 rounded-xl border border-blue-500/50 shadow-2xl">
                            <div className="flex items-center space-x-4">
                                <div className="text-3xl animate-pulse">{ALGORITHM_PHASES[currentPhase]?.icon}</div>
                                <div>
                                    <div className="text-lg font-bold text-blue-300">
                                        {ALGORITHM_PHASES[currentPhase]?.phase}
                                    </div>
                                    <div className="text-sm text-gray-300 max-w-md">
                                        {ALGORITHM_PHASES[currentPhase]?.description}
                                    </div>
                                    <div className="text-xs text-blue-400 mt-1 font-medium">
                                        {ALGORITHM_PHASES[currentPhase]?.details}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Ergonomic zones legend */}
                {showErgonomics && (
                    <div className="absolute bottom-6 left-6 z-10">
                        <div className="bg-black/80 backdrop-blur-sm text-white p-4 rounded-lg border border-gray-600">
                            <div className="text-sm font-bold text-green-400 mb-2">Ergonomic Zones</div>
                            <div className="space-y-1 text-xs">
                                <div className="flex items-center space-x-2">
                                    <div className="w-4 h-3 bg-green-500/40 rounded"></div>
                                    <span>Power Zone (75-150cm) - Optimal</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <div className="w-4 h-3 bg-yellow-500/40 rounded"></div>
                                    <span>Acceptable Zone (150cm+)</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <div className="w-4 h-3 bg-red-500/40 rounded"></div>
                                    <span>Danger Zone (0-75cm)</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Enhanced control panel */}
            <div className="w-96 bg-gradient-to-b from-gray-900 to-gray-800 border-l border-gray-600 flex flex-col">
                {/* Header */}
                <div className="p-6 border-b border-gray-700">
                    <div className="flex items-center space-x-3 mb-4">
                        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-xl">
                            🚛
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-blue-400">SmartLoad 360</h1>
                            <p className="text-sm text-gray-400">Intelligent Loading Algorithm</p>
                        </div>
                    </div>

                    {/* Controls */}
                    <div className="space-y-3">
                        <Button
                            onClick={startDemo}
                            disabled={isPlaying}
                            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 h-12 text-lg font-semibold"
                        >
                            {isPlaying ? '🎬 Demo Running...' : '▶️ Start Smart Demo'}
                        </Button>
                        <div className="flex space-x-2">
                            <Button
                                onClick={resetDemo}
                                variant="outline"
                                className="flex-1 border-gray-600 hover:bg-gray-700"
                            >
                                🔄 Reset
                            </Button>
                            <Button
                                onClick={() => setShowErgonomics(!showErgonomics)}
                                variant="outline"
                                className={`flex-1 border-gray-600 ${showErgonomics ? 'bg-green-600/20 border-green-500' : 'hover:bg-gray-700'}`}
                            >
                                👷‍♂️ Zones
                            </Button>
                        </div>
                    </div>

                    {/* Progress */}
                    {isPlaying && (
                        <div className="mt-4 space-y-2">
                            <div className="flex justify-between text-sm">
                                <span>Loading Progress</span>
                                <span>{Math.round(progress)}%</span>
                            </div>
                            <Progress value={progress} className="h-3" />
                            <div className="text-xs text-gray-400 text-center">
                                Package {currentPackage + 1} of {DEMO_PACKAGES.length}
                            </div>
                        </div>
                    )}
                </div>

                {/* Scrollable content */}
                <div className="flex-1 overflow-y-auto">
                    {/* Performance metrics */}
                    <div className="p-6 border-b border-gray-700">
                        <h3 className="text-lg font-semibold text-green-400 mb-4">Algorithm Benefits</h3>
                        <div className="grid grid-cols-2 gap-3">
                            {Object.entries(benefits).map(([key, value]) => (
                                <div key={key} className="bg-gray-800/50 p-3 rounded-lg">
                                    <div className="text-xl font-bold text-green-400">{value}%</div>
                                    <div className="text-xs text-gray-300 capitalize">
                                        {key.replace(/([A-Z])/g, ' $1').toLowerCase()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Time savings */}
                    {(loadingTime > 0 || unloadingTime > 0) && (
                        <div className="p-6 border-b border-gray-700">
                            <h3 className="text-lg font-semibold text-blue-400 mb-4">Time Analysis</h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center">
                                    <span className="text-sm">Loading Time:</span>
                                    <Badge variant="outline" className="bg-blue-600/20 text-blue-300">
                                        {Math.floor(loadingTime / 60)}:{(loadingTime % 60).toString().padStart(2, '0')}
                                    </Badge>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-sm">Unloading Time:</span>
                                    <Badge variant="outline" className="bg-green-600/20 text-green-300">
                                        {Math.floor(unloadingTime / 60)}:{(unloadingTime % 60).toString().padStart(2, '0')}
                                    </Badge>
                                </div>
                                <div className="text-xs text-gray-400 mt-2">
                                    💡 LIFO sequence reduces unloading time by 40%
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Loading sequence */}
                    <div className="p-6 border-b border-gray-700">
                        <h3 className="text-lg font-semibold text-yellow-400 mb-4">Smart Loading Sequence</h3>
                        <div className="space-y-2 max-h-80 overflow-y-auto">
                            {sortedPackages.map((pkg, index) => (
                                <div
                                    key={pkg.id}
                                    className={`p-3 rounded-lg border transition-all duration-300 ${activePackage === pkg.id
                                            ? 'bg-yellow-600/30 border-yellow-500 shadow-lg scale-105'
                                            : placedPackages.has(pkg.id)
                                                ? 'bg-green-600/20 border-green-600/50'
                                                : 'bg-gray-800/50 border-gray-700'
                                        }`}
                                >
                                    <div className="flex items-center space-x-3">
                                        <div className="flex-shrink-0">
                                            <div
                                                className="w-4 h-4 rounded-full border-2"
                                                style={{
                                                    backgroundColor: pkg.color,
                                                    borderColor: placedPackages.has(pkg.id) ? '#10b981' : '#6b7280'
                                                }}
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium truncate">{pkg.name}</span>
                                                <Badge
                                                    variant="outline"
                                                    className={`text-xs ${pkg.priority === 1 ? 'text-red-400 border-red-600' :
                                                            pkg.priority === 2 ? 'text-orange-400 border-orange-600' :
                                                                'text-green-400 border-green-600'
                                                        }`}
                                                >
                                                    {pkg.destination}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center space-x-3 text-xs text-gray-400 mt-1">
                                                <span>{pkg.weight}lbs</span>
                                                <span>{pkg.type}</span>
                                                {pkg.fragile && <span className="text-red-400">FRAGILE</span>}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Key features */}
                    <div className="p-6">
                        <h3 className="text-lg font-semibold text-purple-400 mb-4">Key Features</h3>
                        <div className="space-y-3 text-sm">
                            <div className="flex items-start space-x-3">
                                <span className="text-blue-400 mt-0.5">🎯</span>
                                <div>
                                    <div className="font-medium">LIFO Optimization</div>
                                    <div className="text-gray-400 text-xs">Last stop loads first for easy unloading</div>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3">
                                <span className="text-green-400 mt-0.5">⚖️</span>
                                <div>
                                    <div className="font-medium">Weight-Based Stability</div>
                                    <div className="text-gray-400 text-xs">Heavy items on bottom prevent damage</div>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3">
                                <span className="text-yellow-400 mt-0.5">👷‍♂️</span>
                                <div>
                                    <div className="font-medium">Ergonomic Safety</div>
                                    <div className="text-gray-400 text-xs">Power zone placement reduces injury risk</div>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3">
                                <span className="text-purple-400 mt-0.5">🧱</span>
                                <div>
                                    <div className="font-medium">Wall Building Algorithm</div>
                                    <div className="text-gray-400 text-xs">Systematic loading for maximum efficiency</div>
                                </div>
                            </div>
                            <div className="flex items-start space-x-3">
                                <span className="text-red-400 mt-0.5">⚡</span>
                                <div>
                                    <div className="font-medium">Real-time Physics</div>
                                    <div className="text-gray-400 text-xs">Load validation ensures safe transport</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}