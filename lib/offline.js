// lib/offline.js — what the chatbot does when there is NO Gemini key.
//
// Offline mode exists so the app runs on day one, before the key is set up.
// It is much weaker than the real thing, on purpose:
//   - Its "embedding" only counts which words appear. It has no idea that
//     "founded" and "started" mean nearly the same thing. Gemini does.
//   - It cannot write an answer. It only shows the closest passage.
// Comparing offline mode with Gemini mode is a good way to SEE what a
// pretrained model adds.

export const OFFLINE_EMBEDDER = "offline-word-count";
export const OFFLINE_MIN_SCORE = 0.22;
export const OFFLINE_DIMENSIONS = 2048;
const DIMENSIONS = OFFLINE_DIMENSIONS;

const STOP_WORDS = new Set(
  ("a an and are as at be but by did do does for from had has have he her his how i in is it its of on or " +
   "she that the their them they this to was we were what when where which who whom why will with you your").split(" ")
);

function words(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w));
}

// Turn a word into a position in the list, the same way every time.
function bucket(word) {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) {
    h ^= word.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % DIMENSIONS;
}

export function offlineEmbed(text) {
  const vector = new Array(DIMENSIONS).fill(0);
  for (const w of words(text)) vector[bucket(w)] += 1;
  return vector.map((count) => (count ? 1 + Math.log(count) : 0));
}

// No model to write an answer, so quote the sentence that shares the most
// words with the question.
export function offlineAnswer(hits, question) {
  const asked = new Set(words(question));
  const sentences = hits[0].text.split(/(?<=[.!?])\s+|\n+/).filter((s) => s.trim().length > 20);
  const shared = (sentence) => words(sentence).filter((w) => asked.has(w)).length;
  const best = sentences.sort((a, b) => shared(b) - shared(a))[0] || hits[0].text.slice(0, 200);
  return `Offline mode: no AI model is connected, so I can only show the closest sentence. "${best.trim()}" [1]`;
}
