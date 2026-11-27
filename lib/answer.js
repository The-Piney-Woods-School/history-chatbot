// lib/answer.js — the whole pipeline for one question.
//
//   question -> numbers -> closest chunks -> model reads them -> checked answer
//
// The last step matters most. We do not trust the model to follow the
// citation rule. We CHECK it, in code, before anything reaches a visitor.

import fs from "node:fs";
import config from "../config.js";
import { hasKey } from "./env.js";
import { PROMPT_PATH } from "./paths.js";
import { search } from "./store.js";
import { embedQuestion, generate } from "./gemini.js";
import { OFFLINE_EMBEDDER, OFFLINE_MIN_SCORE, offlineEmbed, offlineAnswer } from "./offline.js";

export const REFUSAL = "I could not find a page in the archive that answers this. No page, no answer.";

// Which mode are we in? It depends on how the index was built and whether there is a key.
export function describeMode(index) {
  if (!index) return { ok: false, mode: "none", message: 'There is no index yet. Run "npm run ingest".' };
  const offlineIndex = index.embedder === OFFLINE_EMBEDDER;
  if (!offlineIndex && !hasKey()) {
    return { ok: false, mode: "none", message: "This index was built with Gemini, but there is no GEMINI_API_KEY to read questions with." };
  }
  if (offlineIndex && hasKey()) {
    return { ok: true, mode: "mixed", message: 'A key is set, but the index was built in offline mode. Run "npm run ingest" to rebuild it with Gemini.' };
  }
  return offlineIndex
    ? { ok: true, mode: "offline", message: "Offline mode: no Gemini key. Showing the closest sentence only." }
    : { ok: true, mode: "gemini", message: "" };
}

function buildMessage(hits, question) {
  const sources = hits
    .map((hit, i) => `[${i + 1}] ${hit.sourceTitle}, page ${hit.page}\n"""\n${hit.text}\n"""`)
    .join("\n\n");
  return `SOURCES\n${sources}\n\nQUESTION\n${question}`;
}

// Find every [1], [2], [1, 3] in the answer.
function citedNumbers(text) {
  const found = new Set();
  for (const match of text.matchAll(/\[(\d+(?:\s*,\s*\d+)*)\]/g)) {
    for (const n of match[1].split(",")) found.add(Number(n.trim()));
  }
  return [...found];
}

export async function answerQuestion(question, index) {
  const offlineIndex = index.embedder === OFFLINE_EMBEDDER;

  // 1. Turn the question into numbers, the same way the chunks were.
  const questionVector = offlineIndex ? offlineEmbed(question) : await embedQuestion(question);

  // 2. Find the closest chunks.
  const hits = search(index, questionVector, config.TOP_K);
  const sources = hits.map((hit, i) => ({
    n: i + 1, title: hit.sourceTitle, page: hit.page, text: hit.text,
    score: Number(hit.score.toFixed(3)), cited: false,
  }));
  const result = { answer: REFUSAL, refused: true, reason: "", sources, rawAnswer: "", warnings: [] };

  // 3. If nothing is close enough, stop. Do not even ask the model.
  const minScore = offlineIndex ? OFFLINE_MIN_SCORE : config.MIN_SCORE;
  if (!hits.length || hits[0].score < minScore) {
    result.reason = "no_page_found";
    return result;
  }

  // 4. Let the model read the chunks and write an answer.
  const raw = hasKey()
    ? await generate(fs.readFileSync(PROMPT_PATH, "utf8"), buildMessage(hits, question))
    : offlineAnswer(hits, question);
  result.rawAnswer = raw;

  // 5. Check the answer before trusting it.
  if (!raw || raw.includes("NO_ANSWER")) {
    result.reason = "model_declined";
    return result;
  }

  const cited = citedNumbers(raw);
  const real = cited.filter((n) => n >= 1 && n <= sources.length);
  const invented = cited.filter((n) => !real.includes(n));
  if (invented.length) result.warnings.push(`invented_citation: ${invented.join(", ")}`);
  for (const n of real) sources[n - 1].cited = true;

  if (!real.length) {
    result.warnings.push("uncited_answer");
    if (!config.SHOW_UNCITED_ANSWERS) {
      result.reason = "uncited_answer";
      return result;
    }
  }

  // Remove citations that point to sources that do not exist.
  let answer = raw;
  for (const n of invented) answer = answer.replaceAll(new RegExp(`\\[\\s*${n}\\s*\\]`, "g"), "");

  result.answer = answer.replace(/\s+([.,;:!?])/g, "$1").trim();
  result.refused = false;
  return result;
}
