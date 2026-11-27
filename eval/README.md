# The test set

- `questions.csv` — your questions. Replace the six sample questions with your own twenty. Write them **before** you start changing settings, and do not edit them afterward.
  - `expected_page` is the page number where the answer is found. Use a range like `12-13` if it spans two pages. Use `none` for a question the pages cannot answer.
- `results-*.csv` — one file per run of `npm run score`. Open it, read every answer, and fill in the `verdict` column.
- `run-log.csv` — one line per run. Fill in `correct_by_hand` and `what_changed`. This file is your before-and-after table.

Verdicts to use: `correct`, `wrong page`, `bad answer`, `wrongly refused`, `should have refused`, `invented citation`.
