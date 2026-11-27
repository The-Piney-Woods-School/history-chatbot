// lib/store.js — the "database". It is one JSON file and one math function.

import fs from "node:fs";
import { INDEX_PATH } from "./paths.js";

export function loadIndex() {
  if (!fs.existsSync(INDEX_PATH)) return null;
  return JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
}

// Cosine similarity: how closely two lists of numbers point the same way.
// 1 = same direction (same meaning), 0 = unrelated.
export function cosine(a, b) {
  let dot = 0, lenA = 0, lenB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    lenA += a[i] * a[i];
    lenB += b[i] * b[i];
  }
  return lenA && lenB ? dot / Math.sqrt(lenA * lenB) : 0;
}

// Score every chunk against the question and keep the best few.
export function search(index, questionVector, topK) {
  return index.chunks
    .map((chunk) => ({ ...chunk, score: cosine(questionVector, chunk.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
