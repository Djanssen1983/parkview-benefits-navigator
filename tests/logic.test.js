const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../src/logic.js");
const C = require("../src/content.js");

test("parseMoney: blank is unknown, zero is zero", () => {
  assert.deepEqual(L.parseMoney(""), { value: null, error: null });
  assert.deepEqual(L.parseMoney("   "), { value: null, error: null });
  assert.deepEqual(L.parseMoney(null), { value: null, error: null });
  assert.equal(L.parseMoney("0").value, 0);
  assert.equal(L.parseMoney("0").error, null);
});

test("parseMoney: accepts $ and commas, rejects junk and negatives", () => {
  assert.equal(L.parseMoney("$1,500").value, 1500);
  assert.equal(L.parseMoney("400.50").value, 400.5);
  assert.equal(L.parseMoney(".5").value, 0.5);
  for (const bad of ["-5", "abc", "1e3", "NaN", "Infinity", "4-00", "1.2.3", "$"]) {
    const r = L.parseMoney(bad);
    assert.equal(r.value, null, bad);
    assert.ok(r.error, bad);
  }
  assert.ok(L.parseMoney("99999999").error);
});

test("parseCount: whole positive people only", () => {
  assert.equal(L.parseCount("4").value, 4);
  assert.equal(L.parseCount("").value, null);
  for (const bad of ["0", "-1", "2.5", "x", "21"]) assert.ok(L.parseCount(bad).error, bad);
});

test("annual premium: $400 -> $4,800", () => {
  assert.equal(L.annualPremium(400), 4800);
  assert.equal(L.formatUSD(L.annualPremium(400)), "$4,800");
  assert.equal(L.annualPremium(0), 0);
  assert.equal(L.annualPremium(null), null);
  assert.equal(L.annualPremium(NaN), null);
  assert.equal(L.annualPremium(33.33), 399.96);
});

test("combined individual max requires both values", () => {
  assert.equal(L.combinedIndividualMax(4, 1500), 6000);
  assert.equal(L.combinedIndividualMax(null, 1500), null);
  assert.equal(L.combinedIndividualMax(4, null), null);
  assert.equal(L.combinedIndividualMax(3, 0), 0);
});

test("compareScenario: sign convention and incomplete input", () => {
  assert.equal(L.compareScenario(4800, 300, 2000).difference, 3100);
  assert.equal(L.compareScenario(4800, 300, 2000).verdict, "direct-less");
  assert.equal(L.compareScenario(600, 100, 2000).verdict, "insurance-less");
  assert.equal(L.compareScenario(600, 100, 2000).difference, -1300);
  assert.equal(L.compareScenario(1000, 0, 1000).verdict, "same");
  assert.equal(L.compareScenario(null, 0, 1000), null);
  assert.equal(L.compareScenario(1000, null, 1000), null);
  assert.equal(L.compareScenario(1000, 10, NaN), null);
});

test("formatUSD never yields NaN text", () => {
  assert.equal(L.formatUSD(NaN), "");
  assert.equal(L.formatUSD(null), "");
  assert.equal(L.formatUSD(12.5), "$12.50");
});

const situations = ["explore", "current", "parkview", "direct", "unsure", null];
const oons = ["yes", "no", "unsure", null];

test("every situation x OON branch produces complete results with no NaN/undefined", () => {
  for (const s of situations) for (const o of oons) for (const prem of [null, 0, 400]) {
    const r = L.buildResults({ situation: s, oon: o, monthlyPremium: prem, people: 4, perPersonMax: 1500, topics: C.topics.map((t) => t.id), planType: "hmo", carrier: "Delta Dental" }, C);
    const json = JSON.stringify(r);
    assert.ok(!/NaN|undefined/.test(json), `${s}/${o}/${prem}`);
    assert.ok(r.title && r.lead && r.guidance && r.oon.body);
    assert.equal(r.checklist.core.length, 6);
    assert.ok(r.steps.length >= 1);
    assert.equal(r.topics.length, C.topics.length);
  }
});

test("missing premium never shows $0", () => {
  const r = L.buildResults({ oon: "yes" }, C);
  assert.equal(r.cost.known, false);
  assert.equal(r.cost.annual, null);
  assert.ok(r.checklist.extra.some((q) => /each month/.test(q)));
});

test("zero premium is known and distinct from blank", () => {
  const r = L.buildResults({ monthlyPremium: 0 }, C);
  assert.equal(r.cost.known, true);
  assert.equal(r.cost.annual, 0);
});

test("OON rules match the brief", () => {
  assert.match(L.buildResults({ oon: "yes" }, C).oon.body, /may help pay/);
  assert.match(L.buildResults({ oon: "no" }, C).oon.body, /still have options/);
  assert.match(L.buildResults({ oon: "unsure" }, C).oon.body, /Ask your insurer/);
  assert.match(L.buildResults({}, C).oon.body, /Ask your insurer/);
});

test("direct-pay situation or topic opens Do the math", () => {
  assert.equal(L.buildResults({ situation: "direct" }, C).showMath, true);
  assert.equal(L.buildResults({ topics: ["direct-pay"] }, C).showMath, true);
  assert.equal(L.buildResults({ situation: "current" }, C).showMath, false);
});

test("copy never promises coverage, prices or bashes networks", () => {
  const all = JSON.stringify(C).toLowerCase();
  for (const bad of ["guaranteed coverage", "we accept all", "you will be covered", "free exam", "cancel your insurance", "better than in-network", "lower quality"]) {
    assert.ok(!all.includes(bad), bad);
  }
});

test("checklist text includes the six questions and disclaimer", () => {
  const r = L.buildResults({ oon: "unsure" }, C);
  const t = L.checklistText(r, "Parkview Pediatric Dentistry");
  assert.match(t, /1\. Does my specific plan/);
  assert.match(t, /6\. What does the plan cost/);
  assert.match(t, /General education only/);
});

test("follow-up validation: required fields, contact method rules, consent", () => {
  let v = L.validateFollowUp({});
  assert.equal(v.ok, false);
  assert.ok(v.errors.firstName && v.errors.contactMethod && v.errors.consent);
  v = L.validateFollowUp({ firstName: "Ana", contactMethod: "text", phone: "555", consent: true });
  assert.ok(v.errors.phone);
  v = L.validateFollowUp({ firstName: "Ana", contactMethod: "call", phone: "(806) 555-0123", consent: true });
  assert.equal(v.ok, true);
  v = L.validateFollowUp({ firstName: "Ana", contactMethod: "email", email: "nope", consent: true });
  assert.ok(v.errors.email);
  v = L.validateFollowUp({ firstName: "Ana", contactMethod: "email", email: "ana@example.com", consent: false });
  assert.ok(v.errors.consent);
  assert.equal(L.normalizePhone("1-806-555-0123"), "(806) 555-0123");
  assert.equal(L.normalizePhone("055-555-0123"), null);
});

test("follow-up payload is minimal and answers are opt-in", () => {
  const f = { firstName: "  Ana ", contactMethod: "call", phone: "8065550123", email: "", helpWith: ["schedule"], includeAnswers: false, consent: true };
  const p = L.followUpPayload(f, "Reason: x");
  assert.equal(p.firstName, "Ana");
  assert.equal(p.phone, "(806) 555-0123");
  assert.equal(p.answers, "");
  assert.deepEqual(Object.keys(p).sort(), ["answers", "bestTime", "consent", "consentText", "contactMethod", "email", "family", "firstName", "helpWith", "phone", "source", "submittedAt"].sort());
  assert.equal(L.followUpPayload(Object.assign({}, f, { includeAnswers: true }), "Reason: x").answers, "Reason: x");
});

test("answers summary is readable and omits unknowns", () => {
  const t = L.answersSummary({ situation: "explore", oon: "yes", monthlyPremium: 400, topics: ["schedule", "scheduling"] }, C);
  assert.match(t, /Reason: Exploring new insurance options/);
  assert.match(t, /\$400\/month \(\$4,800\/year\)/);
  assert.ok(!/undefined|null|NaN/.test(t));
  assert.equal(L.answersSummary({}, C), "");
});


test("each journey gets its own title, steps and featured terms", () => {
  const seen = new Set();
  for (const j of ["explore", "current", "parkview", "direct", "unsure"]) {
    const r = L.buildResults({ situation: j }, C);
    assert.ok(!seen.has(r.title)); seen.add(r.title);
    assert.ok(r.steps.length >= 3, j);
    assert.equal(r.terms.length, 4, j);
    assert.ok(r.terms.every((t) => t.term && t.simple && t.example), j);
  }
  assert.match(L.buildResults({ situation: "parkview" }, C).steps.join(" "), /claims are paid/);
  assert.match(L.buildResults({ situation: "explore" }, C).steps.join(" "), /Summary of Benefits for each plan/);
});

test("every question step offers an 'I'm not sure' choice", () => {
  assert.ok(C.situations.some((x) => /not sure/i.test(x.label)));
  assert.ok(C.planTypes.some((x) => /not sure/i.test(x.label)));
  assert.ok(C.oonOptions.some((x) => /not sure/i.test(x.label)));
  assert.ok(C.topics.some((x) => /not sure/i.test(x.label)));
});

test("glossary examples are labelled illustrative and arithmetic is right", () => {
  assert.match(C.glossaryNote, /illustration only/);
  const oon = C.glossary.find((g) => g.id === "oon").example;
  assert.match(oon, /\$150/); assert.match(oon, /\$96/); assert.match(oon, /\$54/);
  assert.equal(150 - 0.8 * 120, 54);
  assert.match(C.glossary.find((g) => g.id === "premium").example, /\$720/);
});

test("tone: no defensive phrasing about out of network", () => {
  const all = JSON.stringify(C).toLowerCase();
  for (const bad of ["doesn't decide where your child is seen", "insurance companies dictate", "we don't take insurance", "unfortunately"]) {
    assert.ok(!all.includes(bad), bad);
  }
});

const T = require("../src/track.js");
test("tracking allow-list drops anything not explicitly allowed", () => {
  assert.equal(T.sanitize("made_up_event", {}), null);
  assert.deepEqual(T.sanitize("step_view", { step: "2", carrier: "Delta Dental" }), { step: "2" });
  assert.deepEqual(T.sanitize("step_view", { step: "400" }), {});
  assert.deepEqual(T.sanitize("cta_click", { cta: "call", where: "results", phone: "8065550123" }), { cta: "call", where: "results" });
  assert.deepEqual(T.sanitize("navigator_complete", { journey: "explore", oon: "yes", premium: 400 }), { journey: "explore" });
  // no allowed value anywhere can carry free text or numbers beyond step indexes
  for (const [, spec] of Object.entries(T.EVENTS)) for (const [, vals] of Object.entries(spec)) for (const v of vals) assert.match(v, /^[a-z0-9-]{1,20}$/);
});

test("checklist text includes journey terms and next steps", () => {
  const r = L.buildResults({ situation: "parkview" }, C);
  const t = L.checklistText(r, "Parkview Pediatric Dentistry", C);
  assert.match(t, /Words worth knowing:/);
  assert.match(t, /Out-of-network benefits:/);
  assert.match(t, /My next steps:/);
  assert.match(t, /illustration only/);
});

test("call-to-action content: billing facts, team offer, nudges and text labels for every journey", () => {
  assert.match(JSON.stringify(C.billing), /assignment of benefits/);
  assert.match(JSON.stringify(C.billing), /Cherry and CareCredit/);
  assert.doesNotMatch(JSON.stringify(C.billing).toLowerCase(), /guarantee|will cover|fully covered|free/);
  assert.doesNotMatch(JSON.stringify(C), /Chloe|Paula|Alyssa|\{team\}/);
  for (const s of C.situations) {
    assert.ok(C.nudges[s.id], "nudge for " + s.id);
    assert.ok(C.smsJourney[s.id], "text label for " + s.id);
  }
  assert.deepEqual(T.sanitize("cta_click", { cta: "appointment", where: "results" }), { cta: "appointment", where: "results" });
  assert.deepEqual(T.sanitize("cta_click", { cta: "reach-out", where: "landing" }), { cta: "reach-out", where: "landing" });
});
