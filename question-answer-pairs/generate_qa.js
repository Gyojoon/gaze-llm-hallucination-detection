import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";
import path from "path";
import dotenv from "dotenv";
import fs from "fs/promises";
import { HALLUCINATION_PROMPT_TEMPLATE } from "./prompt.js";
import { SAMPLE_TEXT } from "./sample_data.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const ai = new GoogleGenAI({
    // Ensure GOOGLE_GENAI_API_KEY is set in your environment variables
    apiKey: process.env.GOOGLE_GENAI_API_KEY,
});

/**
 * Generates controlled hallucinations for a given source text.
 */
export async function generateHallucinations({ sourceText, temperature, model, targetWordCount = 100 }) {
    try {
        const sourceParagraphs = sourceText.split(/\n\s*\n/).filter(p => p.trim().length > 0);
        const numParagraphs = sourceParagraphs.length;

        const fullPrompt = HALLUCINATION_PROMPT_TEMPLATE
            .replace(/{numParagraphs}/g, numParagraphs)
            .replace(/{targetWordCount}/g, targetWordCount)
            .replace("{temperatureSetting}", getTemperatureDescription(temperature))
            .replace("{sourceText}", sourceText);

        log(`Generating with ${model} for ${numParagraphs} paragraphs. Target: ${targetWordCount} words...`);

        const response = await ai.models.generateContent({
            model,
            contents: fullPrompt,
            config: { temperature },
        });

        const responseText = extractResponseText(response);
        if (!responseText) throw new Error("No text found in response");

        const parsedResults = parseHallucinationOutput(responseText, sourceParagraphs);
        validateHallucinations(parsedResults, targetWordCount);

        const outputData = {
            metadata: { model, temperature, targetWordCount, timestamp: new Date().toISOString(), numParagraphs },
            results: parsedResults
        };

        await saveResult(outputData);
        return outputData;

    } catch (error) {
        console.error("Error generating hallucinations:", error);
    }
}

function getTemperatureDescription(temp) {
    return temp === 0 ? "Temperature = 0: Deterministic generation"
        : "Standard temperature (default): Normal generation";
}

function extractResponseText(response) {
    return response.candidates?.[0]?.content?.parts?.[0]?.text;
}

function parseHallucinationOutput(responseText, sourceParagraphs) {
    return responseText.split(/PARAGRAPH \d+:/i).slice(1)
        .map((chunk, index) => {
            if (index >= sourceParagraphs.length) return null;

            const typeMatch = chunk.match(/HALLUCINATION TYPE:\s*(H[1-4])/i);
            const content = chunk.replace(/HALLUCINATION TYPE:.*(\r?\n)?/i, "").trim();

            return {
                paragraphId: index + 1,
                originalText: sourceParagraphs[index],
                hallucinatedText: content,
                hallucinationType: typeMatch ? typeMatch[1].toUpperCase() : "UNKNOWN"
            };
        }).filter(Boolean);
}

function validateHallucinations(results, targetWordCount) {
    log(`\n--- Validating Constraints (Target: ${targetWordCount} words ± 10%) ---`);
    results.forEach(({ paragraphId, hallucinationType, originalText, hallucinatedText }) => {
        const originalWords = countWords(originalText);
        const hallucinatedWords = countWords(hallucinatedText);
        const [min, max] = [targetWordCount * 0.9, targetWordCount * 1.1];
        const isValid = hallucinatedWords >= min && hallucinatedWords <= max;

        log(`P${paragraphId} [${hallucinationType}]: ${originalWords} (orig) -> ${hallucinatedWords} words. ${isValid ? "PASS" : "FAIL"} (${Math.round(min)}-${Math.round(max)})`);
    });
    log("------------------------------\n");
}

function countWords(text) {
    return text.trim().split(/\s+/).length;
}

async function saveResult(data) {
    const timestamp = data.metadata.timestamp.replace(/[:.]/g, "-");
    const outputDir = path.join(__dirname, 'output');
    const filePath = path.join(outputDir, `hallucinations_${timestamp}.json`);

    await fs.mkdir(outputDir, { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
    log(`Saved: ${filePath}`);
}

function log(message) {
    process.stdout.write(message + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    generateHallucinations({
        sourceText: SAMPLE_TEXT,
        temperature: 0.7,
        model: "gemini-2.5-flash",
        targetWordCount: 100,
    });
}
