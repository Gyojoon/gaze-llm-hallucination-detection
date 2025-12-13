import { TrialItem } from '../types.experiment';
import { allTrials } from '../data/trials.experiment';

/**
 * Returns trials for the participant.
 * If selectedQuestionIds is provided, returns trials only for those questions (both conditions).
 * Otherwise returns all trials.
 * Always randomizes the order using a seeded shuffle.
 */
export const getTrialsForParticipant = (participantId: string, selectedQuestionIds?: number[]): TrialItem[] => {
    // Create a copy of all trials
    let trials = [...allTrials];

    // Filter if selectedQuestionIds is provided
    if (selectedQuestionIds && selectedQuestionIds.length > 0) {
        trials = trials.filter(t => selectedQuestionIds.includes(t.questionId));
    }

    // Seeded random number generator
    let seed = 0;
    for (let i = 0; i < participantId.length; i++) {
        seed = (seed << 5) - seed + participantId.charCodeAt(i);
        seed |= 0; // Convert to 32bit integer
    }

    const random = () => {
        const x = Math.sin(seed++) * 10000;
        return x - Math.floor(x);
    };

    // Fisher-Yates Shuffle
    for (let i = trials.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [trials[i], trials[j]] = [trials[j], trials[i]];
    }

    return trials;
};
