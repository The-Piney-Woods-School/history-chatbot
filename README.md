# History Chatbot — AI as Keeper of the School's History starter

A chatbot that answers questions **only** from the pages in its `data/pages` folder, and names the page for every answer. When it cannot find a page, it refuses. No page, no answer.

The app already works. Right now it only knows three sample "handbook" pages that explain how it works. Giving it the school's real pages, and proving it reads them honestly, is your job.

## Start it (5 minutes)

1. On this repository's GitHub page, click the green **Code** button, choose the **Codespaces** tab, then **Create codespace on main**. Wait about a minute.
2. The app starts by itself and opens in a new browser tab. Ask it: `What is a chunk?` Then ask: `When was the school founded?` The first gets an answer with a page tag. The second gets a refusal, because no page about the school has been added yet. Both are correct.

Everything runs inside this browser tab, so a Chromebook is all you need.

**If no new tab opens,** your browser may have blocked the pop-up. Click the **Ports** tab at the bottom, find the row for port 3000, and click the globe icon in that row.

If the Ports tab is empty, or you stopped the app, click in the **TERMINAL** panel at the bottom and type:

```bash
npm start
```

To stop the app, click in the terminal that is running it and press `Ctrl + C`. To type other commands such as `npm run ingest` while the app keeps running, open a second terminal with the **+** button at the top right of the terminal panel.

## Two modes

| Mode | When | What it does |
|---|---|---|
| **Offline** | No Gemini key is set | Finds the closest page by counting shared words, and shows one sentence from it. Weak on purpose |
| **Gemini** | Your teacher has added the key | Finds pages by meaning, and a language model writes the answer from them |

A yellow bar at the top of the page tells you when you are in offline mode. To test the key, run:

```bash
npm run check
```

You never see or type the key. It is stored as a secret. **Never paste a key into any file.**

## The commands

| Command | What it does |
|---|---|
| `npm start` | Runs the chatbot |
| `npm run check` | Tests the Gemini key and both models |
| `npm run ingest` | Reads `data/pages`, cuts pages into chunks, and rebuilds `data/index.json` |
| `npm run score` | Asks every question in `eval/questions.csv` and saves the results |
| `node tools/split-book.js book.txt some-name` | Cuts one long text file into one file per page |

## Adding pages

**The class book is already in the `book` folder.** Open `book/README.md` for the three commands that load it.

Each page is one text file in `data/pages`, named like this:

```
piney-woods-and-its-story_p014.txt
```

The part before `_p` is the source. The number is the page. Then:

1. Add the source's full title to `data/sources.json`.
2. Delete the three `starter-handbook` pages when you no longer need them.
3. Run `npm run ingest`.

If you have a whole book in one text file, put a line like `=== page 14 ===` before each page and use `tools/split-book.js` to cut it up.

Fix the text before you ingest it. Scanned books come with mistakes: wrong letters, broken names, missing lines. Keep an error log of what you fixed. The chatbot can only be as accurate as the text you give it.

## The loop

This is the graded part.

1. **Write your test set first.** Replace the sample questions in `eval/questions.csv` with twenty of your own. Each needs the answer and the page it is on. Make three or four of them questions the pages cannot answer, with `none` as the page.
2. **Score it:** `npm run score`. This is your baseline.
3. **Read every answer.** Open the new `eval/results-…csv` file and fill in the `verdict` column: `correct`, `wrong page`, `bad answer`, `wrongly refused`, `should have refused`, or `invented citation`.
4. **Find the pattern.** Are most misses "wrong page"? That is a retrieval problem. Are they "bad answer" with the right page? That is a prompt problem.
5. **Change one thing.** See the table below.
6. **Score again** and compare the two lines in `eval/run-log.csv`. Write down what you changed and what happened.

Do not edit the questions after step 2. A test you change to fit the answers is not a test.

## What you can change

| Change | Where | Run ingest again? |
|---|---|---|
| Chunk size and overlap | `config.js` | Yes |
| How many chunks the model reads | `config.js`, `TOP_K` | No |
| How close a page must be before answering | `config.js`, `MIN_SCORE` | No |
| The instructions to the model | `prompt.txt` | No |
| Fixing mistakes in the page text | `data/pages` | Yes |
| The look of the page | `public/style.css`, `public/index.html` | No |

## Map of the files

| File | What it does |
|---|---|
| `config.js` | Every setting you may experiment with |
| `prompt.txt` | The rules the language model is given |
| `ingest.js` | Pages to chunks to numbers to `data/index.json` |
| `lib/chunk.js` | How a page is cut into chunks |
| `lib/store.js` | The search: compares the question with every chunk |
| `lib/gemini.js` | The only file that talks to Google |
| `lib/answer.js` | The whole pipeline for one question, including the citation check |
| `lib/offline.js` | What happens when there is no key |
| `server.js` | The web server, plus limits that protect a public site |
| `score.js` | Runs the test set |
| `public/` | The chat page |

Start reading with `lib/answer.js`. It is the heart of the project, and its five numbered steps are the five things to understand.

## Team rules

- No code goes in that you cannot explain. If ChatGPT writes a change, read it and ask what each line does before you use it.
- Never put the key in a file, a chat, or a screenshot.
- Save your work after each change that works: **Source Control** icon on the left, short message, **Commit**, then **Sync**. Commit `data/index.json` and your `eval` files too.

## If something goes wrong

| What you see | What to do |
|---|---|
| Yellow bar: offline mode | No key is set. Fine for day one. Ask your teacher when the key will be ready |
| "A key is set, but the index was built in offline mode" | Run `npm run ingest` |
| "The AI model refused our key" | Run `npm run check` and show your teacher the result |
| "reached the free limit" | The free daily or per-minute allowance is used up. Wait, then try again |
| Ingest says it skipped files | A page file has the wrong name. It must look like `some-name_p014.txt` |
| The preview is blank | The app is not running. Type `npm start` |
| "already running, so there is nothing to start" | Not an error. The app started by itself. Open it from the **Ports** tab with the globe icon |
| A grey page with a broken-page icon inside the editor | The editor's built-in preview cannot show the app. Use the globe icon in the **Ports** tab to open it in a normal tab |
| No terminal panel at the bottom | Click the three-line menu at the top left, then **Terminal**, then **New Terminal** |

When the chatbot is ready for the public, follow `DEPLOY.md`.
