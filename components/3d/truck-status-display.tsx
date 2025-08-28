"use client"
import { Html } from "@react-three/drei"
import { useOptimizationStore } from "@/store/optimization-store"
import { truckAnimationState } from "./realistic-truck"
import { useState } from "react"

export function TruckStatusDisplay() {
    const { isSimulationRunning } = useOptimizationStore()
    const [isMinimized, setIsMinimized] = useState(false)

    if (!isSimulationRunning && truckAnimationState.speed < 0.1) return null

    const speedMph = Math.abs(truckAnimationState.speed * 25) // Convert to MPH
    const isAccelerating = truckAnimationState.acceleration > 0.2
    const isBraking = truckAnimationState.acceleration < -0.3
    const isTurning = Math.abs(truckAnimationState.turning) > 0.3
    const wheelRPM = Math.abs(truckAnimationState.wheelRotation * 15)

    // Minimized view
    if (isMinimized) {
        return (
            <Html position={[0, 8, 0]} center>
                <div className="bg-black/80 text-white p-2 rounded-lg border border-primary/40 backdrop-blur-sm cursor-pointer hover:bg-black/90 transition-all"
                    onClick={() => setIsMinimized(false)}>
                    <div className="flex items-center space-x-3">
                        <div className="text-primary font-bold">🚛</div>
                        <div className="text-sm font-mono">
                            {speedMph.toFixed(0)} mph
                        </div>
                        <div className={`w-2 h-2 rounded-full ${isBraking ? 'bg-red-400 animate-pulse' :
                                isAccelerating ? 'bg-green-400' :
                                    speedMph > 5 ? 'bg-blue-400' :
                                        'bg-gray-400'
                            }`} />
                        <div className="text-xs text-gray-400">📊</div>
                    </div>
                </div>
            </Html>
        )
    }

    // Expanded view
    return (
        <Html position={[0, 8, 0]} center>
            <div className="bg-black/85 text-white p-3 rounded-lg border border-primary/50 min-w-60 backdrop-blur-sm">
                <div className="flex justify-between items-center mb-2">
                    <div className="text-center flex-1">
                        <h3 className="text-sm font-bold text-primary">🚛 SmartLoad 360</h3>
                        <p className="text-xs text-gray-400">Vehicle Status</p>
                    </div>
                    <button
                        onClick={() => setIsMinimized(true)}
                        className="text-gray-400 hover:text-white text-xs ml-2 px-1"
                    >
                        ➖
                    </button>
                </div>

                <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                        <span>Speed:</span>
                        <span className={`font-mono font-bold ${speedMph > 25 ? 'text-red-400' :
                                speedMph > 10 ? 'text-yellow-400' :
                                    'text-green-400'
                            }`}>
                            {speedMph.toFixed(1)} mph
                        </span>
                    </div>

                    <div className="flex justify-between items-center">
                        <span>Status:</span>
                        <span className={`font-semibold px-2 py-1 rounded text-xs ${isBraking ? 'bg-red-600 text-white animate-pulse' :
                                isAccelerating ? 'bg-green-600 text-white' :
                                    speedMph > 5 ? 'bg-blue-600 text-white' :
                                        'bg-gray-600 text-gray-300'
                            }`}>
                            {isBraking ? '🛑 BRAKING' :
                                isAccelerating ? '🚀 ACCEL' :
                                    speedMph > 5 ? '🏃 CRUISE' :
                                        '🅿️ IDLE'}
                        </span>
                    </div>

                    {isTurning && (
                        <div className="flex justify-between items-center">
                            <span>Turn:</span>
                            <span className="text-yellow-400 font-semibold text-xs">
                                {truckAnimationState.turning > 0 ? '➡️ RIGHT' : '⬅️ LEFT'}
                            </span>
                        </div>
                    )}

                    <div className="border-t border-gray-600 pt-2 space-y-1">
                        <div className="flex justify-between text-xs text-gray-400">
                            <span>🎡 RPM:</span>
                            <span className={wheelRPM > 100 ? 'text-red-400' : wheelRPM > 50 ? 'text-yellow-400' : 'text-gray-400'}>
                                {wheelRPM.toFixed(0)}
                            </span>
                        </div>
                        <div className="flex justify-between text-xs text-gray-400">
                            <span>🎯 Steer:</span>
                            <span className={Math.abs(truckAnimationState.steeringRotation) > 0.5 ? 'text-yellow-400' : 'text-gray-400'}>
                                {(truckAnimationState.steeringRotation * 57.3).toFixed(0)}°
                            </span>
                        </div>
                        <div className="flex justify-between text-xs text-gray-400">
                            <span>⚡ G:</span>
                            <span className={Math.abs(truckAnimationState.acceleration) > 0.3 ? 'text-red-400' : 'text-gray-400'}>
                                {truckAnimationState.acceleration.toFixed(1)}g
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </Html>
    )
}