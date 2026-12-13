# Parkview Dental Benefits Navigator

Static site (no build step). Everything that ships is in `src/`. Pushing to `main` deploys to production on Vercel (project parkview-benefits-navigator-v2).

- Change wording in `src/content.js` (questionnaire, results, FAQ, myths) or `src/index.html` (landing page). Change phone, video link, form mode or the preview ribbon in `src/config.js`.
- Brand: Parkview Pediatric Dentistry (not Parkview Therapy Services). Colors and fonts are tokens at the top of `src/styles.css`.
- Guardrails: education first. Never promise coverage or prices, never disparage insurers or in-network dentists, never collect children's names, birthdates, insurance IDs or health details. No cookies, storage or third-party scripts, except the one optional cookieless analytics provider set in `src/config.js` (`analytics`). All tracking goes through `src/track.js`, whose allow-list of events and values must never carry answers, dollar amounts, names, contact details or anything a parent typed. Add any new event to that allow-list and its tests. Keep `connect-src 'none'` in the CSP unless an approved analytics host or BAA-covered form endpoint is added, and then add only that host, in both `src/index.html` and `vercel.json`.
- Before pushing: `node --test tests/logic.test.js`, and the browser tests in `tests/e2e.js` (see README).
