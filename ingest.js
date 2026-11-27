// ingest.js — run with:  npm run ingest
//
// Reads every page in data/pages, cuts each page into chunks, turns each
// chunk into numbers (an "embedding"), and saves everything in data/index.json.
// Run it again every time you add pages, fix page text, or change CHUNK_SIZE.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import config from "./config.js";
import { hasKey } from "./lib/env.js";
import { PAGES_DIR, SOURCES_PATH, INDEX_PATH } from "./lib/paths.js";
import { chunkPage } from "./lib/chunk.js";
import { embedChunks } from "./lib/gemini.js";
import { OFFLINE_EMBEDDER, OFFLINE_DIMENSIONS, offlineEmbed } from "./lib/offline.js";

// Nice names for sources, for example "piney-woods-and-its-story" -> "Piney Woods and Its Story (1922)".
const titles = fs.existsSync(SOURCES_PATH) ? JSON.parse(fs.readFileSync(SOURCES_PATH, "utf8")) : {};

// 1. Read the pages. A page file must be named like:  some-source_p014.txt
const chunks = [];
const skipped = [];
let pageCount = 0;

for (const file of fs.readdirSync(PAGES_DIR).sort()) {
  if (!file.endsWith(".txt")) continue;
  const match = file.match(/^(.+)_p(\d+)\.txt$/);
  if (!match) { skipped.push(file); continue; }

  const [, source, pageText] = match;
  const page = Number(pageText);
  const pieces = chunkPage(fs.readFileSync(path.join(PAGES_DIR, file), "utf8"), config.CHUNK_SIZE, config.CHUNK_OVERLAP);
  if (pieces.length) pageCount++;

  pieces.forEach((text, i) => {
    chunks.push({ id: `${source}_p${page}_c${i + 1}`, source, sourceTitle: titles[source] || source, page, text });
  });
}

if (skipped.length) {
  console.log(`Skipped ${skipped.length} file(s) with the wrong name: ${skipped.join(", ")}`);
  console.log("  A page file must be named like:  some-source_p014.txt\n");
}
if (!chunks.length) {
  console.log("No pages found in data/pages. Nothing to do.");
  process.exit(1);
}

// 2. Turn every chunk into numbers.
const embedder = hasKey() ? config.EMBED_MODEL : OFFLINE_EMBEDDER;
const dimensions = hasKey() ? config.EMBED_DIMENSIONS : OFFLINE_DIMENSIONS;
console.log(`${pageCount} pages -> ${chunks.length} chunks. Embedding with: ${embedder}`);
if (!hasKey()) console.log("  (No GEMINI_API_KEY found, so this is offline mode. See README.)");

// Chunks whose text has not changed keep their old numbers. This saves free-tier requests.
const fingerprint = (text) => crypto.createHash("sha1").update(`${embedder}|${dimensions}|${text}`).digest("hex");
const old = fs.existsSync(INDEX_PATH) ? JSON.parse(fs.readFileSync(INDEX_PATH, "utf8")) : { chunks: [] };
const known = new Map(old.chunks.filter((c) => c.hash).map((c) => [c.hash, c.vector]));

for (const chunk of chunks) {
  chunk.hash = fingerprint(chunk.text);
  if (known.has(chunk.hash)) chunk.vector = known.get(chunk.hash);
}
const todo = chunks.filter((c) => !c.vector);
console.log(`  ${chunks.length - todo.length} unchanged, ${todo.length} to embed.`);

if (todo.length) {
  const vectors = hasKey()
    ? await embedChunks(todo.map((c) => c.text), (done, total) => console.log(`  embedded ${done} of ${total}`))
    : todo.map((c) => offlineEmbed(c.text));
  todo.forEach((chunk, i) => { chunk.vector = vectors[i].map((v) => Number(v.toFixed(5))); });
}

// 3. Save.
const index = {
  createdAt: new Date().toISOString(),
  embedder, dimensions: chunks[0].vector.length,
  chunkSize: config.CHUNK_SIZE, chunkOverlap: config.CHUNK_OVERLAP,
  pageCount, chunks,
};
fs.writeFileSync(INDEX_PATH, JSON.stringify(index));
const average = Math.round(chunks.reduce((sum, c) => sum + c.text.length, 0) / chunks.length);
console.log(`Saved data/index.json: ${chunks.length} chunks, about ${average} characters each.`);
