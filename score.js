// score.js — run with:  npm run score
//
// Asks the chatbot every question in eval/questions.csv and saves what
// happened in a new results file. This is your TEST SET. It plays the same
// role as the farm team's held-out photos.
//
// The script fills in the facts it can check by itself (was the right page
// retrieved? was it cited? did the bot refuse?). YOU fill in the "verdict"
// column by reading each answer.

import fs from "node:fs";
import path from "node:path";
import config from "./config.js";
import { QUESTIONS_PATH, EVAL_DIR } from "./lib/paths.js";
import { loadIndex } from "./lib/store.js";
import { parseCsv, toCsv } from "./lib/csv.js";
import { answerQuestion, describeMode } from "./lib/answer.js";

const index = loadIndex();
const mode = describeMode(index);
if (!mode.ok) { console.log(mode.message); process.exit(1); }

const questions = parseCsv(fs.readFileSync(QUESTIONS_PATH, "utf8")).filter((q) => q.question);
console.log(`Scoring ${questions.length} questions in ${mode.mode} mode...\n`);

// "12" -> [12]   "12-14" -> [12,13,14]   "none" -> []
function expectedPages(text) {
  const range = text.match(/^(\d+)\s*-\s*(\d+)$/);
  if (range) return Array.from({ length: range[2] - range[1] + 1 }, (_, i) => Number(range[1]) + i);
  return /^\d+$/.test(text) ? [Number(text)] : [];
}

const rows = [];
for (const q of questions) {
  const expected = expectedPages(q.expected_page || "");
  const shouldRefuse = expected.length === 0;
  let result;
  try {
    result = await answerQuestion(q.question, index);
  } catch (error) {
    result = { answer: `ERROR: ${error.message}`, refused: true, reason: "error", sources: [], warnings: ["error"] };
  }

  const retrieved = result.sources.map((s) => s.page);
  const cited = result.sources.filter((s) => s.cited).map((s) => s.page);
  const hit = (pages) => (shouldRefuse ? "n/a" : expected.some((p) => pages.includes(p)) ? "yes" : "no");

  rows.push({
    id: q.id,
    question: q.question,
    expected_answer: q.expected_answer,
    expected_page: q.expected_page,
    retrieved_pages: retrieved.join(" "),
    right_page_retrieved: hit(retrieved),
    cited_pages: cited.join(" "),
    right_page_cited: hit(cited),
    refused: result.refused ? "yes" : "no",
    should_refuse: shouldRefuse ? "yes" : "no",
    reason: result.reason,
    warnings: result.warnings.join("; "),
    answer: result.answer,
    verdict: "",   // YOU fill this in: correct / wrong page / bad answer / wrongly refused / should have refused / invented citation
    notes: "",
  });
  console.log(`${String(q.id).padStart(3)}  retrieved:${rows.at(-1).right_page_retrieved.padEnd(4)} refused:${rows.at(-1).refused.padEnd(4)} ${q.question.slice(0, 60)}`);

  if (mode.mode !== "offline") await new Promise((r) => setTimeout(r, 4000));   // stay under the free tier's speed limit
}

// Save this run, and add one line to the run log so runs can be compared.
const stamp = new Date().toISOString().slice(0, 16).replace("T", "-").replace(":", "");
const file = `results-${stamp}.csv`;
fs.writeFileSync(path.join(EVAL_DIR, file), toCsv(rows));

const answerable = rows.filter((r) => r.should_refuse === "no");
const summary = {
  run: stamp, mode: mode.mode,
  chunk_size: index.chunkSize, chunk_overlap: index.chunkOverlap, top_k: config.TOP_K, min_score: config.MIN_SCORE,
  chat_model: mode.mode === "offline" ? "none" : config.CHAT_MODEL,
  questions: rows.length,
  right_page_retrieved: `${answerable.filter((r) => r.right_page_retrieved === "yes").length} of ${answerable.length}`,
  right_page_cited: `${answerable.filter((r) => r.right_page_cited === "yes").length} of ${answerable.length}`,
  correct_refusals: `${rows.filter((r) => r.should_refuse === "yes" && r.refused === "yes").length} of ${rows.length - answerable.length}`,
  wrong_refusals: answerable.filter((r) => r.refused === "yes").length,
  with_warnings: rows.filter((r) => r.warnings).length,
  correct_by_hand: "",   // YOU fill this in after reading the answers
  what_changed: "",      // YOU fill this in: the one thing you changed before this run
  results_file: file,
};
const logPath = path.join(EVAL_DIR, "run-log.csv");
const line = toCsv([summary]);
fs.appendFileSync(logPath, fs.existsSync(logPath) ? line.split("\n").slice(1).join("\n") : line);

console.log(`\nRight page retrieved: ${summary.right_page_retrieved}`);
console.log(`Right page cited:     ${summary.right_page_cited}`);
console.log(`Correct refusals:     ${summary.correct_refusals}`);
console.log(`Wrong refusals:       ${summary.wrong_refusals}`);
console.log(`\nSaved eval/${file}. Open it, read every answer, and fill in the verdict column.`);
console.log("One line was added to eval/run-log.csv. Fill in correct_by_hand and what_changed there.");
