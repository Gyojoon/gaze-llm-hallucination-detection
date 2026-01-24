import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";
import path from "path";
import dotenv from "dotenv";
import fs from "fs/promises";
import { SINGLE_TOPIC_QA_PROMPT_TEMPLATE } from "./prompt.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const CONFIG = {
    model: "gemini-3-flash",
    temperature: 0,
    targetLength: 400,
    lengthDeviation: 0.15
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
    "The Harry Potter Series",
    "Recycling Fundamentals",
    "Video Game History"
];

/**
 * Generates data for a single topic.
 */
async function generateDataForTopic(topic) {
    const fullPrompt = SINGLE_TOPIC_QA_PROMPT_TEMPLATE.replace(/{topic}/g, topic);

    let attempts = 0;
    const MAX_ATTEMPTS = 3;

    while (attempts < MAX_ATTEMPTS) {
        attempts++;
        try {
            const response = await ai.models.generateContent({
                model: CONFIG.model,
                contents: fullPrompt,
                config: { temperature: CONFIG.temperature },
            });

            const text = response.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) throw new Error("Empty response");

            const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
            const json = JSON.parse(cleaned);

            // Basic validation
            if (json.question && json.correct_answer && json.hallucinated_answer && json.hallucinated_span && json.hallucination_type) {
                if (isLengthValid(json.correct_answer) && isLengthValid(json.hallucinated_answer)) {
                    return json;
                } else {
                    console.warn(`Length check failed (Correct: ${json.correct_answer.length}, Hallu: ${json.hallucinated_answer.length}). Retrying...`);
                }
            }
        } catch (e) {
            let waitTime = 2000;
            const message = e.message || "";

            // Check for rate limit 429
            if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
                console.warn(`Rate limit hit on topic "${topic}".`);
                const match = message.match(/retry in (\d+(\.\d+)?)s/);
                if (match) {
                    const seconds = parseFloat(match[1]);
                    waitTime = Math.ceil(seconds * 1000) + 2000; // Wait requested time + 2s buffer
                    console.warn(`Waiting ${waitTime}ms before retrying...`);
                } else {
                    waitTime = 60000; // Default to 60s if we can't parse it
                    console.warn(`Waiting 60s (default) before retrying...`);
                }
            } else {
                console.error(`Error generating for topic "${topic}" (Attempt ${attempts}):`, message.slice(0, 100) + "...");
            }

            await new Promise(r => setTimeout(r, waitTime));
        }
    }
    return null;
}

export async function generateAllQAPairs() {
    console.log("Starting generation with configuration:");
    console.log(JSON.stringify(CONFIG, null, 2));

    const results = [];
    console.log(`\nGenerating for ${TOPICS.length} topics...`);

    for (const [index, topic] of TOPICS.entries()) {
        process.stdout.write(`Processing [${index + 1}/${TOPICS.length}]: ${topic}... `);
        const data = await generateDataForTopic(topic);

        if (data) {
            console.log("Done.");
            results.push(data);
        } else {
            console.log("Failed.");
        }

        // Rate limiting - conservative to avoid 429
        await new Promise(r => setTimeout(r, 10000));
    }

    if (results.length > 0) {
        const outputData = {
            metadata: {
                timestamp: new Date().toISOString(),
                total_topics: TOPICS.length,
                successful_generations: results.length,
                config: CONFIG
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


function isLengthValid(text) {
    if (!text) return false;
    const len = text.length;
    const min = CONFIG.targetLength * (1 - CONFIG.lengthDeviation);
    const max = CONFIG.targetLength * (1 + CONFIG.lengthDeviation);
    return len >= min && len <= max;
}

// CLI Entry Point
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    generateAllQAPairs();
}
