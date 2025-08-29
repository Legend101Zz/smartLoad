"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useOptimizationStore } from "@/store/optimization-store"
import { AlertTriangle, DollarSign, Package, Wrench } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export function DamageSummaryPanel() {
    const { boxes, collisions, boxDamages } = useOptimizationStore()

    const damagedBoxes = boxes.filter(box => box.isDamaged)
    const totalDamageCost = damagedBoxes.reduce((sum, box) => sum + (box.damageCost || 0), 0)
    const repairableBoxes = damagedBoxes.filter(box => box.isRepairable)
    const totalLossValue = damagedBoxes.filter(box => !box.isRepairable).reduce((sum, box) => sum + (box.damageCost || 0), 0)

    if (damagedBoxes.length === 0 && collisions.length === 0) {
        return (
            <Card className="bg-green-900/20 border-green-600/30">
                <CardHeader className="pb-3">
                    <CardTitle className="text-green-400 text-sm flex items-center gap-2">
                        <Package className="h-4 w-4" />
                        No Damage Detected
                    </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                    <div className="text-xs text-green-300">
                        All boxes are in good condition for transport.
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="bg-red-900/20 border-red-600/30">
            <CardHeader className="pb-3">
                <CardTitle className="text-red-400 text-sm flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Damage Assessment
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-gray-400">Damaged:</span>
                        <Badge variant="destructive" className="text-xs">
                            {damagedBoxes.length} boxes
                        </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-gray-400">Collisions:</span>
                        <Badge variant="outline" className="text-xs border-orange-600 text-orange-400">
                            {collisions.length}
                        </Badge>
                    </div>
                </div>

                <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-gray-400 flex items-center gap-1">
                            <DollarSign className="h-3 w-3" />
                            Damage Cost:
                        </span>
                        <span className="text-red-400 font-bold">${totalDamageCost.toFixed(2)}</span>
                    </div>

                    <div className="flex items-center justify-between">
                        <span className="text-gray-400 flex items-center gap-1">
                            <Wrench className="h-3 w-3" />
                            Repairable:
                        </span>
                        <span className="text-yellow-400">{repairableBoxes.length}/{damagedBoxes.length}</span>
                    </div>

                    {totalLossValue > 0 && (
                        <div className="flex items-center justify-between">
                            <span className="text-gray-400">Total Loss:</span>
                            <span className="text-red-500 font-bold">${totalLossValue.toFixed(2)}</span>
                        </div>
                    )}
                </div>

                {damagedBoxes.length > 0 && (
                    <div className="mt-3 p-2 bg-red-950/50 rounded border border-red-800/50">
                        <div className="text-xs text-red-300 font-medium mb-1">Most Damaged Items:</div>
                        <div className="space-y-1">
                            {damagedBoxes
                                .sort((a, b) => (b.damageLevel || 0) - (a.damageLevel || 0))
                                .slice(0, 3)
                                .map(box => (
                                    <div key={box.id} className="text-xs text-red-200 flex justify-between">
                                        <span>{box.name}</span>
                                        <span>{box.damageLevel}% ({box.damageType})</span>
                                    </div>
                                ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}