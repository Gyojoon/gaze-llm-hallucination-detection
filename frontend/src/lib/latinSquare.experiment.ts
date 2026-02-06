import { TrialItem } from '../types.experiment';
import { getTrials } from '../data/trialLoader';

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

function mulberry32(seed: number): () => number {
    let t = seed >>> 0;
    return () => {
        t += 0x6D2B79F5;
        let x = t;
        x = Math.imul(x ^ (x >>> 15), x | 1);
        x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
}

function seededShuffle<T>(array: T[], seed: number): T[] {
    const rng = mulberry32(seed);
    const out = [...array];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

function interleaveTwo<T>(a: T[], b: T[], startWithB: boolean): T[] {
    const n = Math.min(a.length, b.length);
    const out: T[] = [];
    for (let i = 0; i < n; i++) {
        if (startWithB) {
            out.push(b[i], a[i]);
        } else {
            out.push(a[i], b[i]);
        }
    }
    return out;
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
    const allTrials = getTrials();
    const trials = selectedQuestionIds && selectedQuestionIds.length > 0
        ? allTrials.filter(t => selectedQuestionIds.includes(t.questionId))
        : [...allTrials];

    // New design requirement:
    // - First 12 trials: participants are NOT prompted about hallucinations.
    // - Last 12 trials: participants ARE prompted about hallucinations.
    // - To reduce confounds, we enforce condition balance per block (6 hallucinated + 6 non-hallucinated).
    // - Ensure the same question does not appear twice in the same batch.

    // Get unique question IDs to split them into two groups
    const uniqueQuestionIds = Array.from(new Set(trials.map(t => t.questionId))).sort((a, b) => a - b);
    const canBalanceQuestions = uniqueQuestionIds.length % 2 === 0 && uniqueQuestionIds.length >= 2;

    if (canBalanceQuestions) {
        // Shuffle questions deterministically
        const shuffledQuestions = seededShuffle(uniqueQuestionIds, hashParticipantId(`${participantId}:questions`, 1_000_000_000));

        const mid = shuffledQuestions.length / 2;
        const groupAIds = new Set(shuffledQuestions.slice(0, mid));
        const groupBIds = new Set(shuffledQuestions.slice(mid));

        // Batch 1: Group A (NH) + Group B (H)
        const batch1Nh = trials.filter(t => groupAIds.has(t.questionId) && t.condition === 'non_hallucinated');
        const batch1H = trials.filter(t => groupBIds.has(t.questionId) && t.condition === 'hallucinated');

        // Batch 2: Group B (NH) + Group A (H)
        const batch2Nh = trials.filter(t => groupBIds.has(t.questionId) && t.condition === 'non_hallucinated');
        const batch2H = trials.filter(t => groupAIds.has(t.questionId) && t.condition === 'hallucinated');

        // Shuffle within each condition deterministically.
        const b1NhShuffled = seededShuffle(batch1Nh, hashParticipantId(`${participantId}:b1nh`, 1_000_000_000));
        const b1HShuffled = seededShuffle(batch1H, hashParticipantId(`${participantId}:b1h`, 1_000_000_000));
        const b2NhShuffled = seededShuffle(batch2Nh, hashParticipantId(`${participantId}:b2nh`, 1_000_000_000));
        const b2HShuffled = seededShuffle(batch2H, hashParticipantId(`${participantId}:b2h`, 1_000_000_000));

        // Alternate conditions within each block to avoid long streaks.
        const startWithHallucinated = hashParticipantId(`${participantId}:start`, 2) === 1;
        const batch1 = interleaveTwo(b1NhShuffled, b1HShuffled, startWithHallucinated);
        const batch2 = interleaveTwo(b2NhShuffled, b2HShuffled, !startWithHallucinated);

        // Apply Latin-square-like rotation *within each batch*
        const rot1 = hashParticipantId(`${participantId}:b1`, batch1.length);
        const rot2 = hashParticipantId(`${participantId}:b2`, batch2.length);
        return [...rotateArray(batch1, rot1), ...rotateArray(batch2, rot2)];
    }

    // Fallback: preserve previous Latin Square rotation over the full list.
    const baseOrder = [...trials];
    const numTrials = baseOrder.length;
    const rotationOffset = hashParticipantId(participantId, numTrials);
    return rotateArray(baseOrder, rotationOffset);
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
    const allTrials = getTrials();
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
