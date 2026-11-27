// check.js — run with:  npm run check
// Tests the Gemini key and both models, and says plainly what is wrong.

import config from "./config.js";
import { hasKey } from "./lib/env.js";
import { embedQuestion, generate } from "./lib/gemini.js";

console.log(`Node ${process.version}`);
if (!hasKey()) {
  console.log("No GEMINI_API_KEY found. The app will run in offline mode.");
  console.log("Ask your teacher to add the key as a Codespaces secret, then rebuild the codespace.");
  process.exit(0);
}
console.log("Key found. Testing the two models...");

async function test(name, work) {
  try {
    console.log(`  OK    ${name}: ${await work()}`);
    return true;
  } catch (error) {
    console.log(`  FAIL  ${name}: (${error.status}) ${error.message}`);
    if (error.status === 429) console.log("        The free limit is used up for now, or this model is not in the free tier.");
    if (error.status === 400 || error.status === 403) console.log("        The key is not valid, or it is not allowed to use this model.");
    if (error.status === 404) console.log("        This model name does not exist. Check the name in config.js.");
    if (error.status === 402) console.log("        This key belongs to a paid project with no credit left. Use a free-tier key.");
    return false;
  }
}

const a = await test(`embeddings (${config.EMBED_MODEL})`, async () => `${(await embedQuestion("hello")).length} numbers`);
const b = await test(`chat (${config.CHAT_MODEL})`, async () => JSON.stringify(await generate("Reply with exactly: OK", "hello")));
console.log(a && b ? '\nEverything works. Run "npm run ingest" next.' : "\nFix the problem above, then run this check again.");
process.exit(a && b ? 0 : 1);
