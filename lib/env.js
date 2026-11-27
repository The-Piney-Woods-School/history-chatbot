// lib/env.js — loads a local .env file if there is one.
// In Codespaces and on Render the key arrives as a secret, so no file is needed.
import path from "node:path";
import { ROOT } from "./paths.js";

try {
  process.loadEnvFile(path.join(ROOT, ".env"));
} catch {
  // No .env file. That is fine.
}

export const hasKey = () => Boolean(process.env.GEMINI_API_KEY);
