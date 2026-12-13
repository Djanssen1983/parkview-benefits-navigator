# Parkview Dental Benefits Navigator

Static site (no build step). Everything that ships is in `src/`. Pushing to `main` deploys to production on Vercel (project parkview-benefits-navigator-v2).

- Change wording in `src/content.js` (questionnaire, results, FAQ, myths) or `src/index.html` (landing page). Change phone, video link, form mode or the preview ribbon in `src/config.js`.
- Brand: Parkview Pediatric Dentistry (not Parkview Therapy Services). Colors and fonts are tokens at the top of `src/styles.css`.
- Guardrails: education first. Never promise coverage or prices, never disparage insurers or in-network dentists, never collect children's names, birthdates, insurance IDs or health details. No analytics, cookies, storage or third-party scripts. Keep `connect-src 'none'` in the CSP unless an approved, BAA-covered form endpoint is added.
- Before pushing: `node --test tests/logic.test.js`, and the browser tests in `tests/e2e.js` (see README).
