// lib/paths.js — where things live on disk.
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PAGES_DIR = path.join(ROOT, "data", "pages");
export const SOURCES_PATH = path.join(ROOT, "data", "sources.json");
export const INDEX_PATH = path.join(ROOT, "data", "index.json");
export const PROMPT_PATH = path.join(ROOT, "prompt.txt");
export const QUESTIONS_PATH = path.join(ROOT, "eval", "questions.csv");
export const EVAL_DIR = path.join(ROOT, "eval");
export const PUBLIC_DIR = path.join(ROOT, "public");
