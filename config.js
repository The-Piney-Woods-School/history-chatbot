// config.js — every setting you are allowed to experiment with, in one place.
//
// The rule for experiments: change ONE setting, run the test again, write down
// what happened to the score. If you change two things at once you will not
// know which one helped.

export default {
  // ---- Chunking (used by: npm run ingest) --------------------------------
  // A chunk is a piece of one page. Smaller chunks are more precise but can
  // lose context. Bigger chunks keep context but can bury the answer.
  CHUNK_SIZE: 900,       // characters per chunk
  CHUNK_OVERLAP: 150,    // characters repeated between neighboring chunks

  // ---- Retrieval (used every time someone asks a question) ---------------
  TOP_K: 4,              // how many chunks the model gets to read
  MIN_SCORE: 0.55,       // if the best chunk scores below this, refuse without asking the model

  // ---- The models --------------------------------------------------------
  // If you change EMBED_MODEL or EMBED_DIMENSIONS you must run "npm run ingest" again.
  CHAT_MODEL: "gemini-flash-lite-latest",
  EMBED_MODEL: "gemini-embedding-001",
  EMBED_DIMENSIONS: 768,
  TEMPERATURE: 0.2,      // 0 = most predictable, 1 = most creative

  // ---- The "no page, no answer" rule -------------------------------------
  // false = an answer with no valid citation is never shown to visitors.
  SHOW_UNCITED_ANSWERS: false,

  // ---- Protection for a public website -----------------------------------
  MAX_QUESTION_LENGTH: 300,   // characters
  QUESTIONS_PER_MINUTE: 8,    // per visitor
  QUESTIONS_PER_DAY: 400,     // for the whole site, to stay inside the free tier
};
