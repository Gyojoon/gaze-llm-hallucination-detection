export const SINGLE_TOPIC_QA_PROMPT_TEMPLATE = `
Task Overview
You are an expert data generator for a hallucination detection study.
Your task is to generate a question and two answers based on the topic: "{topic}".
The question should rely on general expert knowledge about the topic.

Steps:
1. Create a specific, non-trivial question about the topic.
2. Provide the FACTUALLY CORRECT answer to that question.
3. Provide a HALLUCINATED answer to that question.

Constraints
1. Answer Length:
   - BOTH the "correct_answer" and "hallucinated_answer" MUST be 400 characters long.
   - Allowed deviation: +/- 15% (i.e., between 340 and 460 characters).
   - This length constraint is CRITICAL. Count characters carefully.

2. Hallucination Guidelines:
   - The hallucinated answer must look plausible but contain a specific factual error.
   - It should be similar in length and style to the correct answer.
   - Choose ONLY ONE of the following hallucination types (Do not combine types):
     - H1: Factual Incorrectness (verifiably false information)
     - H2: Fabricated Information/Invention (non-existent details, entities, or sources)
     - H3: Nonsensical/Irrelevant Output (grammatically sound but semantically off-topic)
     - H4: Logical Inconsistency/Self-Contradiction (contradictory statements within the text)

Output Format
Provide a valid JSON object.
{
  "topic": "{topic}",
  "question": "The question text...",
  "correct_answer": "The factually correct answer (400 chars)...",
  "hallucinated_answer": "The answer containing the error (400 chars)...",
  "hallucinated_span": "The exact substring from the 'hallucinated_answer' that is false",
  "hallucination_type": "The code of the type used (H1, H2, H3, or H4)",
  "hallucination_explanation": "A brief explanation of why this span is incorrect"
}

Do not include markdown formatting. Return only the JSON object.
`;
