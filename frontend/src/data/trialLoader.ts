import { TrialItem } from '../types.experiment';
import { allTrials as oldTrials } from './trials.experiment';
import qaData from './qa_pairs_initial.json';

// Toggle this to switch between old and new data
const USE_NEW_DATA = true;

interface QaPair {
    topic: string;
    category: string;
    source: string;
    question: string;
    non_hallucinated_text: string;
    hallucinated_text: string;
    hallucination_type: string;
    hallucination_description: string;
    hallucinated_sentences: string[];
    hallucinated_span: string;
    non_hallucinated_word_count: number;
    hallucinated_word_count: number;
    non_hallucinated_char_count: number;
    hallucinated_char_count: number;
    deviation_percentage: number;
}

export const getTrials = (): TrialItem[] => {
    if (!USE_NEW_DATA) {
        return oldTrials;
    }

    const data = qaData.data as QaPair[];

    // Separate Core (HCI Lecture Content) and General topics
    const coreTopics = data.filter(d => d.category === 'HCI Lecture Content');
    const generalTopics = data.filter(d => d.category !== 'HCI Lecture Content');

    // Combine them ensuring Core topics are first (1-6)
    // There should be exactly 6 Core topics based on the requirements, 
    // but we'll take up to 6 just to be safe, then the rest.
    // The user requested: "make sure that the 6 topics from the lecture are displayed in the core topics section"

    // We want 18 questions total if possible to match the ID structure, or just mapped sequentially.
    // The previous data had 18 questions.

    const sortedData = [...coreTopics, ...generalTopics];

    const newTrials: TrialItem[] = [];

    sortedData.forEach((item, index) => {
        const questionId = index + 1;
        // Lecture ID Logic: Pair questions? 
        // Old data had Q1,Q2 -> L1. Q3,Q4 -> L2. 
        // So lectureId = Math.ceil(questionId / 2).
        const lectureId = Math.ceil(questionId / 2);

        // Create Non-Hallucinated Item
        newTrials.push({
            lectureId,
            questionId,
            condition: 'non_hallucinated',
            id: `${questionId}-NH`,
            topicSummary: item.topic,
            userQuestion: item.question,
            aiAnswer: item.non_hallucinated_text
        });

        // Create Hallucinated Item
        newTrials.push({
            lectureId,
            questionId,
            condition: 'hallucinated',
            id: `${questionId}-H`,
            topicSummary: item.topic,
            userQuestion: item.question,
            aiAnswer: item.hallucinated_text
        });
    });

    return newTrials;
};
