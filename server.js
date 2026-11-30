// server.js — run with:  npm start
//
// Serves the chat page and answers questions. The real work happens in
// lib/answer.js. This file handles the web part and protects the site.

import express from "express";
import fs from "node:fs";
import config from "./config.js";
import "./lib/env.js";
import { PUBLIC_DIR, INDEX_PATH } from "./lib/paths.js";
import { loadIndex } from "./lib/store.js";
import { answerQuestion, describeMode } from "./lib/answer.js";

const app = express();
app.set("trust proxy", 1);                 // so we see the visitor's address behind Render
app.use(express.json({ limit: "4kb" }));   // a question is small; refuse anything huge

// Load the index, and load it again whenever "npm run ingest" has rewritten it.
let index = null, indexTime = 0;
function currentIndex() {
  const time = fs.existsSync(INDEX_PATH) ? fs.statSync(INDEX_PATH).mtimeMs : 0;
  if (time !== indexTime) { index = loadIndex(); indexTime = time; }
  return index;
}

// ---- Protection: limit how often people can ask ---------------------------
const recent = new Map();   // visitor address -> times of their recent questions
let today = "", askedToday = 0;

function overLimit(address) {
  const now = Date.now();
  const day = new Date().toISOString().slice(0, 10);
  if (day !== today) { today = day; askedToday = 0; }
  if (askedToday >= config.QUESTIONS_PER_DAY) return "The chatbot has answered its limit of questions for today. Please come back tomorrow.";

  const times = (recent.get(address) || []).filter((t) => now - t < 60000);
  if (times.length >= config.QUESTIONS_PER_MINUTE) return "That is a lot of questions. Please wait a minute and try again.";
  times.push(now);
  recent.set(address, times);
  askedToday++;
  return null;
}

// ---- The page asks this to learn what state the chatbot is in --------------
app.get("/api/status", (req, res) => {
  const idx = currentIndex();
  const mode = describeMode(idx);
  const sources = idx ? [...new Set(idx.chunks.map((c) => c.sourceTitle))] : [];
  res.json({ ...mode, pages: idx?.pageCount || 0, chunks: idx?.chunks.length || 0, sources });
});

// ---- A visitor asks a question ---------------------------------------------
app.post("/api/ask", async (req, res) => {
  const question = typeof req.body?.question === "string" ? req.body.question.trim() : "";
  if (!question) return res.status(400).json({ error: "Please type a question." });
  if (question.length > config.MAX_QUESTION_LENGTH) {
    return res.status(400).json({ error: `Please keep your question under ${config.MAX_QUESTION_LENGTH} characters.` });
  }

  const idx = currentIndex();
  const mode = describeMode(idx);
  if (!mode.ok) return res.status(503).json({ error: mode.message });

  const limitMessage = overLimit(req.ip);
  if (limitMessage) return res.status(429).json({ error: limitMessage });

  try {
    const result = await answerQuestion(question, idx);
    res.json({ answer: result.answer, refused: result.refused, reason: result.reason, sources: result.sources, warnings: result.warnings });
  } catch (error) {
    console.error("Question failed:", error.status || "", error.message);
    const keyProblem = [400, 401, 402, 403].includes(error.status);
    if (keyProblem) console.error('The Gemini key was refused. Run "npm run check" to see why.');
    const message = error.status === 429
      ? "The chatbot has reached the free limit for now. Please try again later."
      : keyProblem
        ? "The AI model refused our key, so I cannot answer right now. (Builders: run npm run check.)"
        : "Something went wrong while answering. Please try again.";
    res.status(502).json({ error: message });
  }
});

app.use(express.static(PUBLIC_DIR));

const port = process.env.PORT || 3000;
const server = app.listen(port, () => {
  const mode = describeMode(currentIndex());
  console.log(`History Chatbot is running. Open http://localhost:${port}`);
  console.log(`Mode: ${mode.mode}${mode.message ? " — " + mode.message : ""}`);
});

// If the app is started twice, say so plainly and stop the second copy.
server.on("error", (error) => {
  if (error.code !== "EADDRINUSE") throw error;
  console.log("History Chatbot is already running, so there is nothing to start.");
  console.log("To see it, open the Ports tab and click the globe icon. To restart, press Ctrl + C in the terminal that is running it, then type: npm start");
  process.exit(0);
});
