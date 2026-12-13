# Parkview Dental Benefits Navigator

A free, education-first web app that helps parents understand their dental benefits in about two minutes.
**Out of network does not mean out of options.**

- Static site: plain HTML, CSS and JavaScript. No framework, no build step, no backend, no database.
- Private by design: no cookies, no storage, no form submission, no answers in the URL. Analytics are off by default; when turned on they count only anonymous events from a fixed list (see "Usage tracking"). With analytics off, the Content Security Policy (`connect-src 'none'`) makes it technically impossible for the page to send data anywhere.
- Works from social posts, a website link, a QR code or a text message.

## What parents get

1. **Landing page**: the campaign slogan, three questions to ask yourself, four tap-to-reveal "common assumptions" cards, the six questions every parent should be able to answer, and a short note from Dr. Dusty.
2. **Four short steps** (every one is skippable): what brings you here, what you know about your plan, what coverage costs (with a live "$400/month = $4,800/year" calculation), and what you'd like to understand.
3. **Personalized results** before any ask: out-of-network guidance (yes / no / not sure), annual premium (or how to find it, never a fake $0), tailored answers, a "100% of what?" explainer, a checklist with contextual questions that can be ticked off, copied or printed, an optional "Do the math" comparison, next steps, the office contact, and a "Share with a parent" button that shares only the link.

## Making changes (Jake, Samantha and team)

The site deploys automatically: every change saved to the `main` branch of this repository goes live on https://parkview-benefits-navigator-v2.vercel.app within about a minute.

- **Quick wording edits:** on GitHub, open the file (most copy is in `src/content.js`; landing-page text is in `src/index.html`; phone, video and ribbon in `src/config.js`), click the pencil icon, edit, and click **Commit changes**.
- **Safer for bigger changes:** choose "Create a new branch and start a pull request" when committing. Vercel builds a private preview link for the pull request so you can check it before merging.
- **With Claude:** open this repository in Claude Code on your own account and describe the change. `CLAUDE.md` gives it the guardrails.
- Something broke? In Vercel, open the project's Deployments and use **Promote to Production** on the previous one.

## Project layout

```
src/
  index.html    page structure and landing copy
  config.js     <- THE file to edit before launch (phone, website, video, preview ribbon)
  content.js    all questionnaire and results wording (staff-editable)
  logic.js      calculations and results rules (pure functions, unit tested)
  app.js        user interface and navigation
  styles.css    design (PPD brand tokens at the top)
tests/
  logic.test.js unit tests (node --test)
  e2e.js        browser tests: every branch, 4 screen sizes, keyboard, accessibility, privacy
  e2e-results.txt, screenshots/   latest run
scripts/build-standalone.js   makes dist/navigator-standalone.html (single file)
vercel.json / netlify.toml    security headers for either host
```

## Brand

Styled to the **Parkview Pediatric Dentistry** identity (not Parkview Therapy Services), using the PPD palette and logo from Treble Creative's "Design 8.10.26" deck and the voice of the PPD Brand Bible.

- Colors (sampled from the deck): navy `#202634`, deep teal `#406D73`, teal-blue `#609BA9`, green `#57B346`, coral `#DB694F`, peach `#FBBFA7`, mint `#DFEFE2`, cream `#F9F4EE`. Green and coral are deepened slightly where text sits on them (`#2E7A28`, `#B9503A`) to pass WCAG AA.
- Fonts: the brand uses Vista Slab (headlines) and Circe (body), which are licensed fonts. The site self-hosts the open-licence look-alikes **Bitter** and **Nunito Sans** (no Google requests). If Parkview's licence covers web use, drop the licensed .woff2 files into `src/assets/fonts/` and update the `@font-face` lines at the top of `styles.css`.
- Logo: `src/assets/ppd-logo.png`, extracted from the deck (updated lockup). Ask Treble Creative for an SVG or high-resolution PNG to swap in.

## Video at the top

Set `video.url` in `config.js` to the YouTube or Vimeo link. The video then sits beside the headline on desktop and directly under it on phones, with a "Watch Dr. Dusty's explanation" button. It loads only when tapped (privacy-friendly youtube-nocookie / Vimeo dnt). Optional `video.poster` shows a still of Dr. Dusty before play. While in preview with no link, a labelled placeholder shows where it will go.

## Contact options

Parents can call, text (the text comes prefilled with the path and topics they picked, never anything they typed), or open the website's **Request an appointment** or **Contact Us** forms in a new tab. Change those links in `contact` in `src/config.js`. The billing note (claims filed for you, assignment of benefits, Cherry and CareCredit) and the team offer live in `src/content.js` (`billing`, `reviewOffer`, `nudges`, `smsJourney`).

## Follow-up form

After the results, parents can optionally ask the team to follow up: first name, call/text/email, what they need help with (choosing a plan, benefits at Parkview, scheduling), best time, new/current/former family, an opt-in to include their Navigator answers, and a required consent box. It never asks for children's names, birthdates, insurance IDs or health details. Spam guards: hidden honeypot and a minimum time on page. It only says "sent" when the destination confirms receipt.

`followUp.mode` in `config.js`:
- `"demo"`: works on screen, sends nothing, and says so. Internal review only.
- `"json"` or `"form"`: posts to `followUp.endpoint`. Use a destination covered by a BAA (your patient messaging system's web form/webhook, or a HIPAA form service). Add the endpoint's origin to `connect-src` in `src/index.html` and `vercel.json`.
- `"off"` (current, chosen for launch): Call and Text buttons into Weave, no form.

Do not launch publicly in demo mode.

## Before going live (Parkview team)

Edit `src/config.js`:

| Setting | Status | What to do |
|---|---|---|
| `contact.phoneHref`, `contact.phoneDisplay` | (806) 796-2408, confirmed | |
| `contact.smsHref` | (806) 796-2408 | Powers the "Text us" buttons. Confirm the line is text-enabled in Weave. |
| `followUp.mode` | `"off"` (launch choice: call + text into Weave) | Switch to `"form"`/`"json"` later if a HIPAA Jotform is added. |
| `contact.websiteUrl` | Set to `https://www.parkviewkidsdentistry.com/`, **verify** | Point to the approved contact or appointment page. |
| `video.url` | Empty (video section hidden) | Paste the YouTube or Vimeo link when Dr. Dusty's video is published. Plays only when tapped, from youtube-nocookie / Vimeo `dnt=1`. |
| `previewBanner` | `true` | Set to `false` once brand, copy, contact and disclaimer are approved. |

Also review: the brand application, the disclaimer and all copy in `content.js`, and a privacy/legal review as the brief recommends.

## Usage tracking (privacy-safe)

All tracking goes through `src/track.js`. It sends only events and values from a fixed allow-list, and drops anything else:

| Event | Extra detail sent |
|---|---|
| `navigator_start` | where the tap came from (hero, questions, bottom, restart, edit) |
| `step_view`, `step_complete` | step number 1 to 4, whether it was skipped |
| `navigator_complete` | which path (explore, current, parkview, direct, unsure) |
| `resource_download` | checklist download, print or copy |
| `cta_click` | call, text, website, share, follow-up; and where on the page |
| `video_play`, `math_used`, `faq_open`, `term_open` | FAQ number or glossary term |

Drop-off = `step_view` for step N minus `step_complete` for step N. Never sent: answers, dollar amounts, plan names, names, phone numbers, emails, IP-based IDs or cookies. Visitors with Global Privacy Control or Do Not Track on are not counted.

To turn it on, set `analytics` in `src/config.js`:

- **Umami Cloud** (free tier, cookieless): `{provider:"umami", scriptUrl:"https://cloud.umami.is/script.js", siteId:"<website id>"}`, then add `https://cloud.umami.is` to `script-src` and `connect-src` in both `src/index.html` and `vercel.json`. Check the browser console once after deploying; if the CSP blocks another Umami host, add that one too.
- **Plausible** (paid, cookieless): `{provider:"plausible", scriptUrl:"https://plausible.io/js/script.manual.js", siteId:"<domain>"}`, and add `https://plausible.io` to `script-src` and `connect-src`.
- **Vercel Web Analytics**: `{provider:"vercel"}` after enabling Analytics on the project (same-origin, no CSP change). Custom events need a paid Vercel plan.
- `{provider:"debug"}` logs events to the browser console for testing.

When tracking is on, the privacy note on the page switches to say that anonymous visits and taps are counted.

## Run locally

```
npx http-server src -p 4173 -c-1      # then open http://localhost:4173
npm test                               # unit tests
npm i && npx playwright install chromium
BASE_URL=http://localhost:4173/ AXE=node_modules/axe-core/axe.min.js node tests/e2e.js
```

## Deploy

### Vercel (recommended, ~2 minutes)
1. Put this folder in a new GitHub repository (or run `npx vercel` from this folder).
2. In Vercel: **Add New → Project**, import the repo. Framework preset: **Other**. No build command. `vercel.json` already sets the output folder (`src`) and security headers.
3. Use a **new project name** (for example `parkview-benefits-navigator-v2`) so the earlier prototype project is not overwritten.
4. Open the `*.vercel.app` URL in a private/incognito window to confirm it works logged out. If Vercel "Deployment Protection" is on, turn it off for production so parents don't hit a login.
5. Optional later: add `benefits.parkviewkidsdentistry.com` under **Settings → Domains** and add the CNAME record Vercel shows (needs DNS approval).

### Netlify
Drag the `src` folder onto app.netlify.com/drop, or connect the repo (`netlify.toml` is included).

### Any static host / existing website
Upload the six files in `src/` to a folder. Ask the host to add the headers from `vercel.json` if possible; the page also carries its own CSP meta tag.

Rollback: Vercel keeps every deployment; use **Promote to Production** on the previous one.

## Status: live, simulated, unverified, pending

- **Working now:** landing, questionnaire, all result branches, annual premium and combined-maximum illustration, copy/print checklist, Do the math comparison, share link, restart, back/forward.
- **Follow-up form:** built and tested, switched off for launch (parents call or text via Weave). Can be turned on with a HIPAA Jotform later.
- **Usage tracking:** built and tested, switched off until a provider is chosen.
- **Not included on purpose:** practice fees, carrier-specific claims.
- **Unverified / pending approval:** texting enabled on the office line, contact URL, final logo file and licensed fonts, video URL, follow-up destination, final copy and disclaimer review, domain.
- **Known limits:** English only; no side-by-side plan comparison yet (P2); "Do the math" compares only numbers the parent enters.

## Test results (latest)

- Unit tests: 24/24 pass. Covers `$400 → $4,800`, blank vs zero, invalid input, every path × out-of-network branch × premium state, "I'm not sure" options, glossary example math, tone guardrails (no defensive out-of-network wording), the tracking allow-list, and the downloadable checklist text.
- Browser tests: 25/25 pass on the multi-file site. Covers the contact options (appointment and reach-out links, team offer, billing note, prompts, prefilled text that never includes typed details), every path and branch, tailored questions and results per path, glossary and checklist download, tracking in debug mode (allowed events only, nothing typed ever sent), hero video click-to-load, follow-up modes, skip-everything, back/forward/restart, keyboard-only use, copy and print, 320/375/768/1280px with no horizontal overflow and 44px+ touch targets, axe WCAG 2.1 AA with zero violations, reduced motion, and privacy (no external requests, no storage, no cookies, no answers in URL or history).
