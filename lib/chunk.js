// lib/chunk.js — cuts the text of ONE page into overlapping chunks.
//
// A chunk never crosses a page boundary. That is what lets every answer
// point to exactly one page.

export function chunkPage(text, size, overlap) {
  const clean = text.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (!clean) return [];
  if (clean.length <= size) return [clean];

  const safeOverlap = Math.min(overlap, Math.floor(size / 2));
  const chunks = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);

    // Try not to cut in the middle of a sentence.
    if (end < clean.length) {
      const piece = clean.slice(start, end);
      const lastBreak = Math.max(piece.lastIndexOf("\n"), piece.lastIndexOf(". "));
      if (lastBreak > size * 0.5) end = start + lastBreak + 1;
    }

    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;

    // Step back a little so neighboring chunks share some text (the overlap),
    // then move forward to the start of a word so no chunk begins mid-word.
    start = end - safeOverlap;
    const nextSpace = clean.slice(start, end).search(/\s/);
    if (nextSpace > 0) start += nextSpace + 1;
  }
  return chunks;
}
