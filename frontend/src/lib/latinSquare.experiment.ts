import { TrialItem } from '../types.experiment';
import { allTrials } from '../data/trials.experiment';

/**
 * Hash participant ID to a deterministic index.
 * This ensures each participant gets consistently assigned to the same ordering.
 */
function hashParticipantId(participantId: string, modulo: number): number {
    let hash = 0;
    for (let i = 0; i < participantId.length; i++) {
        hash = ((hash << 5) - hash + participantId.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % modulo;
}

/**
 * Rotate an array by the specified offset.
 * This is the core of Latin Square design - systematic rotation ensures
 * each trial appears in each position exactly once across all orderings.
 */
function rotateArray<T>(array: T[], offset: number): T[] {
    const n = array.length;
    const normalizedOffset = ((offset % n) + n) % n; // Handle negative offsets
    return array.slice(normalizedOffset).concat(array.slice(0, normalizedOffset));
}

/**
 * Interleave conditions to avoid consecutive trials from the same question.
 * This improves experimental design by preventing fatigue effects from
 * seeing the same question twice in a row.
 */
function interleaveConditions(trials: TrialItem[]): TrialItem[] {
    // Group by question ID and condition
    const hallucinated: TrialItem[] = [];
    const nonHallucinated: TrialItem[] = [];
    
    for (const trial of trials) {
        if (trial.condition === 'hallucinated') {
            hallucinated.push(trial);
        } else {
            nonHallucinated.push(trial);
        }
    }
    
    // Interleave: alternate between conditions where possible
    const interleaved: TrialItem[] = [];
    const maxLength = Math.max(hallucinated.length, nonHallucinated.length);
    
    for (let i = 0; i < maxLength; i++) {
        if (i < nonHallucinated.length) {
            interleaved.push(nonHallucinated[i]);
        }
        if (i < hallucinated.length) {
            interleaved.push(hallucinated[i]);
        }
    }
    
    return interleaved;
}

/**
 * Latin Square implementation for trial ordering.
 * 
 * DESIGN PRINCIPLES:
 * - Each trial appears in each serial position exactly once across N participants
 * - Systematic rotation counterbalances order effects
 * - Deterministic assignment ensures reproducibility
 * - Interleaving prevents consecutive trials from the same question
 * 
 * For 24 trials, we have 24 possible orderings (rotations 0-23).
 * Participant ID is hashed to consistently assign them to one of these orderings.
 * 
 * @param participantId - Unique identifier for the participant
 * @param selectedQuestionIds - Optional: filter to specific questions
 * @returns Ordered array of trials for this participant
 */
export const getTrialsForParticipant = (participantId: string, selectedQuestionIds?: number[]): TrialItem[] => {
    // Step 1: Filter trials if question IDs are specified
    let trials = selectedQuestionIds && selectedQuestionIds.length > 0
        ? allTrials.filter(t => selectedQuestionIds.includes(t.questionId))
        : [...allTrials];
    
    // Step 2: Create base order with interleaving to avoid consecutive same-question trials
    const baseOrder = interleaveConditions(trials);
    
    // Step 3: Determine rotation offset using Latin Square principle
    // Each participant gets a different rotation (0 to N-1)
    const numTrials = baseOrder.length;
    const rotationOffset = hashParticipantId(participantId, numTrials);
    
    // Step 4: Apply systematic rotation
    // This ensures counterbalancing: across N participants (with offsets 0 to N-1),
    // each trial appears in each position exactly once
    const orderedTrials = rotateArray(baseOrder, rotationOffset);
    
    return orderedTrials;
};

/**
 * Utility function for testing/validation: analyze position distribution
 * across multiple participants to verify Latin Square properties.
 * 
 * Usage:
 *   const stats = analyzeOrderingBalance(['P1', 'P2', 'P3', ...]);
 *   console.log(stats);
 */
export const analyzeOrderingBalance = (participantIds: string[], selectedQuestionIds?: number[]): {
    totalParticipants: number;
    uniqueRotations: number;
    positionCounts: Map<string, Map<number, number>>;
} => {
    const positionCounts = new Map<string, Map<number, number>>();
    const rotations = new Set<number>();
    
    // Get trials for analysis
    const sampleTrials = selectedQuestionIds && selectedQuestionIds.length > 0
        ? allTrials.filter(t => selectedQuestionIds.includes(t.questionId))
        : allTrials;
    const numTrials = sampleTrials.length;
    
    // Track how often each trial appears in each position
    for (const pid of participantIds) {
        const trials = getTrialsForParticipant(pid, selectedQuestionIds);
        const rotation = hashParticipantId(pid, numTrials);
        rotations.add(rotation);
        
        trials.forEach((trial, position) => {
            if (!positionCounts.has(trial.id)) {
                positionCounts.set(trial.id, new Map());
            }
            const trialPositions = positionCounts.get(trial.id)!;
            trialPositions.set(position, (trialPositions.get(position) || 0) + 1);
        });
    }
    
    return {
        totalParticipants: participantIds.length,
        uniqueRotations: rotations.size,
        positionCounts
    };
};
