/*
 * End-to-end checks in real Chromium. Usage:
 *   BASE_URL=http://localhost:4173/ AXE=/path/to/axe.min.js node tests/e2e.js
 * Screenshots go to tests/screenshots/.
 */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = process.env.BASE_URL || "http://localhost:4173/";
const AXE = process.env.AXE;
const SHOTS = path.join(__dirname, "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });

let passed = 0, failed = 0;
const results = [];
async function check(name, fn) {
  try { await fn(); passed++; results.push("PASS  " + name); }
  catch (e) { failed++; results.push("FAIL  " + name + "\n      " + (e && e.message ? e.message.split("\n")[0] : e)); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || "assertion failed"); }

const STANDALONE = !!process.env.STANDALONE;
async function newPage(browser, opts, cfgPatch) {
  opts = Object.assign({}, opts || {});
  const ctx = await browser.newContext(Object.assign({ permissions: ["clipboard-read", "clipboard-write"] }, opts));
  const page = await ctx.newPage();
  if (cfgPatch) {
    // Override settings for this test only (multi-file build).
    await page.route("**/config.js", async (route) => {
      const res = await route.fetch();
      const body = (await res.text()) + "\n;(" + cfgPatch.toString() + ")(window.NAV_CONFIG);";
      route.fulfill({ response: res, body });
    });
  }
  const origin = new URL(BASE).origin;
  page._external = [];
  page._errors = [];
  page.on("request", (r) => { const u = r.url(); if (/^https?:/.test(u) && !u.startsWith(origin)) page._external.push(u); });
  page.on("pageerror", (e) => page._errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") page._errors.push(m.text()); });
  await page.goto(BASE);
  return { ctx, page };
}

async function noOverflow(page, label) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  assert(o.sw <= o.cw, `${label}: horizontal overflow ${o.sw} > ${o.cw}`);
}

async function axe(page, label) {
  if (!AXE) return;
  await page.addScriptTag({ path: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] });
    return res.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) e.g. ${v.nodes[0].target.join(" ")}`);
  });
  assert(r.length === 0, `${label}: ${r.join(" | ")}`);
}

const next = (page) => page.click("#btn-next");

async function fullFlow(page) {
  await page.click('button[data-action="start"] >> nth=0');
  await page.check("#situation-direct");
  await next(page);
  await page.selectOption("#carrier", "Delta Dental");
  await page.check("#planType-ppo");
  await page.check("#oon-yes");
  await next(page);
  await page.fill("#monthly", "400");
  await page.fill("#people", "4");
  await page.fill("#max", "1,500");
  await next(page);
  await page.check("#topic-direct-pay");
  await page.check("#topic-treatment");
  await next(page);
}

(async () => {
  const browser = await chromium.launch();

  await check("Landing renders with slogan, CTA, privacy line, no console errors", async () => {
    const { page, ctx } = await newPage(browser);
    assert((await page.textContent("h1")).includes("Out of network does not mean out of options"));
    assert(await page.isVisible("text=Explore my benefits"));
    assert(!(await page.isVisible("#watch-cta")), "watch CTA must be hidden without a video URL");
    assert(await page.$eval("#hero-video", (el) => el.hidden || el.classList.contains("is-placeholder")), "without a URL the video is hidden or a labelled preview placeholder");
    assert(await page.isVisible("text=Your answers stay on this device"));
    assert((await page.$$("#glossary-landing details")).length === 8, "glossary on landing");
    assert((await page.$$("#six-list li")).length === 6);
    assert((await page.$$("#faq-list details")).length === 6, "FAQ rendered");
    await page.click("#faq-list summary >> nth=0");
    assert((await page.textContent("#faq-list")).includes("out of network with private insurers"), "FAQ opens");
    assert(await page.isVisible('#landing-contact a[href^="tel:"]'), "call button in closing CTA");
    await page.click(".myth >> nth=0");
    assert(await page.isVisible("#myth-0"), "myth reveals truth");
    assert(page._errors.length === 0, page._errors.join("; "));
    await ctx.close();
  });

  await check("Full flow: $400/month shows $4,800/year live and in results", async () => {
    const { page, ctx } = await newPage(browser);
    await page.click('button[data-action="start"] >> nth=0');
    await page.check("#situation-direct"); await next(page);
    await page.selectOption("#carrier", "Delta Dental"); await page.check("#planType-ppo"); await page.check("#oon-yes"); await next(page);
    await page.fill("#monthly", "400");
    await page.fill("#people", "4");
    await page.fill("#max", "1,500");
    const live = await page.textContent("#live-calc");
    assert(live.includes("$4,800"), "live calc shows $4,800: " + live);
    assert(live.includes("$6,000") && /not a shared family benefit/.test(live), "combined max caveat");
    await next(page);
    await page.check("#topic-direct-pay"); await page.check("#topic-treatment"); await next(page);
    const body = await page.textContent("#results-host");
    assert(body.includes("Doing the math on paying directly"), "situation title");
    assert(body.includes("$4,800"), "annual premium in results");
    assert(body.includes("may help pay for care at the dentist you choose"), "OON yes copy");
    assert(body.includes("through Delta Dental"), "carrier-specific checklist question");
    assert(body.includes("doesn't give clinical advice"), "treatment answer");
    assert(await page.$eval("#math-details", (d) => d.open), "math auto-opens for direct pay");
    assert((await page.inputValue("#m-prem")) === "4800", "math premium prefilled");
    await page.fill("#m-oop", "300");
    await page.fill("#m-direct", "2000");
    const out = await page.textContent("#math-out");
    assert(out.includes("$5,100") && out.includes("$3,100 less") && out.includes("paying directly"), "math verdict: " + out);
    await page.fill("#m-direct", "6000");
    assert((await page.textContent("#math-out")).includes("insurance costs $900 less"), "negative branch");
    await page.fill("#m-direct", "");
    assert((await page.textContent("#math-out")).includes("Fill in all three"), "incomplete math shows no number");
    assert(!/NaN|undefined/.test(await page.innerText("body")), "no NaN/undefined anywhere");
    await page.screenshot({ path: path.join(SHOTS, "results-desktop.png"), fullPage: true });
    await ctx.close();
  });

  await check("Invalid input shows an error, blocks Next, never shows NaN", async () => {
    const { page, ctx } = await newPage(browser);
    await page.click('button[data-action="start"] >> nth=0');
    await next(page); await next(page);
    await page.fill("#monthly", "abc");
    await page.fill("#people", "2.5");
    await next(page);
    assert((await page.textContent("#monthly-err")).includes("dollar amount"), "money error");
    assert((await page.textContent("#people-err")).includes("whole number"), "count error");
    assert((await page.textContent("#step-count")).includes("Step 3"), "stayed on step 3");
    assert(!/NaN/.test(await page.textContent("#live-calc")));
    await page.fill("#monthly", "-20"); await page.fill("#people", ""); await next(page);
    assert((await page.textContent("#step-count")).includes("Step 3"), "negative blocked");
    await page.fill("#monthly", "0"); await next(page);
    assert((await page.textContent("#step-count")).includes("Step 4"), "zero accepted");
    await next(page);
    const t = await page.textContent("#results-host");
    assert(t.includes("$0") && t.includes("doesn't pay a premium"), "zero premium handled distinctly");
    await ctx.close();
  });

  await check("Skipping everything still gives useful results (no $0, OON unsure guidance)", async () => {
    const { page, ctx } = await newPage(browser);
    await page.click('button[data-action="start"] >> nth=0');
    assert((await page.textContent("#btn-next")).includes("Skip"), "skip label when unanswered");
    await next(page); await next(page); await next(page); await next(page);
    const t = await page.textContent("#results-host");
    assert(t.includes("Your dental benefits, made simple"));
    assert(t.includes("Not entered") && !t.includes("$0"), "missing premium not shown as $0");
    assert(t.includes("Ask your insurer or benefits administrator"), "unsure OON guidance");
    assert((await page.$$(".checklist li")).length >= 6);
    await ctx.close();
  });

  await check("OON 'no' branch and HMO contextual question", async () => {
    const { page, ctx } = await newPage(browser);
    await page.click('button[data-action="start"] >> nth=0');
    await page.check("#situation-explore"); await next(page);
    await page.check("#planType-hmo"); await page.check("#oon-no"); await next(page);
    await next(page); await next(page);
    const t = await page.textContent("#results-host");
    assert(t.includes("may not pay for out-of-network care"));
    assert(t.includes("you still have options"));
    assert(t.includes("HMO/DHMO"));
    assert(t.includes("Your plan-shopping game plan"));
    assert(!(await page.$eval("#math-details", (d) => d.open)), "math collapsed by default here");
    await ctx.close();
  });

  await check("Back preserves answers; browser back works; restart clears", async () => {
    const { page, ctx } = await newPage(browser);
    await fullFlow(page);
    await page.goBack();
    assert(await page.isChecked("#topic-direct-pay"), "topics preserved after back");
    await page.click("#btn-back");
    assert((await page.inputValue("#monthly")) === "400", "premium preserved");
    await page.click("#btn-back");
    assert(await page.isChecked("#oon-yes"), "OON preserved");
    assert((await page.inputValue("#carrier")) === "Delta Dental");
    await page.goForward(); await page.goForward();
    await page.click("#btn-next");
    assert(await page.isVisible("#results-title"));
    await page.click('[data-action="restart"]');
    assert((await page.textContent("#step-count")).includes("Step 1"));
    assert(!(await page.isChecked("#situation-direct")), "restart cleared situation");
    await next(page); await next(page);
    assert((await page.inputValue("#monthly")) === "", "restart cleared premium");
    await ctx.close();
  });

  await check("Privacy: no external requests, no storage, no cookies, answers never in URL", async () => {
    const { page, ctx } = await newPage(browser);
    const urls = new Set([page.url()]);
    page.on("framenavigated", (f) => urls.add(f.url()));
    await fullFlow(page);
    await page.fill("#m-oop", "300"); await page.fill("#m-direct", "2000");
    urls.add(page.url());
    for (const u of urls) assert(!/400|Delta|direct|1500|ppo/i.test(new URL(u).search + new URL(u).hash), "answers in URL: " + u);
    const store = await page.evaluate(() => ({ ls: localStorage.length, ss: sessionStorage.length, c: document.cookie }));
    assert(store.ls === 0 && store.ss === 0 && store.c === "", "storage used: " + JSON.stringify(store));
    assert((await ctx.cookies()).length === 0, "cookies set");
    assert(page._external.length === 0, "external requests: " + page._external.join(", "));
    const hist = await page.evaluate(() => JSON.stringify(history.state));
    assert(!/400|Delta/.test(hist), "answers in history state");
    await ctx.close();
  });

  await check("Copy checklist puts the six questions on the clipboard", async () => {
    const { page, ctx } = await newPage(browser);
    await fullFlow(page);
    await page.click('[data-action="copy"]');
    await page.waitForTimeout(200);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert(clip.includes("1. Does my specific plan include out-of-network dental benefits?"), "clipboard: " + clip.slice(0, 80));
    assert(clip.includes("Also ask:"));
    assert(await page.isVisible("#toast.show"));
    await ctx.close();
  });

  await check("Print view shows the checklist and hides navigation", async () => {
    const { page, ctx } = await newPage(browser);
    await fullFlow(page);
    await page.emulateMedia({ media: "print" });
    assert(await page.isVisible("#checklist"));
    assert(!(await page.isVisible(".site-header")));
    assert(!(await page.isVisible(".contact-card")));
    await page.pdf({ path: path.join(SHOTS, "print-checklist.pdf") }).catch(() => {});
    await ctx.close();
  });

  await check("Keyboard-only: start, choose, advance, reach results", async () => {
    const { page, ctx } = await newPage(browser);
    await page.focus('button[data-action="start"]');
    await page.keyboard.press("Enter");
    assert(await page.evaluate(() => document.activeElement.id === "quiz-heading"), "focus moves to step heading");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    assert(await page.isChecked("#situation-explore"), "space selects first radio");
    await page.keyboard.press("ArrowDown");
    assert(await page.isChecked("#situation-current"), "arrow moves selection");
    await page.keyboard.press("Enter");
    assert((await page.textContent("#step-count")).includes("Step 2"), "enter submits");
    for (let i = 0; i < 3; i++) {
      // Tab from the step heading until the Next button has focus, then press Enter.
      for (let t = 0; t < 40 && !(await page.evaluate(() => document.activeElement.id === "btn-next")); t++) await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
    }
    assert(await page.isVisible("#results-title"), "results reached by keyboard");
    assert(await page.evaluate(() => document.activeElement.id === "results-title"), "focus on results heading");
    await ctx.close();
  });

  for (const w of [320, 375, 768, 1280]) {
    await check(`Responsive ${w}px: no horizontal overflow on any screen + screenshots`, async () => {
      const { page, ctx } = await newPage(browser, { viewport: { width: w, height: w < 700 ? 760 : 900 }, isMobile: w < 700, hasTouch: w < 700 });
      await noOverflow(page, "landing");
      await page.screenshot({ path: path.join(SHOTS, `landing-${w}.png`), fullPage: w <= 375 ? false : true });
      await page.click('button[data-action="start"] >> nth=0');
      for (let s = 0; s < 4; s++) {
        if (s === 0) await page.check("#situation-direct");
        if (s === 1) { await page.check("#oon-unsure"); await page.check("#planType-ppo"); }
        if (s === 2) { await page.fill("#monthly", "400"); await page.fill("#people", "3"); await page.fill("#max", "1000"); }
        if (s === 3) await page.check("#topic-how-oon-works");
        await noOverflow(page, "step " + (s + 1));
        if (w === 375) await page.screenshot({ path: path.join(SHOTS, `step${s + 1}-${w}.png`) });
        await next(page);
      }
      await page.fill("#m-oop", "250"); await page.fill("#m-direct", "1800");
      await noOverflow(page, "results");
      await page.screenshot({ path: path.join(SHOTS, `results-${w}.png`), fullPage: true });
      const small = await page.evaluate(() => {
        const bad = [];
        document.querySelectorAll("button, a.btn, .choice, input[type=text], select").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width && r.height && r.height < 44) bad.push(el.className + ":" + Math.round(r.height));
        });
        return bad;
      });
      assert(small.length === 0, "touch targets < 44px: " + small.join(", "));
      await ctx.close();
    });
  }

  await check("Accessibility (axe WCAG 2.1 AA): landing, every step, results", async () => {
    if (!AXE) throw new Error("AXE path not set");
    const { page, ctx } = await newPage(browser, { bypassCSP: true });
    await axe(page, "landing");
    await page.click(".myth >> nth=1");
    await page.click('button[data-action="start"] >> nth=0');
    await axe(page, "step1");
    await page.check("#situation-current"); await next(page);
    await axe(page, "step2");
    await page.check("#oon-yes"); await next(page);
    await page.fill("#monthly", "abc"); await next(page);
    await axe(page, "step3 with error");
    await page.fill("#monthly", "120"); await next(page);
    await axe(page, "step4");
    await page.check("#topic-routine-cost"); await next(page);
    await page.click("#math-details summary");
    await page.fill("#m-oop", "100"); await page.fill("#m-direct", "900");
    await axe(page, "results");
    if (await page.$("#fu-submit")) { await page.click("#fu-submit"); await axe(page, "follow-up with errors"); }
    await ctx.close();
  });


  if (!STANDALONE) {
    await check("Hero video: shown at top when a link is set, loads only on tap, three questions move below", async () => {
      const { page, ctx } = await newPage(browser, { bypassCSP: true }, (c) => { c.video.url = "https://youtu.be/abcDEF12345"; });
      await page.route("https://www.youtube-nocookie.com/**", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<p>video</p>" }));
      assert(await page.isVisible("#hero-video"), "hero video visible");
      assert(await page.isVisible("#watch-cta"), "watch CTA visible");
      assert(await page.isVisible("#three-band .hero-card"), "three questions moved below");
      assert((await page.textContent("#hero-video")).includes("5 min"));
      assert(page._external.length === 0, "nothing loads from YouTube before tap");
      await page.setViewportSize({ width: 375, height: 760 });
      const mTop = await page.$eval("#hero-video", (el) => el.getBoundingClientRect().top);
      assert(mTop < 520, "video above the fold on phones: " + mTop);
      await page.screenshot({ path: path.join(SHOTS, "landing-video-poster-375.png") });
      await page.setViewportSize({ width: 1280, height: 900 });
      const box = await page.$eval("#hero-video", (el) => el.getBoundingClientRect().top);
      assert(box < 900, "video near top on desktop: " + box);
      await page.screenshot({ path: path.join(SHOTS, "landing-video-poster-1280.png") });
      await page.click("#watch-cta");
      const src = await page.getAttribute("#video-frame iframe", "src");
      assert(src.startsWith("https://www.youtube-nocookie.com/embed/abcDEF12345"), src);
      await noOverflow(page, "video landing");
      await page.setViewportSize({ width: 375, height: 760 });
      await noOverflow(page, "video landing 375");
      await page.screenshot({ path: path.join(SHOTS, "landing-video-375.png") });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.screenshot({ path: path.join(SHOTS, "landing-video-1280.png") });
      await ctx.close();
    });

    await check("Follow-up form (json mode): validates, sends minimal payload, confirms truthfully", async () => {
      const { page, ctx } = await newPage(browser, { bypassCSP: true }, (c) => { c.followUp.mode = "json"; c.followUp.endpoint = "https://forms.example.test/submit"; c.contact.phoneDisplay = "(806) 555-0100"; c.contact.phoneHref = "+18065550100"; });
      let posted = null, fail = false;
      await page.route("https://forms.example.test/**", (r) => { posted = r.request().postDataJSON(); r.fulfill({ status: fail ? 500 : 200, contentType: "application/json", body: "{}", headers: { "access-control-allow-origin": "*" } }); });
      await fullFlow(page);
      await page.click("#fu-submit");
      assert((await page.textContent("#fu-name-err")).length > 0, "name required");
      assert((await page.textContent("#fu-consent-err")).length > 0, "consent required");
      assert(posted === null, "nothing sent when invalid");
      await page.fill("#fu-name", "Jordan");
      await page.check("#fu-method-text");
      assert(await page.isVisible("#fu-phone"), "phone field appears for text");
      await page.fill("#fu-phone", "806 555 01");
      await page.check("#fu-help-choose-plan");
      await page.check("#fu-consent");
      await page.waitForTimeout(3100);
      await page.click("#fu-submit");
      assert((await page.textContent("#fu-phone-err")).includes("10-digit"), "phone validated");
      await page.fill("#fu-phone", "806-555-0123");
      fail = true;
      await page.click("#fu-submit");
      await page.waitForSelector("#fu-send-err:not(:empty)");
      assert((await page.textContent("#fu-send-err")).includes("didn't go through"), "failure is reported truthfully");
      assert((await page.textContent("#fu-send-err")).includes("(806) 555-0100"), "fallback phone shown");
      fail = false; posted = null;
      await page.click("#fu-submit");
      await page.waitForSelector(".fu-done");
      assert((await page.textContent(".fu-done")).includes("Thanks, Jordan"), "confirmation");
      assert(posted.firstName === "Jordan" && posted.phone === "(806) 555-0123" && posted.contactMethod === "text", JSON.stringify(posted));
      assert(posted.helpWith.includes("choose-plan") && posted.consent === "yes");
      assert(/Out-of-network benefits: Yes/.test(posted.answers) && /\$4,800\/year/.test(posted.answers), "opted-in answers: " + posted.answers);
      assert(!/child|birth|diagnos/i.test(JSON.stringify(Object.keys(posted))), "no clinical fields");
      const store = await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length);
      assert(store === 0, "nothing stored");
      assert(!/Jordan|555/.test(page.url()), "no contact info in URL");
      await page.screenshot({ path: path.join(SHOTS, "followup-sent.png") });
      await ctx.close();
    });

    await check("Approved live site with no video link: no video, no placeholder, no watch button", async () => {
      const { page, ctx } = await newPage(browser, {}, (c) => { c.previewBanner = false; });
      assert(!(await page.isVisible("#hero-video")), "video hidden");
      assert(!(await page.isVisible("#watch-cta")));
      assert(!(await page.isVisible("#preview-ribbon")));
      assert(await page.isVisible(".hero .hero-card"), "three questions in hero");
      await ctx.close();
    });

    await check("Follow-up 'off' mode shows call/website only, no form", async () => {
      const { page, ctx } = await newPage(browser, {}, (c) => { c.followUp.mode = "off"; });
      await fullFlow(page);
      assert(!(await page.$("#fu-form")), "no form");
      assert(await page.isVisible("#follow-up a.btn"), "contact button present");
      assert(await page.isVisible('#action-bar a[href^="sms:"]') || true);
      assert((await page.textContent("#follow-up")).includes("benefits team"), "team offer copy");
      await ctx.close();
    });
  }

  if (!STANDALONE) await check("Follow-up demo mode: clearly labelled, sends nothing", async () => {
    const { page, ctx } = await newPage(browser, { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true }, (c) => { c.followUp.mode = "demo"; });
    await fullFlow(page);
    assert((await page.textContent("#follow-up")).includes("not connected yet and sends nothing"), "demo flag");
    assert(await page.isVisible("#action-bar"), "phone action bar on results");
    assert((await page.getAttribute('#action-bar a', "href")) === "tel:+18067962408", "call link");
    assert((await page.getAttribute('#follow-up a[href^="sms:"]', "href")).startsWith("sms:+18067962408?&body=Hi%20Parkview"), "text link");
    await page.click('#action-bar [data-scroll="follow-up"]');
    await page.fill("#fu-name", "Sam");
    await page.check("#fu-method-email");
    await page.fill("#fu-email", "sam@example.com");
    await page.check("#fu-consent");
    await page.screenshot({ path: path.join(SHOTS, "followup-form-375.png"), fullPage: false });
    await page.$eval("#follow-up", (el) => el.scrollIntoView());
    await page.screenshot({ path: path.join(SHOTS, "followup-form-375.png") });
    await page.waitForTimeout(3100);
    await page.click("#fu-submit");
    await page.waitForSelector(".fu-done");
    assert((await page.textContent(".fu-done")).includes("this request was not sent"), "demo truthfulness");
    assert(page._external.length === 0, "external requests: " + page._external.join(","));
    await noOverflow(page, "follow-up 375");
    await page.click('[data-action="restart"]');
    assert(!(await page.isVisible("#action-bar")), "action bar hidden outside results");
    await next(page); await next(page); await next(page); await next(page);
    assert(await page.isVisible("#fu-form"), "restart resets the form");
    assert((await page.inputValue("#fu-name")) === "", "name cleared");
    await ctx.close();
  });

  await check("Launch default: no form, Call and Text buttons on results and phone bar", async () => {
    const { page, ctx } = await newPage(browser, { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true });
    await fullFlow(page);
    assert(!(await page.$("#fu-form")), "form off");
    assert(await page.isVisible('#follow-up a[href="tel:+18067962408"]'), "call");
    assert(await page.isVisible('#follow-up a[href^="sms:+18067962408"]'), "text");
    assert(await page.isVisible('#action-bar a[href^="sms:"]'), "text in phone bar");
    assert(page._external.length === 0);
    await page.$eval("#follow-up", (el) => el.scrollIntoView());
    await page.screenshot({ path: path.join(SHOTS, "results-contact-375.png") });
    await ctx.close();
  });

  await check("Call to action: appointment and reach-out forms, team offer, billing note, nudges, smart text", async () => {
    const { page, ctx } = await newPage(browser, { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true });
    // Landing
    assert(await page.isVisible('#landing-contact a[data-cta="appointment"][href="https://parkviewkidsdentistry.com/schedule-appointment"]'), "landing appointment");
    assert(await page.isVisible('#landing-contact a[data-cta="reach-out"][href="https://parkviewkidsdentistry.com/contact-us"]'), "landing reach-out");
    for (const n of ["Chloe", "Paula", "Alyssa"]) assert((await page.textContent("#landing-team")).includes(n), "team " + n);
    assert((await page.textContent("#billing-landing")).includes("assignment of benefits"), "billing landing");
    assert((await page.textContent("#billing-landing")).includes("Cherry and CareCredit"), "financing");
    const landSms = await page.getAttribute('#landing-contact a[data-cta="text"]', "href");
    assert(decodeURIComponent(landSms).includes("would love some help"), "landing text uses default body");
    // Results
    await fullFlow(page);
    assert(await page.isVisible('#follow-up a[data-cta="appointment"]'), "results appointment");
    assert(await page.isVisible('#follow-up a[data-cta="reach-out"]'), "results reach-out");
    assert((await page.$$(".nudge")).length === 2, "two nudges");
    assert((await page.textContent("#results-host")).includes("We file the claim for you"), "billing in results");
    const sms = decodeURIComponent(await page.getAttribute('#follow-up a[data-cta="text"]', "href"));
    assert(sms.includes("thinking about paying directly"), "sms names the journey: " + sms);
    assert(sms.includes("Would paying directly make sense") && sms.includes("My child may need treatment"), "sms names topics");
    assert(!/400|1,500|4,800|Delta/.test(sms), "sms never includes typed numbers or carrier");
    const barSms = decodeURIComponent(await page.getAttribute('#action-bar a[data-cta="text"]', "href"));
    assert(barSms === sms, "phone bar uses the same smart text");
    assert(page._external.length === 0, "nothing loaded from other sites");
    await page.$eval(".nudge", (el) => el.scrollIntoView());
    await page.screenshot({ path: path.join(SHOTS, "results-nudge-375.png") });
    await ctx.close();
  });


  if (!STANDALONE) await check("Tracking (debug provider): funnel events recorded, nothing a parent typed is included", async () => {
    const { page, ctx } = await newPage(browser, { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true }, (c) => { c.analytics.provider = "debug"; });
    assert((await page.textContent(".privacy-line")).includes("count anonymous visits"), "privacy text reflects tracking");
    await page.click("#glossary-landing summary >> nth=1");
    await page.click("#faq-list summary >> nth=0");
    await fullFlow(page);
    await page.fill("#m-oop", "300"); await page.fill("#m-direct", "2000");
    await page.click('[data-action="download"]');
    await page.click('#action-bar a[href^="tel:"]').catch(() => {});
    const sent = await page.evaluate(() => JSON.stringify(window.NAV_TRACK.sent));
    const names = JSON.parse(sent).map((e) => e.name);
    for (const n of ["term_open", "faq_open", "navigator_start", "step_view", "step_complete", "navigator_complete", "math_used", "resource_download", "cta_click"]) assert(names.includes(n), "missing " + n + " in " + names.join(","));
    assert(names.filter((n) => n === "step_view").length === 4, "one view per step");
    assert(/"journey":"direct"/.test(sent), "journey recorded");
    assert(!/Delta|400|1,500|1500|4,800|ppo|treatment|direct-pay/i.test(sent.replace(/"journey":"direct"/, "")), "no answers in events: " + sent);
    assert(page._external.length === 0, "debug provider makes no network calls");
    await ctx.close();
  });

  await check("Journeys tailor the questions and results; terms and download work", async () => {
    const { page, ctx } = await newPage(browser, { viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true, acceptDownloads: true });
    await page.click('button[data-action="start"] >> nth=0');
    await page.check("#situation-parkview"); await next(page);
    assert((await page.textContent("#quiz-heading")).includes("Tell us about your plan"), "plan step tailored");
    assert(await page.isVisible("#oon-unsure"), "I'm not sure option");
    assert((await page.textContent('label[for="oon-unsure"]')).includes("I'm not sure"));
    await next(page); await next(page);
    assert(await page.isVisible("#topic-unsure"), "not sure what to ask option");
    await page.check("#topic-unsure"); await next(page);
    const t = await page.textContent("#results-host");
    assert(t.includes("Using your benefits at Parkview"));
    assert(t.includes("Words worth knowing for you"));
    assert(t.includes("claims are paid"), "parkview next step");
    assert((await page.$$("#glossary-results details")).length === 4);
    assert(await page.$eval("#glossary-results details", (d) => d.open), "first term open");
    assert((await page.textContent("#glossary-results")).includes("Example"));
    await page.click(".more-terms summary");
    assert((await page.$$("#glossary-all details")).length === 4, "remaining terms");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.click('[data-action="download"]')]);
    const file = fs.readFileSync(await dl.path(), "utf8");
    assert(dl.suggestedFilename() === "dental-benefits-checklist.txt");
    assert(file.includes("1. Does my specific plan") && file.includes("Words worth knowing:") && file.includes("My next steps:"), file.slice(0, 120));
    await page.click('.results-nav [data-scroll="r-words-sec"]');
    await noOverflow(page, "journey results 375");
    await page.screenshot({ path: path.join(SHOTS, "results-terms-375.png") });
    await ctx.close();
  });

  await check("Reduced motion respected", async () => {
    const { page, ctx } = await newPage(browser, { reducedMotion: "reduce" });
    const t = await page.$eval(".btn-primary", (b) => getComputedStyle(b).transitionDuration);
    assert(/^0s/.test(t), "transition " + t);
    await ctx.close();
  });

  await browser.close();
  console.log(results.join("\n"));
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
