// lib/csv.js — reads and writes simple spreadsheet (CSV) files.

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }

  const [header, ...body] = rows.filter((r) => r.some((value) => value.trim()));
  return body.map((r) => Object.fromEntries(header.map((name, i) => [name.trim(), (r[i] || "").trim()])));
}

const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export function toCsv(rows) {
  const header = Object.keys(rows[0]);
  return [header.join(","), ...rows.map((r) => header.map((name) => quote(r[name])).join(","))].join("\n") + "\n";
}
