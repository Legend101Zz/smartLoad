"use client"

import { useOptimizationStore } from "@/store/optimization-store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Package, Loader2 } from "lucide-react"

export function OptimizationProgress() {
    const {
        isAnimating,
        animationStep,
        totalAnimationSteps,
        currentlyPlacingBox
    } = useOptimizationStore()

    if (!isAnimating) return null

    const progress = (animationStep / totalAnimationSteps) * 100

    return (
        <Card className="fixed top-4 right-4 bg-blue-900/90 text-white border-blue-600 max-w-sm z-50">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center">
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Optimizing Layout
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                <Progress value={progress} className="w-full" />
                <div className="text-xs space-y-1">
                    <div>Step {animationStep} of {totalAnimationSteps}</div>
                    {currentlyPlacingBox && (
                        <div className="flex items-center">
                            <Package className="h-3 w-3 mr-1" />
                            Placing: {currentlyPlacingBox.name}
                        </div>
                    )}
                    <div className="text-blue-200">
                        {Math.round(progress)}% Complete
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}