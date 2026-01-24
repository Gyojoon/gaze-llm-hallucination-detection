import { InferenceClient } from "@huggingface/inference";
import { fileURLToPath } from "url";
import path from "path";
import dotenv from "dotenv";
import fs from "fs/promises";
import { SINGLE_TOPIC_QA_PROMPT_TEMPLATE } from "./prompt.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env") });

const client = new InferenceClient(process.env.HF_ACCESS_TOKEN);

const CONFIG = {
    model: "meta-llama/Llama-3.1-8B-Instruct",
    temperature: 0,
    minResponseLength: 450,
    maxResponseLength: 550
};

console.log(`\nConfig: model=${CONFIG.model}, temperature=${CONFIG.temperature}, lengthRange=${CONFIG.minResponseLength}-${CONFIG.maxResponseLength}`);

const HALLUCINATION_TYPES = {
    "H1": "Factual Incorrectness (verifiably false information)",
    "H2": "Fabricated Information/Invention (non-existent details, entities, or sources)",
    "H3": "Nonsensical/Irrelevant Output (grammatically sound but semantically off-topic)",
    "H4": "Logical Inconsistency/Self-Contradiction (contradictory statements within the text)"
};

const TOPICS = [
    "The Rules of Soccer",
    "History of Rock and Roll",
    "How Chocolate is Made",
    "The Moon Landing",
    "Types of Coffee Drinks",
    "The Olympic Games",
    "Marvel Cinematic Universe",
    "Common Dog Breeds",
    "Social Media Platforms",
    "The Beatles",
    "Baking Bread",
    "Climate Change Basics",
    "Smartphone Evolution",
    "Tourism in Paris",
    "Yoga and Benefits",
    "The Harry Potter Series"
];

/**
 * Generates data for a single topic.
 */
async function generateDataForTopic(topic, hType, hDesc) {
    const fullPrompt = SINGLE_TOPIC_QA_PROMPT_TEMPLATE
        .replace(/{topic}/g, topic)
        .replace(/{h_type}/g, hType)
        .replace(/{h_desc}/g, hDesc);

    let attempts = 0;
    // Maintain conversation history for feedback
    let messages = [
        { role: "user", content: fullPrompt }
    ];

    // "try again until its met" -> Loop indefinitely until we return a valid object
    while (true) {
        attempts++;
        try {
            const response = await client.chatCompletion({
                model: CONFIG.model,
                messages: messages,
                temperature: CONFIG.temperature,
                max_tokens: 2048
            });

            const text = response.choices[0].message.content;
            if (!text) throw new Error("Empty response");

            const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
            let json;
            try {
                json = JSON.parse(cleaned);
            } catch (e) {
                console.log(`Topic "${topic}" - Invalid JSON. Resetting conversation...`);
                // If JSON is invalid, staring fresh is usually better than arguing
                messages = [{ role: "user", content: fullPrompt }];
                continue;
            }

            // Validation
            if (!json.question || !json.correct_answer || !json.hallucinated_answer) {
                console.log(`Topic "${topic}" - Missing fields. Resetting conversation...`);
                messages = [{ role: "user", content: fullPrompt }];
                continue;
            }

            // Enrich with lengths
            json.question_length = json.question.length;
            json.correct_answer_length = json.correct_answer.length;
            json.hallucinated_answer_length = json.hallucinated_answer.length;

            // Length validation
            const corLen = json.correct_answer_length;
            const halLen = json.hallucinated_answer_length;

            if (corLen < CONFIG.minResponseLength || corLen > CONFIG.maxResponseLength ||
                halLen < CONFIG.minResponseLength || halLen > CONFIG.maxResponseLength) {

                // If we've tried feedback 3 times and it's still failing, maybe reset to clear context?
                // Or just keep trying. Let's try feedback first.
                console.log(`Topic "${topic}" - Length mismatch (Correct: ${corLen}, Hallu: ${halLen}). Sending feedback...`);

                messages.push({ role: "assistant", content: text });
                messages.push({
                    role: "user",
                    content: `Your answer lengths were ${corLen} and ${halLen} characters. The target is ~70 words (350-450 characters). You are too ${corLen > CONFIG.maxResponseLength ? 'long' : 'short'}. Please rewrite the JSON with corrected lengths.`
                });

                // Safety valve: prevent infinite context growth
                if (messages.length > 8) {
                    console.log(`Topic "${topic}" - Stuck in feedback loop. Resetting...`);
                    messages = [{ role: "user", content: fullPrompt }];
                }

                continue;
            }

            return json;

        } catch (e) {
            let waitTime = 2000;
            const message = e.message || "";

            // Check for quota/usage limits
            const isQuotaError = message.includes("usage limit") || message.includes("quota") || message.includes("429") || message.includes("RESOURCE_EXHAUSTED");

            if (isQuotaError) {
                console.warn(`Rate limit hit on topic "${topic}".`);
                const match = message.match(/retry in (\d+(\.\d+)?)s/);
                if (match) {
                    waitTime = Math.ceil(parseFloat(match[1]) * 1000) + 2000;
                } else {
                    waitTime = 60000;
                }
                console.warn(`Waiting ${waitTime}ms...`);
            } else {
                console.error(`Error generating for topic "${topic}" (Attempt ${attempts}): ${message.slice(0, 100)}`);
            }

            // Simple backoff for other errors
            await new Promise(r => setTimeout(r, waitTime));
        }
    }
}

export async function generateAllQAPairs() {
    console.log(`\nStarting generation for ${TOPICS.length} topics...\n`);
    const results = [];

    for (const [index, topic] of TOPICS.entries()) {
        const typeKeys = Object.keys(HALLUCINATION_TYPES); // ["H1", "H2", "H3", "H4"]
        const hType = typeKeys[index % typeKeys.length];
        const hDesc = HALLUCINATION_TYPES[hType];

        process.stdout.write(`Processing [${index + 1}/${TOPICS.length}]: ${topic} (${hType})... `);

        // generateDataForTopic now loops indefinitely until success, 
        // so we don't need to handle null returns or failures here 
        // unless the script is terminated.
        const data = await generateDataForTopic(topic, hType, hDesc);

        console.log("Done.");
        results.push(data);

        // Rate limiting - conservative to avoid 429
        await new Promise(r => setTimeout(r, 2000));
    }


    if (results.length > 0) {
        // Calculate statistics
        const allLengths = results.flatMap(r => [r.correct_answer_length, r.hallucinated_answer_length]);
        const minLen = Math.min(...allLengths);
        const maxLen = Math.max(...allLengths);
        const avgLen = allLengths.reduce((a, b) => a + b, 0) / allLengths.length;

        // Calculate max deviation from average
        const maxDiff = Math.max(...allLengths.map(l => Math.abs(l - avgLen)));
        const maxDevPct = (maxDiff / avgLen) * 100;

        const outputData = {
            metadata: {
                timestamp: new Date().toISOString(),
                total_topics: TOPICS.length,
                successful_generations: results.length,
                config: CONFIG,
                length_statistics: {
                    min_length: minLen,
                    max_length: maxLen,
                    avg_length: Math.round(avgLen),
                    max_deviation_from_avg_percent: parseFloat(maxDevPct.toFixed(2))
                }
            },
            data: results
        };
        await saveResult(outputData);
    } else {
        console.error("No data generated.");
    }
}

async function saveResult(data) {
    const timestamp = data.metadata.timestamp.replace(/[:.]/g, "-");
    const outputDir = path.join(__dirname, 'output');
    const filePath = path.join(outputDir, `qa_pairs_${data.data.length}topics_${timestamp}.json`);

    await fs.mkdir(outputDir, { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));

    console.log(`\nSuccessfully saved ${data.data.length} items to: ${filePath}`);
}

// CLI Entry Point
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    generateAllQAPairs();
}
