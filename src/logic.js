/*
 * Pure calculation and results logic. No DOM, no network, no storage.
 * Tested in tests/logic.test.js.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NAV_LOGIC = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var MAX_MONEY = 10000000; // sanity ceiling: $10M

  /**
   * Parse a currency field.
   * Returns { value: number|null, error: string|null }.
   * Blank -> unknown (null). "0" -> 0 (distinct from blank).
   */
  function parseMoney(raw) {
    if (raw === null || raw === undefined) return { value: null, error: null };
    var s = String(raw).trim();
    if (s === "") return { value: null, error: null };
    s = s.replace(/[$,\s]/g, "");
    if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) {
      return { value: null, error: "Enter a dollar amount, like 400." };
    }
    var n = Number(s);
    if (!isFinite(n) || n < 0) return { value: null, error: "Enter a dollar amount, like 400." };
    if (n > MAX_MONEY) return { value: null, error: "That number looks too large. Please double-check it." };
    return { value: Math.round(n * 100) / 100, error: null };
  }

  /** Whole number of people, 1 to 20. Blank -> unknown. */
  function parseCount(raw) {
    if (raw === null || raw === undefined) return { value: null, error: null };
    var s = String(raw).trim();
    if (s === "") return { value: null, error: null };
    if (!/^\d+$/.test(s)) return { value: null, error: "Enter a whole number, like 4." };
    var n = Number(s);
    if (n < 1) return { value: null, error: "Enter at least 1 person." };
    if (n > 20) return { value: null, error: "Enter 20 or fewer people." };
    return { value: n, error: null };
  }

  function formatUSD(n, opts) {
    if (n === null || n === undefined || !isFinite(n)) return "";
    var cents = opts && opts.cents;
    if (!cents && Math.round(n) !== n) cents = true;
    return n.toLocaleString("en-US", {
      style: "currency", currency: "USD",
      minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0,
    });
  }

  /** Annual household premium = monthly x 12. Null if unknown. */
  function annualPremium(monthly) {
    if (monthly === null || monthly === undefined || !isFinite(monthly) || monthly < 0) return null;
    return Math.round(monthly * 12 * 100) / 100;
  }

  /**
   * Illustrative sum of individual annual maximums. NOT a shared family
   * benefit and NOT expected reimbursement. Null unless both are known.
   */
  function combinedIndividualMax(people, perPersonMax) {
    if (!people || people < 1 || perPersonMax === null || perPersonMax === undefined) return null;
    if (!isFinite(perPersonMax) || perPersonMax < 0) return null;
    return Math.round(people * perPersonMax * 100) / 100;
  }

  /**
   * Scenario comparison. Every input must be supplied by the parent;
   * nothing is estimated. difference > 0 means direct pay costs less in
   * this scenario; < 0 means insurance costs less.
   */
  function compareScenario(annualPrem, oopWithInsurance, directPay) {
    var vals = [annualPrem, oopWithInsurance, directPay];
    for (var i = 0; i < vals.length; i++) {
      var v = vals[i];
      if (v === null || v === undefined || !isFinite(v) || v < 0) return null;
    }
    var withIns = Math.round((annualPrem + oopWithInsurance) * 100) / 100;
    var diff = Math.round((withIns - directPay) * 100) / 100;
    return {
      withInsurance: withIns,
      directPay: directPay,
      difference: diff,
      verdict: diff > 0 ? "direct-less" : diff < 0 ? "insurance-less" : "same",
    };
  }

  /**
   * Turn answers into a results model. `answers` shape:
   * { situation, carrier, planType, oon, monthlyPremium, people, perPersonMax, topics[] }
   */
  function buildResults(a, C) {
    a = a || {};
    var situation = C.resultTitles[a.situation] ? a.situation : "unsure";
    var oonKey = a.oon === "yes" || a.oon === "no" ? a.oon : "unsure";
    var topics = (a.topics || []).filter(function (t) { return C.topicAnswers[t]; });

    var cost = { annual: annualPremium(a.monthlyPremium), monthly: a.monthlyPremium, combined: null, people: a.people, perPersonMax: a.perPersonMax };
    cost.combined = combinedIndividualMax(a.people, a.perPersonMax);
    cost.known = cost.annual !== null;

    // Contextual checklist additions, built from the parent's own answers.
    var extra = [];
    var carrierName = a.carrier && a.carrier !== "Other" && a.carrier !== "Not sure" ? a.carrier : "";
    if (oonKey !== "yes") {
      extra.push("If my plan has no out-of-network benefits, are there other plan options (for example, a PPO) available to my family this year?");
    }
    if (oonKey === "yes") {
      extra.push("For out-of-network care, does the plan pay me or the dentist, and how do I submit a claim?");
    }
    if (a.planType === "hmo") {
      extra.push("Does my HMO/DHMO plan require an assigned dentist, and does it pay anything if we choose a different dentist?");
    }
    if (a.planType === "unsure" || !a.planType) {
      extra.push("What type of dental plan do we have (PPO, HMO/DHMO or other)?");
    }
    extra.push("My plan says preventive care is covered at 100%. Is that 100% of the provider's actual fee or your plan's allowable amount?");
    if (carrierName) {
      extra.push("I know my plan is through " + carrierName + ". Which specific plan do we have, and where can I read its Summary of Benefits?");
    }
    if (!cost.known) {
      extra.push("How much does my household pay for dental coverage each month, after any employer contribution?");
    }
    if (a.perPersonMax === null || a.perPersonMax === undefined) {
      extra.push("What is the annual maximum for each covered person, and how much of it has been used this year?");
    }
    if (topics.indexOf("treatment") !== -1) {
      extra.push("Are there waiting periods or pre-treatment estimates required before larger treatment?");
    }
    if (topics.indexOf("routine-cost") !== -1) {
      extra.push("How many checkups, cleanings and X-rays per year does the plan cover for children, and at what ages?");
    }
    if (situation === "current") {
      extra.push("How much of this year's annual maximum has been used for each person, and does any unused amount carry over?");
    }
    if (situation === "parkview") {
      extra.push("If my child sees an out-of-network pediatric dentist, how do I file a claim, and will the plan pay me or the office?");
    }
    if (situation === "explore") {
      extra.push("If I compare two plans, what is the total yearly premium for each, and how do their out-of-network benefits differ?");
    }

    // Next steps: specific, ordered actions for this journey.
    var oonStep = oonKey === "yes"
      ? "Ask your insurer for the out-of-network percentages and allowable amounts for children's checkups, cleanings and fillings."
      : oonKey === "no"
      ? "Confirm with your insurer that your plan has no out-of-network benefits. If so, note it as something to change at your next enrollment."
      : "Call the member services number on your insurance card (or ask HR) and ask: \"Does my plan include out-of-network dental benefits?\"";
    var premiumStep = "Find your monthly dental premium on a pay stub or in your benefits portal. If it comes out of each paycheck, multiply by paychecks per year and divide by 12.";
    var talkStep = "Call or text our team. We'll help you understand how your benefits may apply at Parkview, with no obligation.";
    var steps = [];
    if (situation === "explore") {
      steps.push("Get the Summary of Benefits for each plan option from HR or your benefits portal.");
      steps.push("For each plan, note the yearly premium, out-of-network benefits, coverage percentages, deductible and annual maximum.");
      steps.push("Ask the six questions in your checklist, starting with \"Does this plan include out-of-network dental benefits?\"");
      if (!cost.known) steps.push(premiumStep);
      steps.push("Want a second set of eyes before your enrollment deadline? Call or text our team and we'll walk through your options with you.");
    } else if (situation === "current") {
      steps.push("Find your Summary of Benefits in your benefits portal, insurer app or from HR.");
      steps.push(oonStep);
      steps.push("Check how much of each person's annual maximum is left this year. Unused benefits often don't carry over.");
      steps.push("Ask about waiting periods and frequency limits before scheduling bigger treatment.");
      if (!cost.known) steps.push(premiumStep);
      steps.push(talkStep);
    } else if (situation === "parkview") {
      steps.push(oonStep);
      steps.push("Ask how out-of-network claims are paid: to you after the visit, or to the office.");
      steps.push("Call or text our team with the name of your plan. We'll help you understand how your benefits may apply before your visit.");
      steps.push("Schedule your child's visit. You don't need every answer first.");
    } else if (situation === "direct") {
      if (!cost.known) steps.push(premiumStep);
      steps.push("Open \"Do the math\" below and compare a full year with insurance against paying directly.");
      steps.push("Ask our team about Parkview's fees for the routine care your family usually needs.");
      steps.push("Leave room for the unexpected. Insurance can matter most when bigger treatment comes up.");
    } else {
      steps.push("Read \"Words worth knowing\" below. Each term has a quick example.");
      steps.push("Find your Summary of Benefits in your benefits portal, insurer app or from HR.");
      steps.push(oonStep);
      steps.push(talkStep);
    }
    if (situation !== "direct" && topics.indexOf("direct-pay") !== -1) steps.push("Open \"Do the math\" below and compare a full year with insurance against paying directly.");

    var termIds = (C.journeyTerms && C.journeyTerms[situation]) || [];
    var terms = termIds.map(function (id) { return C.glossary.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean);

    return {
      situation: situation,
      title: C.resultTitles[situation].title,
      lead: C.resultTitles[situation].lead,
      guidance: C.situationGuidance[situation],
      oon: { key: oonKey, tone: C.oon[oonKey].tone, label: C.oon[oonKey].label, body: C.oon[oonKey].body },
      cost: cost,
      topics: topics.map(function (t) {
        var lbl = (C.topics.filter(function (x) { return x.id === t; })[0] || {}).label;
        return { id: t, label: lbl, answer: C.topicAnswers[t] };
      }),
      checklist: { core: C.sixQuestions.slice(), extra: extra },
      steps: steps,
      terms: terms,
      showMath: situation === "direct" || topics.indexOf("direct-pay") !== -1,
    };
  }

  function checklistText(results, practiceName, C) {
    var lines = ["Questions to ask about my dental plan", ""];
    results.checklist.core.forEach(function (q, i) { lines.push((i + 1) + ". " + q); });
    if (results.checklist.extra.length) {
      lines.push("", "Also ask:");
      results.checklist.extra.forEach(function (q) { lines.push("- " + q); });
    }
    if (results.terms && results.terms.length) {
      lines.push("", "Words worth knowing:");
      results.terms.forEach(function (t) { lines.push("- " + t.term + ": " + t.simple + " Example: " + t.example); });
      if (C && C.glossaryNote) lines.push("  (" + C.glossaryNote + ")");
    }
    if (results.steps && results.steps.length) {
      lines.push("", "My next steps:");
      results.steps.forEach(function (st, i) { lines.push((i + 1) + ". " + st); });
    }
    lines.push("", "From the " + practiceName + " Dental Benefits Navigator. General education only; your plan documents and insurer determine benefits.");
    return lines.join("\n");
  }

  /** US phone: 10 digits (optionally leading 1). Returns formatted or null. */
  function normalizePhone(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (d.length === 11 && d[0] === "1") d = d.slice(1);
    if (d.length !== 10 || d[0] === "0" || d[0] === "1") return null;
    return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  }

  function validEmail(raw) {
    var s = String(raw || "").trim();
    return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  }

  /**
   * Validate the optional follow-up form.
   * f: { firstName, contactMethod: call|text|email, phone, email, consent }
   * Returns { ok, errors: {field: message} }.
   */
  function validateFollowUp(f) {
    var e = {};
    var name = String(f.firstName || "").trim();
    if (!name) e.firstName = "Please tell us what to call you.";
    else if (name.length > 60) e.firstName = "Please use 60 characters or fewer.";
    if (["call", "text", "email"].indexOf(f.contactMethod) === -1) e.contactMethod = "Choose how you'd like us to reach you.";
    if (f.contactMethod === "call" || f.contactMethod === "text") {
      if (!normalizePhone(f.phone)) e.phone = "Enter a 10-digit phone number, like (806) 555-0123.";
    }
    if (f.contactMethod === "email") {
      if (!validEmail(f.email)) e.email = "Enter an email address, like name@example.com.";
    }
    if (f.phone && String(f.phone).trim() && !normalizePhone(f.phone) && !e.phone) e.phone = "Enter a 10-digit phone number, like (806) 555-0123.";
    if (f.email && String(f.email).trim() && !validEmail(f.email) && !e.email) e.email = "Enter an email address, like name@example.com.";
    if (!f.consent) e.consent = "Please check this box so we're allowed to contact you.";
    return { ok: Object.keys(e).length === 0, errors: e };
  }

  /** Build the minimal payload sent to the practice. No clinical fields exist. */
  function followUpPayload(f, answersSummary) {
    return {
      firstName: String(f.firstName || "").trim().slice(0, 60),
      contactMethod: f.contactMethod,
      phone: normalizePhone(f.phone) || "",
      email: validEmail(f.email) ? String(f.email).trim() : "",
      bestTime: f.bestTime || "any",
      family: f.family || "",
      helpWith: (f.helpWith || []).slice(),
      answers: f.includeAnswers ? (answersSummary || "") : "",
      consent: "yes",
      consentText: f.consentText || "",
      source: "Dental Benefits Navigator",
      submittedAt: new Date().toISOString(),
    };
  }

  /** Plain-language summary of questionnaire answers, for staff (opt-in). */
  function answersSummary(a, C) {
    function label(list, id) { var x = list.filter(function (o) { return o.id === id; })[0]; return x ? x.label : ""; }
    var out = [];
    if (a.situation) out.push("Reason: " + label(C.situations, a.situation));
    if (a.carrier) out.push("Insurance company: " + a.carrier);
    if (a.planType) out.push("Plan type: " + label(C.planTypes, a.planType));
    if (a.oon) out.push("Out-of-network benefits: " + label(C.oonOptions, a.oon));
    var ap = annualPremium(a.monthlyPremium);
    if (ap !== null) out.push("Household premium: " + formatUSD(a.monthlyPremium) + "/month (" + formatUSD(ap) + "/year)");
    if (a.people) out.push("People covered: " + a.people);
    if (a.perPersonMax !== null && a.perPersonMax !== undefined) out.push("Annual max per person: " + formatUSD(a.perPersonMax));
    if (a.topics && a.topics.length) out.push("Questions: " + a.topics.map(function (t) { return label(C.topics, t); }).join("; "));
    return out.join("\n");
  }

  return {
    normalizePhone: normalizePhone, validEmail: validEmail, validateFollowUp: validateFollowUp,
    followUpPayload: followUpPayload, answersSummary: answersSummary,
    parseMoney: parseMoney, parseCount: parseCount, formatUSD: formatUSD,
    annualPremium: annualPremium, combinedIndividualMax: combinedIndividualMax,
    compareScenario: compareScenario, buildResults: buildResults, checklistText: checklistText,
  };
});
