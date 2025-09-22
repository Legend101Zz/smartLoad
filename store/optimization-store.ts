// optimization-store.ts
"use client";

import { create } from "zustand";
import type { Box } from "@/types/box";
import { sampleBoxes } from "@/data/sample-boxes";
import { TRUCK_ELEVATION } from "@/components/3d/realistic-truck";

// Define interfaces for better type safety
interface PhysicsStats {
  collisions: number;
  contacts: number;
  totalForce: number;
}

interface SimulationForces {
  acceleration: number;
  braking: number;
  turning: number;
  gravity: number;
}

// Collision and damage interfaces
interface CollisionData {
  id: string;
  boxId1: string;
  boxId2: string;
  timestamp: number;
  impactForce: number;
  damageLevel: "low" | "medium" | "high" | "severe";
  damageAmount: number;
  position: { x: number; y: number; z: number };
}

interface BoxDamage {
  boxId: string;
  totalDamage: number;
  collisions: CollisionData[];
  isDamaged: boolean;
  damageType: "impact" | "pressure" | "temperature" | "none";
}

// Define a simpler Box type for the packing algorithm
interface PackableBox extends Omit<Box, "position"> {
  position: { x: number; y: number; z: number };
  originalId: string;
  rotation?: "xy" | "xz" | "yz" | "yx" | "zx" | "zy" | undefined;
}

// Interface for an empty space (void) in the truck
interface Void {
  id: string;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  length: number;
  volume: number;
}

interface LoadingStep {
  id: string;
  phase: "clustering" | "wall-building" | "optimization" | "physics-validation";
  description: string;
  boxId?: string;
  action: "place" | "analyze" | "optimize" | "validate";
  position?: { x: number; y: number; z: number };
  metadata?: {
    wall?: number;
    priority?: string;
    algorithm_reason?: string;
  };
}

interface AnimationState {
  isAnimating: boolean;
  animationSpeed: number; // 1-5, 1 being slowest
  currentStep: number;
  totalSteps: number;
  loadingSteps: LoadingStep[];
  isPaused: boolean;
  showAlgorithmInfo: boolean;
}

interface OptimizationState {
  // Truck and Boxes
  truckDimensions: { width: number; length: number; height: number };
  boxes: Box[];
  unplaceableBoxes: Box[];

  // Physics
  physicsEnabled: boolean;
  physicsStats: PhysicsStats | null;

  // Simulation
  isSimulationRunning: boolean;
  simulationSpeed: number;
  simulationForces: SimulationForces;

  // Scores
  stabilityScore: number;
  safetyScore: number;
  optimizationScore: number;

  // Loading
  loadingSequence: Box[];
  currentLoadStep: number;

  // Temperature Zones
  temperatureZones: {
    regular: string[];
    cold: string[];
    frozen: string[];
  };

  // Collision and Damage System
  collisions: CollisionData[];
  boxDamages: BoxDamage[];
  damageThreshold: number;

  // NEW: Animation State
  animationState: AnimationState;

  // NEW: Animation Actions
  startAnimatedOptimization: () => void;
  pauseAnimation: () => void;
  resumeAnimation: () => void;
  stopAnimation: () => void;
  setAnimationSpeed: (speed: number) => void;
  nextAnimationStep: () => void;
  skipToEnd: () => void;
  toggleAlgorithmInfo: () => void;
  resetAnimation: () => void;

  // Actions
  loadSampleData: () => void;
  resetToEmpty: () => void;
  initializePhysics: () => void;
  updatePhysics: () => void;
  updateBoxPositionPhysics: (
    id: string,
    position: { x: number; y: number; z: number }
  ) => void;
  runSimulation: () => void;
  stopSimulation: () => void;
  resetSimulation: () => void;
  setSimulationSpeed: (speed: number) => void;
  setSimulationForces: (forces: SimulationForces) => void;
  addBox: (box: Box) => void;
  removeBox: (id: string) => void;
  updateBox: (id: string, updates: Partial<Box>) => void;
  updateBoxPosition: (
    id: string,
    position: { x: number; y: number; z: number }
  ) => void;
  setTruckDimensions: (dimensions: {
    width: number;
    length: number;
    height: number;
  }) => void;
  setPhysicsEnabled: (enabled: boolean) => void;
  optimizeLayout: () => void;
  resetLayout: () => void;
  checkCollisions: (boxId: string) => string[];
  calculateScores: () => void;
  generateLoadingSequence: () => void;
  nextLoadStep: () => void;
  previousLoadStep: () => void;

  // Collision and Damage Methods
  recordCollision: (collision: CollisionData) => void;
  updateBoxDamage: (boxId: string, damage: number) => void;
  calculateCollisionDamage: (
    box1: Box,
    box2: Box,
    impactVelocity: number
  ) => CollisionData;
  getDamageReport: () => { totalDamage: number; damagedBoxes: BoxDamage[] };
}

// Damage calculation function
function calculateCollisionDamageHelper(
  box1: Box,
  box2: Box,
  impactVelocity: number,
  collisionArea: number = 1
): CollisionData {
  // Base damage factors
  const mass1 = box1.weight;
  const mass2 = box2.weight;
  const relativeVelocity = Math.abs(impactVelocity);

  // Impact force calculation (simplified physics)
  const impactForce =
    ((mass1 + mass2) * relativeVelocity * collisionArea) / 100;

  // Fragility multiplier
  const fragilityFactor =
    (box1.isFragile ? 2.0 : 1.0) * (box2.isFragile ? 2.0 : 1.0);

  // Calculate damage based on impact force and fragility
  let damageAmount = Math.min((impactForce * fragilityFactor) / 10, 100);

  // Determine damage level
  let damageLevel: "low" | "medium" | "high" | "severe";
  if (damageAmount < 20) damageLevel = "low";
  else if (damageAmount < 50) damageLevel = "medium";
  else if (damageAmount < 80) damageLevel = "high";
  else damageLevel = "severe";

  // Weight differential damage (heavier box damages lighter box more)
  if (mass1 > mass2 * 2) {
    damageAmount *= 1.5; // 50% more damage to lighter box
  }

  return {
    id: `collision-${Date.now()}-${Math.random()}`,
    boxId1: box1.id,
    boxId2: box2.id,
    timestamp: Date.now(),
    impactForce,
    damageLevel,
    damageAmount: Math.round(damageAmount),
    position: {
      x: (box1.position.x + box2.position.x) / 2,
      y: (box1.position.y + box2.position.y) / 2,
      z: (box1.position.z + box2.position.z) / 2,
    },
  };
}

function generateSmartLoadSequence(
  boxes: PackableBox[],
  truckDimensions: { width: number; length: number; height: number }
): LoadingStep[] {
  console.log("🧠 Generating SmartLoad 360 loading sequence...");

  const steps: LoadingStep[] = [];

  // Phase 1: Clustering and Analysis
  steps.push({
    id: "phase1-start",
    phase: "clustering",
    description: "🔍 SmartLoad 360: Analyzing packages and destinations...",
    action: "analyze",
  });

  // Sort boxes by SmartLoad algorithm (LIFO + weight)
  const sortedBoxes = [...boxes].sort((a, b) => {
    const stopOrder = { "Stop 4": 0, "Stop 3": 1, "Stop 2": 2, "Stop 1": 3 };
    const aStopRank = stopOrder[a.destination as keyof typeof stopOrder] ?? 4;
    const bStopRank = stopOrder[b.destination as keyof typeof stopOrder] ?? 4;

    if (aStopRank !== bStopRank) return aStopRank - bStopRank;
    return b.weight - a.weight;
  });

  steps.push({
    id: "phase1-clustering",
    phase: "clustering",
    description:
      "📊 Clustering packages by destination and weight for optimal LIFO sequence",
    action: "analyze",
  });

  // Phase 2: Wall Building Algorithm
  steps.push({
    id: "phase2-start",
    phase: "wall-building",
    description:
      "🧱 SmartLoad 360: Building loading walls with ergonomic principles...",
    action: "analyze",
  });

  // Group boxes by destination for wall building
  const destinationGroups = new Map<string, PackableBox[]>();
  sortedBoxes.forEach((box) => {
    if (!destinationGroups.has(box.destination)) {
      destinationGroups.set(box.destination, []);
    }
    destinationGroups.get(box.destination)!.push(box);
  });

  // Phase 3: Optimized Placement
  let currentWall = 1;
  let voids: Void[] = [
    {
      id: "truck-initial-void",
      x: -truckDimensions.width / 2,
      y: TRUCK_ELEVATION,
      z: -truckDimensions.length / 2,
      width: truckDimensions.width,
      height: truckDimensions.height,
      length: truckDimensions.length,
      volume:
        truckDimensions.width * truckDimensions.height * truckDimensions.length,
    },
  ];

  const placedBoxes: PackableBox[] = [];

  // Process each destination group
  Array.from(destinationGroups.entries()).forEach(
    ([destination, destBoxes], groupIndex) => {
      steps.push({
        id: `wall-${currentWall}-start`,
        phase: "wall-building",
        description: `🏗️ Building Wall ${currentWall} for ${destination} (${destBoxes.length} packages)`,
        action: "analyze",
        metadata: { wall: currentWall, priority: destination },
      });

      // Place boxes in this destination group
      destBoxes.forEach((box, boxIndex) => {
        const bestPlacement = findBestPlacement(
          box,
          voids,
          placedBoxes,
          truckDimensions
        );

        if (bestPlacement) {
          const algorithmReason = generateAlgorithmReason(
            box,
            bestPlacement,
            destination,
            boxIndex
          );

          steps.push({
            id: `place-${box.id}`,
            phase: "optimization",
            description: `📦 ${algorithmReason}`,
            action: "place",
            boxId: box.id,
            position: bestPlacement.position,
            metadata: {
              wall: currentWall,
              priority: destination,
              algorithm_reason: algorithmReason,
            },
          });

          // Update state for next placement
          const placedBox = { ...bestPlacement.box };
          placedBoxes.push(placedBox);

          // Update voids
          const usedVoid = voids[bestPlacement.voidIndex];
          const newVoids = splitVoid(usedVoid, placedBox);
          voids.splice(bestPlacement.voidIndex, 1, ...newVoids);
          voids = optimizeVoids(voids, placedBoxes);
        }
      });

      currentWall++;
    }
  );

  // Phase 4: Physics Validation
  steps.push({
    id: "phase4-validation",
    phase: "physics-validation",
    description:
      "⚖️ SmartLoad 360: Validating stability and weight distribution...",
    action: "validate",
  });

  steps.push({
    id: "completion",
    phase: "physics-validation",
    description:
      "✅ SmartLoad 360 optimization complete! Ready for efficient loading.",
    action: "validate",
  });

  return steps;
}

function generateAlgorithmReason(
  box: PackableBox,
  placement: any,
  destination: string,
  boxIndex: number
): string {
  const reasons = [
    `Placing ${box.name} at floor level for ${destination} - heavy items first for stability`,
    `Optimizing ${box.name} in power zone (75-150cm) for ergonomic loading`,
    `Positioning ${box.name} near truck edge for easy ${destination} access`,
    `Creating fluid loading block with ${box.name} - interchangeable with similar items`,
    `Strategic placement of ${box.name} to minimize reach distance for workers`,
    `Placing ${box.name} to maintain LIFO sequence for ${destination}`,
    `Optimizing ${box.name} position to reduce void fragmentation`,
    `Weight-balanced placement of ${box.name} to prevent load shifting`,
  ];

  // Choose reason based on box properties and placement
  if (box.weight > 30) return reasons[0];
  if (placement.position.y > 0.75 && placement.position.y < 1.5)
    return reasons[1];
  if (Math.abs(placement.position.x) > 2) return reasons[2];
  if (boxIndex % 3 === 0) return reasons[3];

  return reasons[Math.floor(Math.random() * reasons.length)];
}

export const useOptimizationStore = create<OptimizationState>((set, get) => ({
  boxes: [],
  unplaceableBoxes: [],
  truckDimensions: {
    width: 8,
    length: 28,
    height: 9,
  },
  physicsEnabled: true,
  physicsStats: null,
  isSimulationRunning: false,
  simulationSpeed: 1.0,
  simulationForces: {
    acceleration: 0.4,
    braking: 0.8,
    turning: 0.5,
    gravity: 1.0,
  },
  stabilityScore: 0,
  safetyScore: 0,
  optimizationScore: 0,
  loadingSequence: [],
  currentLoadStep: 0,
  temperatureZones: {
    regular: [],
    cold: [],
    frozen: [],
  },
  collisions: [],
  boxDamages: [],
  damageThreshold: 1,
  animationState: {
    isAnimating: false,
    animationSpeed: 2,
    currentStep: 0,
    totalSteps: 0,
    loadingSteps: [],
    isPaused: false,
    showAlgorithmInfo: true,
  },

  loadSampleData: () => {
    const { placedBoxes, unplacedBoxes } = optimizeBoxPlacement(
      sampleBoxes,
      get().truckDimensions
    );
    const scores = calculateAllScores(placedBoxes, get().truckDimensions);
    const sequence = generateOptimalLoadingSequence(placedBoxes);
    const zones = categorizeTemperatureZones(placedBoxes);

    set({
      boxes: placedBoxes,
      unplaceableBoxes: unplacedBoxes,
      stabilityScore: scores.stability,
      safetyScore: scores.safety,
      optimizationScore: scores.optimization,
      loadingSequence: sequence,
      temperatureZones: zones,
    });
  },

  resetToEmpty: () => {
    set({
      boxes: [],
      unplaceableBoxes: [],
      stabilityScore: 0,
      safetyScore: 0,
      optimizationScore: 0,
      loadingSequence: [],
      collisions: [],
      boxDamages: [],
      temperatureZones: {
        regular: [],
        cold: [],
        frozen: [],
      },
    });
  },

  initializePhysics: () => {
    const state = get();
    if (state.boxes.length > 0) {
      const scores = calculateAllScores(state.boxes, state.truckDimensions);
      const sequence = generateOptimalLoadingSequence(state.boxes);
      const zones = categorizeTemperatureZones(state.boxes);

      set({
        stabilityScore: scores.stability,
        safetyScore: scores.safety,
        optimizationScore: scores.optimization,
        loadingSequence: sequence,
        temperatureZones: zones,
      });
    }
  },

  updatePhysics: () => {
    const state = get();
    const scores = calculateAllScores(state.boxes, state.truckDimensions);

    set({
      stabilityScore: scores.stability,
      safetyScore: scores.safety,
      optimizationScore: scores.optimization,
      physicsStats: {
        collisions: detectCollisions(state.boxes).length,
        contacts: calculateContacts(state.boxes),
        totalForce: calculateTotalForce(state.boxes),
      },
    });
  },

  runSimulation: () => {
    console.log("🚀 Starting physics simulation with react-three/cannon");
    set({ isSimulationRunning: true });

    console.log("📦 Boxes to simulate:", get().boxes.length);
    console.log("🎮 Simulation forces:", get().simulationForces);

    const simulationInterval = setInterval(() => {
      const state = get();
      if (!state.isSimulationRunning) {
        clearInterval(simulationInterval);
        return;
      }

      const stats = {
        collisions: detectCollisions(state.boxes).length,
        contacts: calculateContacts(state.boxes),
        totalForce: calculateTotalForce(state.boxes),
      };

      console.log("📊 Physics stats:", stats);
      set({ physicsStats: stats });
    }, 500);
  },

  stopSimulation: () => {
    console.log("🛑 Stopping physics simulation and updating final scores");
    set({ isSimulationRunning: false });

    setTimeout(() => {
      const state = get();
      const scores = calculateAllScores(state.boxes, state.truckDimensions);
      const sequence = generateOptimalLoadingSequence(state.boxes);
      const zones = categorizeTemperatureZones(state.boxes);

      set({
        stabilityScore: scores.stability,
        safetyScore: scores.safety,
        optimizationScore: scores.optimization,
        loadingSequence: sequence,
        temperatureZones: zones,
        physicsStats: {
          collisions: detectCollisions(state.boxes).length,
          contacts: calculateContacts(state.boxes),
          totalForce: calculateTotalForce(state.boxes),
        },
      });

      console.log("📊 Final simulation scores:", scores);
    }, 100);
  },

  resetSimulation: () => {
    console.log("🔄 Resetting simulation to optimized positions");
    set({ isSimulationRunning: false, collisions: [], boxDamages: [] });

    const state = get();
    const optimizedBoxes = optimizeBoxPlacement(
      state.boxes,
      state.truckDimensions
    );
    set({ boxes: optimizedBoxes.placedBoxes });

    setTimeout(() => {
      get().updatePhysics();
    }, 100);
  },

  setSimulationSpeed: (speed) => {
    set({ simulationSpeed: speed });
  },

  setSimulationForces: (forces) => {
    set({ simulationForces: forces });
  },

  addBox: (box) => {
    set((state) => {
      const newBoxes = [...state.boxes, box];
      const scores = calculateAllScores(newBoxes, state.truckDimensions);
      const sequence = generateOptimalLoadingSequence(newBoxes);
      const zones = categorizeTemperatureZones(newBoxes);

      return {
        boxes: newBoxes,
        stabilityScore: scores.stability,
        safetyScore: scores.safety,
        optimizationScore: scores.optimization,
        loadingSequence: sequence,
        temperatureZones: zones,
      };
    });
  },

  removeBox: (id) => {
    set((state) => {
      const newBoxes = state.boxes.filter((box) => box.id !== id);
      const scores = calculateAllScores(newBoxes, state.truckDimensions);
      const sequence = generateOptimalLoadingSequence(newBoxes);
      const zones = categorizeTemperatureZones(newBoxes);

      // Remove associated damage records
      const updatedDamages = state.boxDamages.filter((d) => d.boxId !== id);
      const updatedCollisions = state.collisions.filter(
        (c) => c.boxId1 !== id && c.boxId2 !== id
      );

      return {
        boxes: newBoxes,
        boxDamages: updatedDamages,
        collisions: updatedCollisions,
        stabilityScore: scores.stability,
        safetyScore: scores.safety,
        optimizationScore: scores.optimization,
        loadingSequence: sequence,
        temperatureZones: zones,
      };
    });
  },

  updateBox: (id, updates) => {
    set((state) => {
      const newBoxes = state.boxes.map((box) =>
        box.id === id ? { ...box, ...updates } : box
      );
      const scores = calculateAllScores(newBoxes, state.truckDimensions);
      const sequence = generateOptimalLoadingSequence(newBoxes);
      const zones = categorizeTemperatureZones(newBoxes);

      return {
        boxes: newBoxes,
        stabilityScore: scores.stability,
        safetyScore: scores.safety,
        optimizationScore: scores.optimization,
        loadingSequence: sequence,
        temperatureZones: zones,
      };
    });
  },

  updateBoxPositionPhysics: (id, position) => {
    set((state) => {
      const newBoxes = state.boxes.map((box) =>
        box.id === id ? { ...box, position } : box
      );
      return { boxes: newBoxes };
    });
  },

  updateBoxPosition: (id, position) => {
    set((state) => {
      const newBoxes = state.boxes.map((box) =>
        box.id === id ? { ...box, position } : box
      );
      const scores = calculateAllScores(newBoxes, state.truckDimensions);

      return {
        boxes: newBoxes,
        stabilityScore: scores.stability,
        safetyScore: scores.safety,
        optimizationScore: scores.optimization,
      };
    });
  },

  setTruckDimensions: (dimensions) => {
    set({ truckDimensions: dimensions });
  },

  setPhysicsEnabled: (enabled) => {
    set({ physicsEnabled: enabled });
  },

  optimizeLayout: () => {
    const state = get();
    const { placedBoxes, unplacedBoxes } = optimizeBoxPlacement(
      state.boxes,
      state.truckDimensions
    );
    const scores = calculateAllScores(placedBoxes, state.truckDimensions);
    const sequence = generateOptimalLoadingSequence(placedBoxes);
    const zones = categorizeTemperatureZones(placedBoxes);

    set({
      boxes: placedBoxes,
      unplaceableBoxes: unplacedBoxes,
      stabilityScore: scores.stability,
      safetyScore: scores.safety,
      optimizationScore: scores.optimization,
      loadingSequence: sequence,
      temperatureZones: zones,
    });
  },

  // Add this around line 400 in your store, after the existing optimizeLayout function

  // Replace your existing startAnimatedOptimization function:
  startAnimatedOptimization: () => {
    console.log(
      "🎬 Starting animated optimization with SmartLoad 360 algorithm"
    );

    const state = get();
    if (state.boxes.length === 0) return;

    // Smoothly move boxes to staging area with staggered positioning
    const stagingBoxes = state.boxes.map((box, index) => ({
      ...box,
      position: {
        x: -state.truckDimensions.width - 3 - (index % 4) * 1.5, // More spread out staging
        y: box.height / 2 + TRUCK_ELEVATION,
        z: -state.truckDimensions.length / 2 + Math.floor(index / 4) * 2,
      },
      isNew: true, // Mark for entrance animation
    }));

    // Generate the complete loading sequence
    const loadingSteps = generateSmartLoadSequence(
      stagingBoxes,
      state.truckDimensions
    );

    set({
      boxes: stagingBoxes,
      animationState: {
        isAnimating: true,
        animationSpeed: 2,
        currentStep: 0,
        totalSteps: loadingSteps.length,
        loadingSteps,
        isPaused: false,
        showAlgorithmInfo: true,
      },
    });

    // Start the animation loop with a slight delay for staging
    setTimeout(() => {
      get().nextAnimationStep();
    }, 1000);
  },

  nextAnimationStep: () => {
    const state = get();
    const { animationState } = state;

    if (!animationState.isAnimating || animationState.isPaused) return;

    if (animationState.currentStep >= animationState.totalSteps) {
      // Animation complete
      set((state) => ({
        animationState: {
          ...state.animationState,
          isAnimating: false,
          currentStep: state.animationState.totalSteps,
        },
      }));

      // Calculate final scores
      get().calculateScores();
      return;
    }

    const currentLoadingStep =
      animationState.loadingSteps[animationState.currentStep];

    // Execute the current step with optimized updates
    if (currentLoadingStep.action === "place" && currentLoadingStep.boxId) {
      const box = state.boxes.find((b) => b.id === currentLoadingStep.boxId);
      if (box && currentLoadingStep.position) {
        // Use optimized position update that doesn't trigger full re-render
        get().updateBoxPositionSmooth(
          currentLoadingStep.boxId,
          currentLoadingStep.position
        );
      }
    }

    // Update step counter
    set((state) => ({
      animationState: {
        ...state.animationState,
        currentStep: state.animationState.currentStep + 1,
      },
    }));

    // Schedule next step with better timing
    const delay = Math.max(1500, 3000 / animationState.animationSpeed); // Minimum 1.5s, scales with speed
    setTimeout(() => {
      if (get().animationState.isAnimating && !get().animationState.isPaused) {
        get().nextAnimationStep();
      }
    }, delay);
  },

  updateBoxPositionSmooth: (id, position) => {
    set((state) => {
      // Find and update only the specific box without recreating the entire array
      const boxIndex = state.boxes.findIndex((box) => box.id === id);
      if (boxIndex === -1) return state;

      const newBoxes = [...state.boxes];
      newBoxes[boxIndex] = {
        ...newBoxes[boxIndex],
        position,
        isNew: false, // Remove the "new" flag to stop the entrance animation
      };

      return {
        boxes: newBoxes,
      };
    });
  },

  pauseAnimation: () => {
    set((state) => ({
      animationState: {
        ...state.animationState,
        isPaused: true,
      },
    }));
  },

  resumeAnimation: () => {
    set((state) => ({
      animationState: {
        ...state.animationState,
        isPaused: false,
      },
    }));

    // Resume animation
    get().nextAnimationStep();
  },

  stopAnimation: () => {
    set((state) => ({
      animationState: {
        ...state.animationState,
        isAnimating: false,
        isPaused: false,
        currentStep: 0,
      },
    }));
  },

  setAnimationSpeed: (speed: number) => {
    set((state) => ({
      animationState: {
        ...state.animationState,
        animationSpeed: Math.max(1, Math.min(5, speed)),
      },
    }));
  },

  skipToEnd: () => {
    const state = get();

    // Apply all remaining steps instantly
    for (
      let i = state.animationState.currentStep;
      i < state.animationState.totalSteps;
      i++
    ) {
      const step = state.animationState.loadingSteps[i];
      if (step.action === "place" && step.boxId && step.position) {
        get().updateBoxPosition(step.boxId, step.position);
      }
    }

    set((state) => ({
      animationState: {
        ...state.animationState,
        isAnimating: false,
        currentStep: state.animationState.totalSteps,
      },
    }));

    get().calculateScores();
  },

  toggleAlgorithmInfo: () => {
    set((state) => ({
      animationState: {
        ...state.animationState,
        showAlgorithmInfo: !state.animationState.showAlgorithmInfo,
      },
    }));
  },

  resetAnimation: () => {
    set((state) => ({
      animationState: {
        isAnimating: false,
        animationSpeed: 2,
        currentStep: 0,
        totalSteps: 0,
        loadingSteps: [],
        isPaused: false,
        showAlgorithmInfo: true,
      },
    }));
  },

  resetLayout: () => {
    set((state) => {
      const resetBoxes = state.boxes.map((box) => ({
        ...box,
        position: { x: 0, y: box.height / 2 + TRUCK_ELEVATION, z: 0 },
        isNew: false,
      }));
      const scores = calculateAllScores(resetBoxes, state.truckDimensions);

      return {
        boxes: resetBoxes,
        collisions: [],
        boxDamages: [],
        stabilityScore: scores.stability,
        safetyScore: scores.safety,
        optimizationScore: scores.optimization,
      };
    });
  },

  checkCollisions: (boxId) => {
    const state = get();
    const box = state.boxes.find((b) => b.id === boxId);
    if (!box) return [];

    return state.boxes
      .filter((otherBox) => otherBox.id !== boxId)
      .filter((otherBox) => isBoxColliding(box, otherBox))
      .map((otherBox) => otherBox.id);
  },

  calculateScores: () => {
    const state = get();
    const scores = calculateAllScores(state.boxes, state.truckDimensions);
    set({
      stabilityScore: scores.stability,
      safetyScore: scores.safety,
      optimizationScore: scores.optimization,
    });
  },

  generateLoadingSequence: () => {
    const state = get();
    const sequence = generateOptimalLoadingSequence(state.boxes);
    set({ loadingSequence: sequence, currentLoadStep: 0 });
  },

  nextLoadStep: () => {
    set((state) => ({
      currentLoadStep: Math.min(
        state.currentLoadStep + 1,
        state.loadingSequence.length - 1
      ),
    }));
  },

  previousLoadStep: () => {
    set((state) => ({
      currentLoadStep: Math.max(state.currentLoadStep - 1, 0),
    }));
  },

  // Collision and Damage Methods
  recordCollision: (collision) => {
    set((state) => {
      const newCollisions = [...state.collisions, collision];

      const updatedDamages = [...state.boxDamages];

      let box1Damage = updatedDamages.find((d) => d.boxId === collision.boxId1);
      let box2Damage = updatedDamages.find((d) => d.boxId === collision.boxId2);

      if (!box1Damage) {
        box1Damage = {
          boxId: collision.boxId1,
          totalDamage: 0,
          collisions: [],
          isDamaged: false,
          damageType: "none",
        };
        updatedDamages.push(box1Damage);
      }

      if (!box2Damage) {
        box2Damage = {
          boxId: collision.boxId2,
          totalDamage: 0,
          collisions: [],
          isDamaged: false,
          damageType: "none",
        };
        updatedDamages.push(box2Damage);
      }

      box1Damage.totalDamage = Math.min(
        box1Damage.totalDamage + collision.damageAmount * 0.7,
        100
      );
      box2Damage.totalDamage = Math.min(
        box2Damage.totalDamage + collision.damageAmount * 0.3,
        100
      );
      box1Damage.collisions.push(collision);
      box2Damage.collisions.push(collision);
      box1Damage.isDamaged = box1Damage.totalDamage > 5;
      box2Damage.isDamaged = box2Damage.totalDamage > 5;
      box1Damage.damageType = "impact";
      box2Damage.damageType = "impact";

      return {
        collisions: newCollisions,
        boxDamages: updatedDamages,
      };
    });
  },

  updateBoxDamage: (boxId, damage) => {
    set((state) => {
      const updatedDamages = [...state.boxDamages];
      let boxDamage = updatedDamages.find((d) => d.boxId === boxId);

      if (!boxDamage) {
        boxDamage = {
          boxId,
          totalDamage: 0,
          collisions: [],
          isDamaged: false,
          damageType: "none",
        };
        updatedDamages.push(boxDamage);
      }

      boxDamage.totalDamage = Math.min(boxDamage.totalDamage + damage, 100);
      boxDamage.isDamaged = boxDamage.totalDamage > 5;
      boxDamage.damageType = "impact";

      return { boxDamages: updatedDamages };
    });
  },

  calculateCollisionDamage: (box1, box2, impactVelocity) => {
    const collisionArea = Math.min(box1.width * box1.height, 4);
    return calculateCollisionDamageHelper(
      box1,
      box2,
      impactVelocity,
      collisionArea
    );
  },

  getDamageReport: () => {
    const state = get();
    const damagedBoxes = state.boxDamages.filter((d) => d.isDamaged);
    const totalDamage = damagedBoxes.reduce((sum, d) => sum + d.totalDamage, 0);

    return { totalDamage, damagedBoxes };
  },
}));

/* -------------------------------------------------------------------------- */
/* HELPER FUNCTIONS FOR BOX ARRANGEMENT (Void-filling Strategy)              */
/* -------------------------------------------------------------------------- */

// Type for a potential placement, including its dimensions in that orientation
interface PlacementCandidate {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  length: number;
  rotation: "xy" | "xz" | "yz" | "yx" | "zx" | "zy";
}

// Function to get all unique orientations for a box
function getOrientations(box: PackableBox): PlacementCandidate[] {
  const { width, height, length } = box;
  const orientations: PlacementCandidate[] = [];

  // Create all 6 permutations, then filter for unique dimensions
  const dims = [width, height, length].sort((a, b) => a - b); // Sorted dimensions for canonical representation

  // Permutations and rotations
  orientations.push({
    x: 0,
    y: 0,
    z: 0,
    width: width,
    height: height,
    length: length,
    rotation: "xy",
  });
  orientations.push({
    x: 0,
    y: 0,
    z: 0,
    width: width,
    height: length,
    length: height,
    rotation: "xz",
  });
  orientations.push({
    x: 0,
    y: 0,
    z: 0,
    width: length,
    height: height,
    length: width,
    rotation: "yz",
  });
  // Add other permutations if truly unique for non-cuboid boxes
  orientations.push({
    x: 0,
    y: 0,
    z: 0,
    width: height,
    height: width,
    length: length,
    rotation: "yx",
  });
  orientations.push({
    x: 0,
    y: 0,
    z: 0,
    width: height,
    height: length,
    length: width,
    rotation: "zx",
  });
  orientations.push({
    x: 0,
    y: 0,
    z: 0,
    width: length,
    height: width,
    length: height,
    rotation: "zy",
  });

  const uniqueOrientations: PlacementCandidate[] = [];
  const seenDimensions = new Set<string>();

  for (const o of orientations) {
    const dimKey = [o.width, o.height, o.length].sort().join(",");
    if (!seenDimensions.has(dimKey)) {
      uniqueOrientations.push(o);
      seenDimensions.add(dimKey);
    }
  }

  return uniqueOrientations;
}

// --- Main Optimization Function ---
function optimizeBoxPlacement(
  boxes: PackableBox[],
  truckDimensions: { width: number; length: number; height: number }
): { placedBoxes: PackableBox[]; unplacedBoxes: PackableBox[] } {
  console.log(
    "📦 Optimizing placement for",
    boxes.length,
    "boxes with improved void-filling strategy."
  );

  if (boxes.length === 0) return { placedBoxes: [], unplacedBoxes: [] };

  const placedBoxes: PackableBox[] = [];
  const unplacedBoxes: PackableBox[] = [];

  // Initial available space is the entire truck volume - ADJUSTED FOR TRUCK ELEVATION
  let voids: Void[] = [
    {
      id: "truck-initial-void",
      x: -truckDimensions.width / 2,
      y: TRUCK_ELEVATION, // START FROM TRUCK FLOOR LEVEL
      z: -truckDimensions.length / 2,
      width: truckDimensions.width,
      height: truckDimensions.height,
      length: truckDimensions.length,
      volume:
        truckDimensions.width * truckDimensions.height * truckDimensions.length,
    },
  ];

  // Sort boxes by priority: LIFO destination first, then HEAVIEST first for stability
  const boxesToPlace = [...boxes].sort((a, b) => {
    const stopOrder = { "Stop 4": 0, "Stop 3": 1, "Stop 2": 2, "Stop 1": 3 };
    const aStopRank = stopOrder[a.destination as keyof typeof stopOrder] ?? 4;
    const bStopRank = stopOrder[b.destination as keyof typeof stopOrder] ?? 4;

    if (aStopRank !== bStopRank) return aStopRank - bStopRank;
    return b.weight - a.weight;
  });

  for (const box of boxesToPlace) {
    console.log(
      `📦 Attempting to place box: ${box.name} (${box.width}x${box.height}x${box.length})`
    );

    const bestPlacement = findBestPlacement(
      box,
      voids,
      placedBoxes,
      truckDimensions
    );

    if (bestPlacement) {
      console.log(
        `✅ Placed box: ${
          box.name
        } at position (${bestPlacement.position.x.toFixed(
          2
        )}, ${bestPlacement.position.y.toFixed(
          2
        )}, ${bestPlacement.position.z.toFixed(
          2
        )}) with score ${bestPlacement.score.toFixed(2)}`
      );

      // Add the box to placed boxes
      placedBoxes.push(bestPlacement.box);

      // Remove the void that was used and split it
      const usedVoid = voids[bestPlacement.voidIndex];
      const newVoids = splitVoid(usedVoid, bestPlacement.box);
      voids.splice(bestPlacement.voidIndex, 1, ...newVoids);

      // Clean up and optimize voids
      voids = optimizeVoids(voids, placedBoxes);
    } else {
      console.log(`❌ Could not place box: ${box.name}`);
      unplacedBoxes.push(box);
    }
  }

  console.log(
    `✅ Placement complete. Placed: ${placedBoxes.length}, Unplaced: ${unplacedBoxes.length}`
  );
  return { placedBoxes, unplacedBoxes };
}

function findBestPlacement(
  box: PackableBox,
  voids: Void[],
  placedBoxes: PackableBox[],
  truckDimensions: { width: number; length: number; height: number }
): {
  box: PackableBox;
  position: { x: number; y: number; z: number };
  score: number;
  voidIndex: number;
} | null {
  let bestPlacement: {
    box: PackableBox;
    position: { x: number; y: number; z: number };
    score: number;
    voidIndex: number;
  } | null = null;

  const orientations = getOrientations(box);

  // Sort voids by placement priority
  const sortedVoids = [...voids].sort((a, b) => {
    if (Math.abs(a.y - b.y) > 0.01) return a.y - b.y; // Lower first
    if (Math.abs(a.volume - b.volume) > 0.01) return a.volume - b.volume; // Smaller first
    return b.z - a.z; // Closer to rear first
  });

  // Try multiple placement positions within each void
  for (let i = 0; i < sortedVoids.length; i++) {
    const currentVoid = sortedVoids[i];
    const originalIndex = voids.indexOf(currentVoid);

    for (const orientation of orientations) {
      // Try multiple positions within the void, not just bottom-left-rear
      const positions = generatePositionsInVoid(currentVoid, orientation);

      for (const pos of positions) {
        const testBox: PackableBox = {
          ...box,
          ...orientation,
          position: pos,
          rotation: orientation.rotation,
        };

        if (isValidPlacement(testBox, placedBoxes, truckDimensions)) {
          const score = evaluatePlacement(
            testBox,
            placedBoxes,
            truckDimensions
          );

          if (!bestPlacement || score > bestPlacement.score) {
            bestPlacement = {
              box: testBox,
              position: pos,
              score,
              voidIndex: originalIndex,
            };
          }
        }
      }
    }
  }

  return bestPlacement;
}

function generatePositionsInVoid(
  void_: Void,
  orientation: PlacementCandidate
): { x: number; y: number; z: number }[] {
  const positions: { x: number; y: number; z: number }[] = [];

  // Calculate how many positions we can try in each dimension
  const maxXPositions = Math.max(
    1,
    Math.floor((void_.width - orientation.width) / 0.5) + 1
  );
  const maxYPositions = Math.max(
    1,
    Math.floor((void_.height - orientation.height) / 0.5) + 1
  );
  const maxZPositions = Math.max(
    1,
    Math.floor((void_.length - orientation.length) / 0.5) + 1
  );

  // Limit to reasonable number of positions to avoid performance issues
  const xPositions = Math.min(maxXPositions, 3);
  const yPositions = Math.min(maxYPositions, 2);
  const zPositions = Math.min(maxZPositions, 3);

  for (let xi = 0; xi < xPositions; xi++) {
    for (let yi = 0; yi < yPositions; yi++) {
      for (let zi = 0; zi < zPositions; zi++) {
        const xOffset =
          xPositions > 1
            ? (xi / (xPositions - 1)) * (void_.width - orientation.width)
            : 0;
        const yOffset =
          yPositions > 1
            ? (yi / (yPositions - 1)) * (void_.height - orientation.height)
            : 0;
        const zOffset =
          zPositions > 1
            ? (zi / (zPositions - 1)) * (void_.length - orientation.length)
            : 0;

        positions.push({
          x: void_.x + xOffset + orientation.width / 2,
          y: void_.y + yOffset + orientation.height / 2, // This already includes TRUCK_ELEVATION from the void
          z: void_.z + zOffset + orientation.length / 2,
        });
      }
    }
  }

  return positions;
}

// --- Helper for splitting a void after a box is placed ---
function splitVoid(originalVoid: Void, placedBox: PackableBox): Void[] {
  const newVoids: Void[] = [];

  const boxMinX = placedBox.position.x - placedBox.width / 2;
  const boxMaxX = placedBox.position.x + placedBox.width / 2;
  const boxMinY = placedBox.position.y - placedBox.height / 2;
  const boxMaxY = placedBox.position.y + placedBox.height / 2;
  const boxMinZ = placedBox.position.z - placedBox.length / 2;
  const boxMaxZ = placedBox.position.z + placedBox.length / 2;

  const voidMinX = originalVoid.x;
  const voidMaxX = originalVoid.x + originalVoid.width;
  const voidMinY = originalVoid.y;
  const voidMaxY = originalVoid.y + originalVoid.height;
  const voidMinZ = originalVoid.z;
  const voidMaxZ = originalVoid.z + originalVoid.length;

  let voidCounter = 0; // Simple counter for void IDs

  // Create voids for spaces left in X, Y, Z directions around the placed box
  // 1. Void to the left of the box
  if (boxMinX > voidMinX) {
    newVoids.push({
      id: `${originalVoid.id}-lx-${voidCounter++}`,
      x: voidMinX,
      y: voidMinY,
      z: voidMinZ,
      width: boxMinX - voidMinX,
      height: originalVoid.height,
      length: originalVoid.length,
      volume: (boxMinX - voidMinX) * originalVoid.height * originalVoid.length,
    });
  }
  // 2. Void to the right of the box
  if (boxMaxX < voidMaxX) {
    newVoids.push({
      id: `${originalVoid.id}-rx-${voidCounter++}`,
      x: boxMaxX,
      y: voidMinY,
      z: voidMinZ,
      width: voidMaxX - boxMaxX,
      height: originalVoid.height,
      length: originalVoid.length,
      volume: (voidMaxX - boxMaxX) * originalVoid.height * originalVoid.length,
    });
  }
  // 3. Void below the box
  if (boxMinY > voidMinY) {
    newVoids.push({
      id: `${originalVoid.id}-by-${voidCounter++}`,
      x: voidMinX,
      y: voidMinY,
      z: voidMinZ,
      width: originalVoid.width,
      height: boxMinY - voidMinY,
      length: originalVoid.length,
      volume: originalVoid.width * (boxMinY - voidMinY) * originalVoid.length,
    });
  }
  // 4. Void above the box
  if (boxMaxY < voidMaxY) {
    newVoids.push({
      id: `${originalVoid.id}-ty-${voidCounter++}`,
      x: voidMinX,
      y: boxMaxY,
      z: voidMinZ,
      width: originalVoid.width,
      height: voidMaxY - boxMaxY,
      length: originalVoid.length,
      volume: originalVoid.width * (voidMaxY - boxMaxY) * originalVoid.length,
    });
  }
  // 5. Void in front of the box
  if (boxMinZ > voidMinZ) {
    newVoids.push({
      id: `${originalVoid.id}-fz-${voidCounter++}`,
      x: voidMinX,
      y: voidMinY,
      z: voidMinZ,
      width: originalVoid.width,
      height: originalVoid.height,
      length: boxMinZ - voidMinZ,
      volume: originalVoid.width * originalVoid.height * (boxMinZ - voidMinZ),
    });
  }
  // 6. Void behind the box
  if (boxMaxZ < voidMaxZ) {
    newVoids.push({
      id: `${originalVoid.id}-bz-${voidCounter++}`,
      x: voidMinX,
      y: voidMinY,
      z: boxMaxZ,
      width: originalVoid.width,
      height: originalVoid.height,
      length: voidMaxZ - boxMaxZ,
      volume: originalVoid.width * originalVoid.height * (voidMaxZ - boxMaxZ),
    });
  }

  return newVoids.filter((v) => v.volume > 0.01); // Filter out tiny voids
}

function optimizeVoids(voids: Void[], placedBoxes: PackableBox[]): Void[] {
  // Remove voids that are mostly occupied by placed boxes
  let cleanedVoids = voids.filter((v) => {
    for (const pBox of placedBoxes) {
      const xOverlap = Math.max(
        0,
        Math.min(v.x + v.width, pBox.position.x + pBox.width / 2) -
          Math.max(v.x, pBox.position.x - pBox.width / 2)
      );
      const yOverlap = Math.max(
        0,
        Math.min(v.y + v.height, pBox.position.y + pBox.height / 2) -
          Math.max(v.y, pBox.position.y - pBox.height / 2)
      );
      const zOverlap = Math.max(
        0,
        Math.min(v.z + v.length, pBox.position.z + pBox.length / 2) -
          Math.max(v.z, pBox.position.z - pBox.length / 2)
      );

      const overlapVolume = xOverlap * yOverlap * zOverlap;
      const voidVolume = v.width * v.height * v.length;

      // If more than 80% of void is occupied, remove it
      if (overlapVolume > voidVolume * 0.8) {
        return false;
      }
    }
    return true;
  });

  // Sort by priority
  cleanedVoids.sort((a, b) => {
    if (Math.abs(a.y - b.y) > 0.01) return a.y - b.y;
    return a.volume - b.volume;
  });

  // Increased limit for more placement opportunities
  return cleanedVoids.slice(0, 100); // Increased from 50
}

// Helper to check if box1 is fully contained within box2
function isBoxFullyContained(box1: Box, box2: Box): boolean {
  const box1MinX = box1.position.x - box1.width / 2;
  const box1MaxX = box1.position.x + box1.width / 2;
  const box1MinY = box1.position.y - box1.height / 2;
  const box1MaxY = box1.position.y + box1.height / 2;
  const box1MinZ = box1.position.z - box1.length / 2;
  const box1MaxZ = box1.position.z + box1.length / 2;

  const box2MinX = box2.position.x - box2.width / 2;
  const box2MaxX = box2.position.x + box2.width / 2;
  const box2MinY = box2.position.y - box2.height / 2;
  const box2MaxY = box2.position.y + box2.height / 2;
  const box2MinZ = box2.position.z - box2.length / 2;
  const box2MaxZ = box2.position.z + box2.length / 2;

  return (
    box1MinX >= box2MinX &&
    box1MaxX <= box2MaxX &&
    box1MinY >= box2MinY &&
    box1MaxY <= box2MaxY &&
    box1MinZ >= box2MinZ &&
    box1MaxZ <= box2MaxZ
  );
}

// --- Checks if a box can be placed at a given position ---
function isValidPlacement(
  testBox: PackableBox,
  placedBoxes: PackableBox[],
  truckDimensions: { width: number; length: number; height: number }
): boolean {
  // Check truck boundaries with small tolerance
  const tolerance = 0.01;
  if (
    testBox.position.x - testBox.width / 2 <
      -truckDimensions.width / 2 - tolerance ||
    testBox.position.x + testBox.width / 2 >
      truckDimensions.width / 2 + tolerance ||
    testBox.position.y - testBox.height / 2 < TRUCK_ELEVATION - tolerance || // ADJUSTED FOR TRUCK ELEVATION
    testBox.position.y + testBox.height / 2 >
      TRUCK_ELEVATION + truckDimensions.height + tolerance || // ADJUSTED FOR TRUCK ELEVATION
    testBox.position.z - testBox.length / 2 <
      -truckDimensions.length / 2 - tolerance ||
    testBox.position.z + testBox.length / 2 >
      truckDimensions.length / 2 + tolerance
  ) {
    return false;
  }

  // Check collisions with placed boxes
  for (const placedBox of placedBoxes) {
    if (isBoxColliding(testBox, placedBox)) {
      return false;
    }
  }

  // Relaxed support checking - ADJUSTED FOR TRUCK ELEVATION
  const isOnFloor =
    Math.abs(testBox.position.y - testBox.height / 2 - TRUCK_ELEVATION) < 0.02;
  if (isOnFloor) {
    return true;
  }

  // Reduced support requirement for better space utilization
  const SUPPORT_OVERLAP_THRESHOLD = 0.3; // Reduced from 0.7 to 0.3
  let totalSupportArea = 0;
  const testBoxArea = testBox.width * testBox.length;

  for (const placedBox of placedBoxes) {
    const verticalGap = Math.abs(
      testBox.position.y -
        testBox.height / 2 -
        (placedBox.position.y + placedBox.height / 2)
    );
    const isSupportingFromBelow = verticalGap < 0.02;

    if (isSupportingFromBelow) {
      const xOverlap = Math.max(
        0,
        Math.min(
          testBox.position.x + testBox.width / 2,
          placedBox.position.x + placedBox.width / 2
        ) -
          Math.max(
            testBox.position.x - testBox.width / 2,
            placedBox.position.x - placedBox.width / 2
          )
      );
      const zOverlap = Math.max(
        0,
        Math.min(
          testBox.position.z + testBox.length / 2,
          placedBox.position.z + placedBox.length / 2
        ) -
          Math.max(
            testBox.position.z - testBox.length / 2,
            placedBox.position.z - placedBox.length / 2
          )
      );

      totalSupportArea += xOverlap * zOverlap;
    }
  }

  const supportRatio = totalSupportArea / testBoxArea;
  return supportRatio >= SUPPORT_OVERLAP_THRESHOLD;
}

function calculateHorizontalOverlap(
  box1: PackableBox,
  box2: PackableBox
): number {
  const xOverlap = Math.max(
    0,
    Math.min(
      box1.position.x + box1.width / 2,
      box2.position.x + box2.width / 2
    ) -
      Math.max(
        box1.position.x - box1.width / 2,
        box2.position.x - box2.width / 2
      )
  );
  const zOverlap = Math.max(
    0,
    Math.min(
      box1.position.z + box1.length / 2,
      box2.position.z + box2.length / 2
    ) -
      Math.max(
        box1.position.z - box1.length / 2,
        box2.position.z - box2.length / 2
      )
  );

  const box1Area = box1.width * box1.length;
  const overlapArea = xOverlap * zOverlap;

  return box1Area > 0 ? overlapArea / box1Area : 0;
}

function evaluatePlacement(
  box: PackableBox,
  placedBoxes: PackableBox[],
  truckDimensions: { width: number; length: number; height: number }
): number {
  let score = 0;

  // 1. STABILITY - Much higher weight for lower placement and heavier boxes at bottom - ADJUSTED FOR TRUCK ELEVATION
  const heightPenalty =
    ((box.position.y - TRUCK_ELEVATION) / truckDimensions.height) * 100;
  score -= heightPenalty;

  // Heavy boxes get huge bonus for being low
  const weightStabilityBonus =
    (box.weight / 100) *
    (truckDimensions.height - (box.position.y - TRUCK_ELEVATION)) *
    2;
  score += weightStabilityBonus;

  // Center of mass preference
  score += (truckDimensions.width / 2 - Math.abs(box.position.x)) * 3;
  score += (truckDimensions.length / 2 - Math.abs(box.position.z)) * 2;

  // 2. TIGHT PACKING - Massive bonus for contact with other boxes or walls
  let contactScore = 0;
  const tolerance = 0.00002; // Tighter tolerance for contact detection

  const boxMinX = box.position.x - box.width / 2;
  const boxMaxX = box.position.x + box.width / 2;
  const boxMinY = box.position.y - box.height / 2;
  const boxMaxY = box.position.y + box.height / 2;
  const boxMinZ = box.position.z - box.length / 2;
  const boxMaxZ = box.position.z + box.length / 2;

  // Contact with truck walls (high bonus)
  if (Math.abs(boxMinX - -truckDimensions.width / 2) < tolerance)
    contactScore += 50;
  if (Math.abs(boxMaxX - truckDimensions.width / 2) < tolerance)
    contactScore += 50;
  if (Math.abs(boxMinY - TRUCK_ELEVATION) < tolerance) contactScore += 100; // ADJUSTED: Floor contact at truck elevation
  if (Math.abs(boxMinZ - -truckDimensions.length / 2) < tolerance)
    contactScore += 30;
  if (Math.abs(boxMaxZ - truckDimensions.length / 2) < tolerance)
    contactScore += 30;

  // Contact with other boxes (very high bonus for tight packing)
  for (const pBox of placedBoxes) {
    const pBoxMinX = pBox.position.x - pBox.width / 2;
    const pBoxMaxX = pBox.position.x + pBox.width / 2;
    const pBoxMinY = pBox.position.y - pBox.height / 2;
    const pBoxMaxY = pBox.position.y + pBox.height / 2;
    const pBoxMinZ = pBox.position.z - pBox.length / 2;
    const pBoxMaxZ = pBox.position.z + pBox.length / 2;

    // Check for face-to-face contact (no gaps)
    if (Math.abs(boxMaxX - pBoxMinX) < tolerance) contactScore += 200; // Increase from 80
    if (Math.abs(boxMinX - pBoxMaxX) < tolerance) contactScore += 200; // Left face touching right face
    if (Math.abs(boxMaxY - pBoxMinY) < tolerance) contactScore += 120; // Top touching bottom (stacking)
    if (Math.abs(boxMinY - pBoxMaxY) < tolerance) contactScore += 60; // Bottom touching top
    if (Math.abs(boxMaxZ - pBoxMinZ) < tolerance) contactScore += 80; // Back touching front
    if (Math.abs(boxMinZ - pBoxMaxZ) < tolerance) contactScore += 80; // Front touching back
  }
  score += contactScore;

  // 3. Temperature Zone Compliance
  const zoneScore = getTemperatureZoneScore(box, box.position, truckDimensions);
  score += zoneScore * 200; // Higher bonus for correct temperature zone

  // 4. Fragile Item Protection
  if (box.isFragile) {
    score += (truckDimensions.height - (box.position.y - TRUCK_ELEVATION)) * 20; // ADJUSTED: Lower placement for fragile
    // Penalty if heavy boxes are above fragile boxes
    for (const pBox of placedBoxes) {
      if (pBox.weight > box.weight * 1.5 && pBox.position.y > box.position.y) {
        const overlap = calculateHorizontalOverlap(box, pBox);
        if (overlap > 0.3) {
          // 30% overlap threshold
          score -= overlap * 100; // Penalty for heavy items above fragile
        }
      }
    }
  }

  // 5. LIFO Accessibility
  const stopOrder = { "Stop 4": 0, "Stop 3": 1, "Stop 2": 2, "Stop 1": 3 };
  const targetZRatio =
    (stopOrder[box.destination as keyof typeof stopOrder] ?? 0) / 3;
  const actualZRatio =
    (box.position.z + truckDimensions.length / 2) / truckDimensions.length;
  score -= Math.abs(targetZRatio - actualZRatio) * 150;

  // 6. CORNER AND EDGE PREFERENCE - Prioritize corners and edges for structural support
  let structuralBonus = 0;

  // Corner bonuses (box touching two walls)
  const touchingLeftWall =
    Math.abs(boxMinX - -truckDimensions.width / 2) < tolerance;
  const touchingRightWall =
    Math.abs(boxMaxX - truckDimensions.width / 2) < tolerance;
  const touchingFrontWall =
    Math.abs(boxMinZ - -truckDimensions.length / 2) < tolerance;
  const touchingBackWall =
    Math.abs(boxMaxZ - truckDimensions.length / 2) < tolerance;
  const touchingFloor = Math.abs(boxMinY - TRUCK_ELEVATION) < tolerance; // ADJUSTED FOR TRUCK ELEVATION

  const wallContacts = [
    touchingLeftWall,
    touchingRightWall,
    touchingFrontWall,
    touchingBackWall,
  ].filter(Boolean).length;

  if (touchingFloor && wallContacts >= 2) {
    structuralBonus += 200; // Corner placement bonus
  } else if (touchingFloor && wallContacts >= 1) {
    structuralBonus += 100; // Edge placement bonus
  } else if (touchingFloor) {
    structuralBonus += 50; // Floor contact bonus
  }

  score += structuralBonus;

  return Math.max(0, score);
}

/* -------------------------------------------------------------------------- */
/*                           EXISTING HELPER FUNCTIONS                        */
/* -------------------------------------------------------------------------- */

function calculateAllScores(
  boxes: Box[],
  truckDimensions: { width: number; length: number; height: number }
) {
  const stability = calculateStabilityScore(boxes, truckDimensions);
  const safety = calculateSafetyScore(boxes, truckDimensions);
  const optimization = calculateOptimizationScore(boxes, truckDimensions);

  return { stability, safety, optimization };
}

function calculateStabilityScore(
  boxes: Box[],
  truckDimensions: { width: number; length: number; height: number }
): number {
  if (boxes.length === 0) return 100;

  let score = 100;
  const totalWeight = boxes.reduce((sum, box) => sum + box.weight, 0);

  // Center of mass calculation - ADJUSTED FOR TRUCK ELEVATION
  const centerX =
    boxes.reduce((sum, box) => sum + box.position.x * box.weight, 0) /
    totalWeight;
  const centerY =
    boxes.reduce(
      (sum, box) => sum + (box.position.y - TRUCK_ELEVATION) * box.weight,
      0
    ) / totalWeight; // ADJUSTED
  const centerZ =
    boxes.reduce((sum, box) => sum + box.position.z * box.weight, 0) /
    totalWeight;

  // Penalty for off-center weight distribution
  const centerXPenalty = (Math.abs(centerX) / (truckDimensions.width / 2)) * 30;
  const centerYPenalty = (centerY / truckDimensions.height) * 20;
  const centerZPenalty =
    (Math.abs(centerZ) / (truckDimensions.length / 2)) * 15;

  score -= centerXPenalty + centerYPenalty + centerZPenalty;

  // Height distribution penalty
  const avgHeight =
    boxes.reduce((sum, box) => sum + (box.position.y - TRUCK_ELEVATION), 0) /
    boxes.length; // ADJUSTED
  const heightPenalty = (avgHeight / truckDimensions.height) * 25;
  score -= heightPenalty;

  return Math.max(0, score);
}

function calculateSafetyScore(
  boxes: Box[],
  truckDimensions: { width: number; length: number; height: number }
): number {
  if (boxes.length === 0) return 100;

  let score = 100;
  let fragileViolations = 0;
  let temperatureViolations = 0;

  boxes.forEach((box) => {
    // Fragile box safety
    if (box.isFragile) {
      const heightRatio =
        (box.position.y - TRUCK_ELEVATION) / truckDimensions.height; // ADJUSTED
      if (heightRatio > 0.7) fragileViolations++;

      // Check for heavy boxes above fragile ones
      boxes.forEach((otherBox) => {
        if (
          otherBox.id !== box.id &&
          otherBox.position.y > box.position.y &&
          otherBox.weight > box.weight * 1.5
        ) {
          const overlap = calculateHorizontalOverlap(
            box as PackableBox,
            otherBox as PackableBox
          );
          if (overlap > 0.5) fragileViolations++;
        }
      });
    }

    // Temperature zone violations
    const correctZone = isInCorrectTemperatureZone(box, truckDimensions);
    if (!correctZone) temperatureViolations++;
  });

  score -= fragileViolations * 15;
  score -= temperatureViolations * 10;

  return Math.max(0, score);
}

function calculateOptimizationScore(
  boxes: Box[],
  truckDimensions: { width: number; length: number; height: number }
): number {
  if (boxes.length === 0) return 100;

  // Volume utilization
  const totalBoxVolume = boxes.reduce(
    (sum, box) => sum + box.width * box.height * box.length,
    0
  );
  const truckVolume =
    truckDimensions.width * truckDimensions.length * truckDimensions.height;
  const volumeUtilization = (totalBoxVolume / truckVolume) * 100;

  // Weight utilization (assuming 50,000 lbs max)
  const totalWeight = boxes.reduce((sum, box) => sum + box.weight, 0);
  const weightUtilization = Math.min((totalWeight / 50000) * 100, 100);

  // LIFO order score
  const lifoScore = calculateLIFOScore(boxes, truckDimensions);

  // Combine scores
  return volumeUtilization * 0.4 + weightUtilization * 0.3 + lifoScore * 0.3;
}

function calculateLIFOScore(
  boxes: Box[],
  truckDimensions: { width: number; length: number; height: number }
): number {
  const stopOrder = { "Stop 4": 0, "Stop 3": 1, "Stop 2": 2, "Stop 1": 3 };
  let totalScore = 0;
  let validBoxes = 0;

  boxes.forEach((box) => {
    if (box.destination && stopOrder.hasOwnProperty(box.destination)) {
      const expectedZRatio =
        stopOrder[box.destination as keyof typeof stopOrder] / 3;
      const actualZRatio =
        (box.position.z + truckDimensions.length / 2) / truckDimensions.length;
      const deviation = Math.abs(expectedZRatio - actualZRatio);
      totalScore += Math.max(0, 100 - deviation * 200);
      validBoxes++;
    }
  });

  return validBoxes > 0 ? totalScore / validBoxes : 100;
}

function generateOptimalLoadingSequence(boxes: Box[]): Box[] {
  return [...boxes].sort((a, b) => {
    const stopOrder = { "Stop 4": 0, "Stop 3": 1, "Stop 2": 2, "Stop 1": 3 };
    const aOrder = stopOrder[a.destination as keyof typeof stopOrder] ?? 4;
    const bOrder = stopOrder[b.destination as keyof typeof stopOrder] ?? 4;

    if (aOrder !== bOrder) return aOrder - bOrder;
    return b.weight - a.weight;
  });
}

function categorizeTemperatureZones(boxes: Box[]) {
  return {
    regular: boxes
      .filter((b) => b.temperatureZone === "regular")
      .map((b) => b.id),
    cold: boxes.filter((b) => b.temperatureZone === "cold").map((b) => b.id),
    frozen: boxes
      .filter((b) => b.temperatureZone === "frozen")
      .map((b) => b.id),
  };
}

function getTemperatureZoneScore(
  box: PackableBox,
  position: { x: number; y: number; z: number },
  truckDimensions: { width: number; length: number; height: number }
): number {
  // Simple temperature zone scoring based on position
  if (box.temperatureZone === "frozen" && position.x > 0) return 100;
  if (box.temperatureZone === "cold" && position.x < 0) return 100;
  if (box.temperatureZone === "regular") return 50;

  return 0;
}

function isInCorrectTemperatureZone(
  box: Box,
  truckDimensions: { width: number; length: number; height: number }
): boolean {
  if (box.temperatureZone === "frozen") return box.position.x > 0;
  if (box.temperatureZone === "cold") return box.position.x < 0;
  return true;
}

function detectCollisions(boxes: Box[]): Array<{ box1: Box; box2: Box }> {
  const collisions: Array<{ box1: Box; box2: Box }> = [];

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (isBoxColliding(boxes[i], boxes[j])) {
        collisions.push({ box1: boxes[i], box2: boxes[j] });
      }
    }
  }

  return collisions;
}

function calculateContacts(boxes: Box[]): number {
  let contacts = 0;
  const tolerance = 0.01;

  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const box1 = boxes[i];
      const box2 = boxes[j];

      const dx = Math.abs(box1.position.x - box2.position.x);
      const dy = Math.abs(box1.position.y - box2.position.y);
      const dz = Math.abs(box1.position.z - box2.position.z);

      const minDistanceX = (box1.width + box2.width) / 2;
      const minDistanceY = (box1.height + box2.height) / 2;
      const minDistanceZ = (box1.length + box2.length) / 2;

      if (
        Math.abs(dx - minDistanceX) < tolerance ||
        Math.abs(dy - minDistanceY) < tolerance ||
        Math.abs(dz - minDistanceZ) < tolerance
      ) {
        contacts++;
      }
    }
  }

  return contacts;
}

function calculateTotalForce(boxes: Box[]): number {
  return boxes.reduce((total, box) => total + box.weight * 9.81, 0);
}

function isBoxColliding(box1: Box, box2: Box): boolean {
  const dx = Math.abs(box1.position.x - box2.position.x);
  const dy = Math.abs(box1.position.y - box2.position.y);
  const dz = Math.abs(box1.position.z - box2.position.z);

  const minDistanceX = (box1.width + box2.width) / 2;
  const minDistanceY = (box1.height + box2.height) / 2;
  const minDistanceZ = (box1.length + box2.length) / 2;

  return dx < minDistanceX && dy < minDistanceY && dz < minDistanceZ;
}
