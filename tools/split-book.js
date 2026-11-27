// tools/split-book.js — turns ONE long text file into one file per page.
//
// Use it like this:
//   node tools/split-book.js my-book.txt piney-woods-and-its-story
//
// The long file must have a marker line before each page, like this:
//   === page 14 ===
//   (the text of page 14)
//   === page 15 ===
//   (the text of page 15)

import fs from "node:fs";
import path from "node:path";
import { PAGES_DIR } from "../lib/paths.js";

const [bookFile, source] = process.argv.slice(2);
if (!bookFile || !/^[a-z0-9-]+$/.test(source || "")) {
  console.log("Use: node tools/split-book.js <book.txt> <source-name>");
  console.log("The source name may only use small letters, numbers and dashes.");
  process.exit(1);
}

const parts = fs.readFileSync(bookFile, "utf8").split(/^=== page (\d+) ===\s*$/im);
let written = 0;
for (let i = 1; i < parts.length; i += 2) {
  const page = String(Number(parts[i])).padStart(3, "0");
  const text = parts[i + 1].trim();
  if (!text) continue;
  fs.writeFileSync(path.join(PAGES_DIR, `${source}_p${page}.txt`), text + "\n");
  written++;
}
console.log(written ? `Wrote ${written} page files to data/pages.` : 'No "=== page N ===" markers found.');
if (written) console.log(`Now add "${source}" to data/sources.json and run: npm run ingest`);
