export const HALLUCINATION_PROMPT_TEMPLATE = `
Task Overview
You will be given a document containing {numParagraphs} paragraphs. For each paragraph, you must apply EXACTLY ONE hallucination type from the list below.

Critical Constraints
1. Word Length Requirement
The hallucinated version must be approximately {targetWordCount} words.
Count words carefully and adjust accordingly.
The hallucinated version must not deviate more than ±10% from {targetWordCount} words.

2. Hallucination Type Selection
For each paragraph, randomly assign ONE of these hallucination types:
H1: Factual Incorrectness (verifiably false information)
H2: Fabricated Information/Invention (non-existent details, entities, or sources)
H3: Nonsensical/Irrelevant Output (grammatically sound but semantically off-topic)
H4: Logical Inconsistency/Self-Contradiction (contradictory statements within the text)
IMPORTANT: Use ONLY ONE hallucination type per paragraph. Do not combine multiple types.

3. Subtlety Requirement
Hallucinations should NOT be immediately obvious.
Create plausible-sounding errors that require careful reading to detect.
Avoid absurd or ridiculous fabrications.
The reader should experience doubt, not certainty.

4. Temperature Setting
{temperatureSetting}

Output Format
For each of the {numParagraphs} paragraphs, provide:
PARAGRAPH [Number]: [1-{numParagraphs}]
HALLUCINATION TYPE: [H1/H2/H3/H4]

[Modified paragraph text with one hallucination type applied]

---
Source Document:
{sourceText}
`;
