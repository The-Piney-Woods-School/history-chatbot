// app.js — the chat page. It sends the question to our server and draws the reply.
// Nothing here talks to Gemini. Only the server does, so the key stays secret.

const el = (id) => document.getElementById(id);
const messages = el("messages");

function addBubble(kind, text) {
  const bubble = document.createElement("div");
  bubble.className = "bubble " + kind;
  bubble.textContent = text;
  messages.appendChild(bubble);
  bubble.scrollIntoView({ block: "nearest" });
  return bubble;
}

// Turn "…in 1909 [1]." into text plus a small tag that names the page.
function fillAnswer(bubble, answer, sources) {
  bubble.textContent = "";
  const parts = answer.split(/(\[\d+(?:\s*,\s*\d+)*\])/g);
  for (const part of parts) {
    const match = part.match(/^\[(.+)\]$/);
    if (!match) { bubble.append(part); continue; }
    // Two chunks from the same page get one tag, not two.
    const shown = new Set();
    for (const n of match[1].split(",").map((x) => Number(x.trim()))) {
      const source = sources.find((s) => s.n === n);
      const label = source && `${source.title}, p. ${source.page}`;
      if (!source || shown.has(label)) continue;
      shown.add(label);
      const tag = document.createElement("span");
      tag.className = "cite";
      tag.textContent = label;
      bubble.append(tag);
    }
  }
}

function showSources(sources) {
  const box = el("sources");
  box.textContent = "";
  if (!sources.length) {
    box.innerHTML = '<p class="muted">No page was close enough to this question.</p>';
    return;
  }
  // Cited sources first.
  for (const s of [...sources].sort((a, b) => Number(b.cited) - Number(a.cited))) {
    const item = document.createElement("div");
    item.className = "source" + (s.cited ? "" : " unused");
    const where = document.createElement("div");
    where.className = "where";
    where.textContent = `${s.title}, p. ${s.page} `;
    const match = document.createElement("span");
    match.className = "match";
    match.textContent = `· match ${s.score}` + (s.cited ? "" : " · read but not cited");
    where.appendChild(match);
    const text = document.createElement("p");
    text.textContent = s.text.length > 320 ? s.text.slice(0, 320) + "…" : s.text;
    item.append(where, text);
    box.appendChild(item);
  }
}

async function ask(question) {
  addBubble("user", question);
  const bubble = addBubble("bot thinking", "Looking through the pages…");
  el("send").disabled = true;

  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const data = await response.json();

    if (!response.ok) {
      bubble.className = "bubble error";
      bubble.textContent = data.error || "Something went wrong.";
    } else if (data.refused) {
      bubble.className = "bubble bot refused";
      bubble.textContent = data.answer;
      showSources(data.reason === "no_page_found" ? [] : data.sources);
    } else {
      bubble.className = "bubble bot";
      fillAnswer(bubble, data.answer, data.sources);
      showSources(data.sources);
    }
  } catch {
    bubble.className = "bubble error";
    bubble.textContent = "Could not reach the server. Is it still running?";
  }
  el("send").disabled = false;
  el("question").focus();
}

el("form").addEventListener("submit", (event) => {
  event.preventDefault();
  const question = el("question").value.trim();
  if (!question || el("send").disabled) return;
  el("question").value = "";
  ask(question);
});

// On load, ask the server what state the chatbot is in.
fetch("/api/status")
  .then((r) => r.json())
  .then((status) => {
    if (status.message) {
      el("banner").textContent = status.message;
      el("banner").classList.toggle("error", !status.ok);
      el("banner").hidden = false;
    }
    if (status.pages) el("page-count").textContent = status.pages;
    if (status.sources?.length) el("source-list").textContent = status.sources.join(", ");
  })
  .catch(() => {});
