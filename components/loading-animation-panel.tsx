"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { useOptimizationStore } from "@/store/optimization-store"
import {
    Play,
    Pause,
    Square,
    SkipForward,
    Info,
    Zap,
    Package,
    CheckCircle,
    Settings,
    FastForward
} from "lucide-react"

export function LoadingAnimationPanel() {
    const {
        animationState,
        startAnimatedOptimization,
        pauseAnimation,
        resumeAnimation,
        stopAnimation,
        setAnimationSpeed,
        skipToEnd,
        toggleAlgorithmInfo,
        resetAnimation,
        boxes
    } = useOptimizationStore()

    const [showDetailedInfo, setShowDetailedInfo] = useState(false)

    const currentStep = animationState.loadingSteps[animationState.currentStep - 1]
    const progress = animationState.totalSteps > 0
        ? (animationState.currentStep / animationState.totalSteps) * 100
        : 0

    const phaseColors = {
        'clustering': 'bg-blue-500',
        'wall-building': 'bg-orange-500',
        'optimization': 'bg-green-500',
        'physics-validation': 'bg-purple-500'
    }

    const phaseIcons = {
        'clustering': Package,
        'wall-building': Settings,
        'optimization': Zap,
        'physics-validation': CheckCircle
    }

    return (
        <Card className="bg-gray-900/50 border-gray-700 backdrop-blur-sm">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm text-white flex items-center justify-between">
                    <div className="flex items-center">
                        <Zap className="h-4 w-4 mr-2 text-blue-400" />
                        SmartLoad 360 Animation
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDetailedInfo(!showDetailedInfo)}
                    >
                        <Info className="h-4 w-4" />
                    </Button>
                </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
                {/* Progress Bar */}
                <div className="space-y-2">
                    <div className="flex justify-between text-xs text-gray-400">
                        <span>Loading Progress</span>
                        <span>{animationState.currentStep} / {animationState.totalSteps}</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                </div>

                {/* Current Step Display */}
                {currentStep && (
                    <div className="p-3 bg-gray-800/50 rounded-lg border border-gray-600">
                        <div className="flex items-center space-x-2 mb-2">
                            {currentStep.phase && (
                                <>
                                    <div className={`w-2 h-2 rounded-full ${phaseColors[currentStep.phase]}`} />
                                    <Badge variant="outline" className="text-xs">
                                        {currentStep.phase.replace('-', ' ').toUpperCase()}
                                    </Badge>
                                    {currentStep.metadata?.wall && (
                                        <Badge variant="secondary" className="text-xs">
                                            Wall {currentStep.metadata.wall}
                                        </Badge>
                                    )}
                                </>
                            )}
                        </div>
                        <p className="text-sm text-gray-300">{currentStep.description}</p>

                        {showDetailedInfo && currentStep.metadata?.algorithm_reason && (
                            <div className="mt-2 p-2 bg-blue-500/10 rounded border border-blue-500/20">
                                <p className="text-xs text-blue-300">
                                    <strong>Algorithm:</strong> {currentStep.metadata.algorithm_reason}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {/* Animation Controls */}
                <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                        {!animationState.isAnimating ? (
                            <Button
                                onClick={startAnimatedOptimization}
                                disabled={boxes.length === 0}
                                className="bg-gradient-to-r from-blue-500 to-green-500 hover:from-blue-600 hover:to-green-600"
                                size="sm"
                            >
                                <Play className="h-4 w-4 mr-1" />
                                Start Animation
                            </Button>
                        ) : (
                            <div className="flex space-x-1">
                                {animationState.isPaused ? (
                                    <Button onClick={resumeAnimation} size="sm" variant="outline">
                                        <Play className="h-4 w-4" />
                                    </Button>
                                ) : (
                                    <Button onClick={pauseAnimation} size="sm" variant="outline">
                                        <Pause className="h-4 w-4" />
                                    </Button>
                                )}

                                <Button onClick={stopAnimation} size="sm" variant="outline">
                                    <Square className="h-4 w-4" />
                                </Button>

                                <Button onClick={skipToEnd} size="sm" variant="outline">
                                    <FastForward className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Speed Control */}
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs text-gray-400">
                            <span>Animation Speed</span>
                            <span>{animationState.animationSpeed}x</span>
                        </div>
                        <Slider
                            value={[animationState.animationSpeed]}
                            onValueChange={(value) => setAnimationSpeed(value[0])}
                            min={1}
                            max={5}
                            step={1}
                            className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500">
                            <span>Slow</span>
                            <span>Fast</span>
                        </div>
                    </div>
                </div>

                {/* Phase Overview */}
                {showDetailedInfo && (
                    <div className="space-y-2">
                        <h4 className="text-xs font-medium text-gray-400">Algorithm Phases</h4>
                        <div className="grid grid-cols-2 gap-2">
                            {Object.entries(phaseColors).map(([phase, color]) => {
                                const Icon = phaseIcons[phase as keyof typeof phaseIcons]
                                return (
                                    <div key={phase} className="flex items-center space-x-2 text-xs">
                                        <div className={`w-2 h-2 rounded-full ${color}`} />
                                        <Icon className="h-3 w-3" />
                                        <span className="text-gray-300">
                                            {phase.replace('-', ' ')}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* Algorithm Info Toggle */}
                <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">Show Algorithm Details</span>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={toggleAlgorithmInfo}
                        className={animationState.showAlgorithmInfo ? "text-blue-400" : "text-gray-500"}
                    >
                        <Info className="h-4 w-4" />
                    </Button>
                </div>
            </CardContent>
        </Card>
    )
}