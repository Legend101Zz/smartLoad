"use client"

import { Html } from "@react-three/drei"
import { useOptimizationStore } from "@/store/optimization-store"
import { AlertTriangle, Package, ShieldAlert, TrendingDown } from "lucide-react"
import { useMemo } from "react"

export function EnhancedTruckStatusDisplay({ position }: { position: [number, number, number] }) {
    const { boxes, collisions, boxDamages, getDamageReport, stabilityScore, safetyScore } = useOptimizationStore()

    const damageReport = getDamageReport()
    const totalDamagedBoxes = boxes.filter(box => box.isDamaged || boxDamages.some(d => d.boxId === box.id && d.isDamaged)).length
    const totalDamageCost = boxes.reduce((sum, box) => sum + (box.damageCost || 0), 0)

    // Collision risk assessment
    const collisionRisk = useMemo(() => {
        if (collisions.length === 0) return 'LOW'
        if (collisions.length < 3) return 'MEDIUM'
        if (collisions.length < 6) return 'HIGH'
        return 'CRITICAL'
    }, [collisions])

    const getRiskColor = (risk: string) => {
        switch (risk) {
            case 'LOW': return 'text-green-400'
            case 'MEDIUM': return 'text-yellow-400'
            case 'HIGH': return 'text-orange-400'
            case 'CRITICAL': return 'text-red-400'
            default: return 'text-gray-400'
        }
    }

    const shouldShowDamageAlert = totalDamagedBoxes > 0 || collisions.length > 0 || safetyScore < 70

    return (
        <Html position={position} distanceFactor={15}>
            <div className="bg-gray-900/95 text-white p-4 rounded-lg border border-gray-600 min-w-[320px] shadow-xl backdrop-blur-sm">
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-cyan-400">Truck Loading Status</h3>
                    <Package className="h-4 w-4 text-cyan-400" />
                </div>

                {/* Critical Damage Alert */}
                {shouldShowDamageAlert && (
                    <div className="mb-3 p-3 bg-red-900/50 border border-red-600 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className="h-4 w-4 text-red-400" />
                            <span className="text-red-400 font-bold text-sm">DAMAGE DETECTED</span>
                        </div>

                        <div className="text-xs space-y-1 text-red-200">
                            {totalDamagedBoxes > 0 && (
                                <div>• {totalDamagedBoxes} damaged boxes detected</div>
                            )}
                            {collisions.length > 0 && (
                                <div>• {collisions.length} collision events recorded</div>
                            )}
                            {safetyScore < 70 && (
                                <div>• Low safety score: {safetyScore.toFixed(1)}%</div>
                            )}
                            {totalDamageCost > 0 && (
                                <div>• Estimated damage cost: ${totalDamageCost.toFixed(2)}</div>
                            )}
                        </div>

                        <div className="mt-2 text-xs text-red-300">
                            ⚠️ Current arrangement may cause additional damage during transport
                        </div>
                    </div>
                )}

                {/* Basic Stats */}
                <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                    <div>
                        <span className="text-gray-400">Total Boxes:</span>
                        <span className="ml-2 font-medium">{boxes.length}</span>
                    </div>
                    <div>
                        <span className="text-gray-400">Total Weight:</span>
                        <span className="ml-2 font-medium">{boxes.reduce((sum, box) => sum + box.weight, 0).toFixed(0)} lbs</span>
                    </div>
                </div>

                {/* Damage Assessment */}
                <div className="border-t border-gray-600 pt-3 space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="text-gray-400 text-xs">Collision Risk:</span>
                        <span className={`text-xs font-bold ${getRiskColor(collisionRisk)}`}>
                            {collisionRisk}
                        </span>
                    </div>

                    <div className="flex items-center justify-between">
                        <span className="text-gray-400 text-xs">Damaged Items:</span>
                        <span className={`text-xs font-bold ${totalDamagedBoxes > 0 ? 'text-red-400' : 'text-green-400'}`}>
                            {totalDamagedBoxes}
                        </span>
                    </div>

                    <div className="flex items-center justify-between">
                        <span className="text-gray-400 text-xs">Safety Score:</span>
                        <span className={`text-xs font-bold ${safetyScore < 70 ? 'text-red-400' : safetyScore < 85 ? 'text-yellow-400' : 'text-green-400'}`}>
                            {safetyScore.toFixed(1)}%
                        </span>
                    </div>
                </div>

                {/* Recommendations */}
                {shouldShowDamageAlert && (
                    <div className="border-t border-gray-600 pt-3 mt-3">
                        <div className="text-xs text-gray-300 mb-2 font-medium">Recommendations:</div>
                        <div className="text-xs text-gray-400 space-y-1">
                            {collisions.length > 0 && <div>• Rearrange boxes to reduce collision risk</div>}
                            {totalDamagedBoxes > 0 && <div>• Inspect and repack damaged items</div>}
                            {safetyScore < 70 && <div>• Optimize placement for better weight distribution</div>}
                            <div>• Consider running physics simulation to test stability</div>
                        </div>
                    </div>
                )}
            </div>
        </Html>
    )
}