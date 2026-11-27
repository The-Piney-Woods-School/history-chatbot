# Putting the History Chatbot on the internet

The app is hosted on Render. Your teacher owns the Render account and the key, so do this step together.

1. Run `npm run ingest` one last time in Gemini mode, then commit and sync. **`data/index.json` must be in GitHub.** The live app reads it and does not rebuild it.
2. On render.com: **New**, then **Web Service**, then pick this repository.
3. Use these settings:
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: Free
4. Under **Environment**, your teacher adds one variable: name `GEMINI_API_KEY`, value the school's key. This is the only place the live key is ever typed.
5. Click **Create Web Service**. After a few minutes Render shows an address ending in `.onrender.com`. That is your live chatbot.
6. Ask it three questions from your test set and one it should refuse.

From then on, every time you sync to GitHub, Render updates the live app by itself.

Good to know:
- On the free plan the app goes to sleep when nobody uses it. The first visit after a sleep can take about a minute.
- The limits in `config.js` (`QUESTIONS_PER_MINUTE`, `QUESTIONS_PER_DAY`) protect the school's free allowance. The counters start over whenever the app restarts.
- If the live app shows the yellow offline bar, the key variable is missing or misspelled in Render.
- To link it from the school website, your teacher adds a button on the Wix site that points to the Render address.
