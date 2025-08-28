
"use client"

import { useOptimizationStore } from "@/store/optimization-store"
import { useEffect, useState } from "react"

export function DamageMonitor() {
    const { boxDamages, collisions, getDamageReport } = useOptimizationStore()
    const [damageReport, setDamageReport] = useState({ totalDamage: 0, damagedBoxes: [] })

    useEffect(() => {
        const report = getDamageReport()
        setDamageReport(report)
    }, [boxDamages, getDamageReport])

    if (damageReport.damagedBoxes.length === 0) {
        return null
    }

    return (
        <div className="fixed top-4 right-4 bg-red-900/90 text-white p-4 rounded-lg border border-red-600 max-w-sm">
            <h3 className="font-bold mb-2">Collision Damage Report</h3>
            <div className="text-sm space-y-2">
                <div>Total Collisions: {collisions.length}</div>
                <div>Damaged Boxes: {damageReport.damagedBoxes.length}</div>

                <div className="max-h-40 overflow-y-auto space-y-1">
                    {damageReport.damagedBoxes.map(damage => (
                        <div key={damage.boxId} className="bg-red-800/50 p-2 rounded text-xs">
                            <div>Box ID: {damage.boxId}</div>
                            <div>Damage: {Math.round(damage.totalDamage)}%</div>
                            <div className="flex w-full bg-gray-700 rounded-full h-2 mt-1">
                                <div
                                    className={`rounded-full h-2 ${damage.totalDamage > 50 ? 'bg-red-500' :
                                            damage.totalDamage > 20 ? 'bg-orange-500' : 'bg-yellow-500'
                                        }`}
                                    style={{ width: `${Math.min(damage.totalDamage, 100)}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}