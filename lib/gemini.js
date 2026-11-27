// lib/gemini.js — the only file that talks to Google's Gemini models.
//
// Two different jobs, two different models:
//   embed...()  turns text into a list of numbers that captures its meaning.
//   generate()  writes an answer from the passages we hand it.
//
// These are plain web requests. Nothing here is specific to Node; any
// program that can send a web request could do the same thing.

import config from "../config.js";
import "./env.js";

const BASE = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class GeminiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function post(path, body) {
  if (!process.env.GEMINI_API_KEY) throw new GeminiError(0, "There is no GEMINI_API_KEY.");

  // The free tier limits how fast we may ask. If Google says "slow down" (429)
  // or "busy" (503), wait and try again, up to three times.
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${BASE}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify(body),
    });
    if (response.ok) return response.json();

    const detail = await response.json().catch(() => ({}));
    const message = detail?.error?.message || `Gemini answered with status ${response.status}`;
    const canRetry = (response.status === 429 || response.status === 503) && attempt < 3;
    if (!canRetry) throw new GeminiError(response.status, message);
    console.log(`  Gemini says wait (${response.status}). Trying again in 20 seconds...`);
    await sleep(20000);
  }
}

const embedRequest = (text, taskType) => ({
  model: `models/${config.EMBED_MODEL}`,
  content: { parts: [{ text }] },
  taskType,
  outputDimensionality: config.EMBED_DIMENSIONS,
});

// Embed the question a visitor typed.
export async function embedQuestion(text) {
  const data = await post(`models/${config.EMBED_MODEL}:embedContent`, embedRequest(text, "RETRIEVAL_QUERY"));
  return data.embedding.values;
}

// Embed many chunks. Sends them in groups and pauses between groups so the
// free tier's per-minute limit is not hit. Calls onProgress(done, total).
export async function embedChunks(texts, onProgress = () => {}) {
  const vectors = [];
  const GROUP = 20;
  let useBatch = true;

  for (let i = 0; i < texts.length; i += GROUP) {
    const group = texts.slice(i, i + GROUP);
    if (useBatch) {
      try {
        const data = await post(`models/${config.EMBED_MODEL}:batchEmbedContents`, {
          requests: group.map((text) => embedRequest(text, "RETRIEVAL_DOCUMENT")),
        });
        vectors.push(...data.embeddings.map((e) => e.values));
      } catch (error) {
        // Some models do not accept groups. Fall back to one at a time.
        if (error.status !== 400 && error.status !== 404) throw error;
        useBatch = false;
      }
    }
    if (!useBatch) {
      for (const text of group) {
        const data = await post(`models/${config.EMBED_MODEL}:embedContent`, embedRequest(text, "RETRIEVAL_DOCUMENT"));
        vectors.push(data.embedding.values);
        await sleep(700);
      }
    }
    onProgress(Math.min(i + GROUP, texts.length), texts.length);
    if (i + GROUP < texts.length) await sleep(4000);
  }
  return vectors;
}

// Ask the chat model to write an answer.
export async function generate(systemPrompt, userMessage) {
  const data = await post(`models/${config.CHAT_MODEL}:generateContent`, {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: userMessage }] }],
    generationConfig: { temperature: config.TEMPERATURE },
  });
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts.filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
}
