# The class book

**Piney Woods and Its Story** by Laurence C. Jones, the founder of the school. Published in 1922 by Fleming H. Revell Company. It is in the public domain in the United States.

| File | What it is |
|---|---|
| `piney-woods-and-its-story.txt` | The whole book as text, with a line like `=== page 33 ===` before each page |
| `page_map.csv` | For every printed page: which page of the scan it is, and which chapter it belongs to |

The scan of the real book, to check any page against:
https://instituteforamericanvalues.org/catalog/pdfs/Piney-Woods-and-Its-Story.pdf

## Load the book into the chatbot

In the terminal:

```bash
node tools/split-book.js book/piney-woods-and-its-story.txt piney-woods-and-its-story
```

Then open `data/sources.json` and make it look like this:

```json
{
  "piney-woods-and-its-story": "Piney Woods and Its Story (1922)"
}
```

Delete the three `starter-handbook` files in `data/pages`, then run:

```bash
npm run ingest
```

Ask the chatbot who delivered the graduation address. It should cite page 51.

## Page numbers

- The page numbers are the ones **printed in the book**, not the page numbers of the scan. Printed page 33 is page 44 of the scan. `page_map.csv` converts between them.
- Pages 3 to 7 have no number printed on them. Their numbers were worked out by counting back from page 8.
- The photo pages have no numbers and are not included.

## This text is not perfect, and that is your job

A computer read the scanned pages and turned them into text. It made mistakes. Three real ones to find:

- Page 51 says "oration" where the book says "ovation".
- Page 5 spells the introduction writer's name "MoCLURE".
- Page 77 says "first Jear".

There are many more, especially in names and dates. A wrong name in the text becomes a wrong name in the chatbot's answer, with a confident page tag on it.

Keep an **error log**: the page, what the text said, what the scan says, and how you confirmed it. Fix the page file in `data/pages`, then run `npm run ingest` again. You do not need to fix the whole book. Start with the pages your test questions depend on.
