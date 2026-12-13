/*
 * Parkview Dental Benefits Navigator: UI.
 * State lives in memory only. Nothing is written to storage, cookies, the URL
 * or the network. Browser history entries hold only the screen name/step.
 */
(function () {
  "use strict";
  var CFG = window.NAV_CONFIG || {};
  var T = window.NAV_TRACK || { track: function () {}, trackOnce: function () {}, init: function () {}, reset: function () {} };
  var analyticsOn = !!(CFG.analytics && CFG.analytics.provider && CFG.analytics.provider !== "none");
  var C = window.NAV_CONTENT;
  var L = window.NAV_LOGIC;

  // ---------- helpers ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function scrollTop() { window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); }
  function teamNames() {
    var t = CFG.benefitsTeam || [];
    if (!t.length) return "our benefits team";
    if (t.length === 1) return t[0];
    return t.slice(0, -1).join(", ") + " or " + t[t.length - 1];
  }

  var toastTimer;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? okMsg : "Couldn't copy automatically. Please select and copy the text.");
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
    } else fallback();
  }

  function shareUrl() {
    return CFG.shareUrl || (location.origin + location.pathname);
  }
  function shareApp() {
    var data = {
      title: "Dental Benefits Navigator",
      text: "This free 2-minute tool helped me understand our dental benefits and what to ask. No sign-up, and nothing you enter is saved.",
      url: shareUrl(),
    };
    if (navigator.share) {
      navigator.share(data).catch(function (err) {
        if (!err || err.name !== "AbortError") copyText(data.text + " " + data.url, "Link copied. Paste it in a text or email.");
      });
    } else {
      copyText(data.text + " " + data.url, "Link copied. Paste it in a text or email.");
    }
  }

  // ---------- state (memory only) ----------
  function freshState() {
    return {
      situation: null, carrier: "", planType: null, oon: null,
      monthlyRaw: "", peopleRaw: "", maxRaw: "", topics: [],
      math: { premiumRaw: null, oopRaw: "", directRaw: "" },
    };
  }
  var S = freshState();
  var step = 0;

  // ---------- static bindings ----------
  function bindStatic() {
    var map = { practiceName: CFG.practiceName, city: CFG.city, privacy: analyticsOn ? C.privacyWithAnalytics : C.privacy, disclaimer: C.disclaimer, glossaryNote: C.glossaryNote };
    $all("[data-bind]").forEach(function (el) {
      var v = map[el.getAttribute("data-bind")];
      if (v) el.textContent = v;
    });
    if (CFG.previewBanner) $("#preview-ribbon").hidden = false;

    $("#myth-grid").innerHTML = C.myths.map(function (m, i) {
      return '<li><button type="button" class="myth" aria-expanded="false" aria-controls="myth-' + i + '">' +
        '<span class="myth-tag">Assumption</span><span class="myth-text">' + esc(m.myth) + '</span>' +
        '<span class="myth-truth" id="myth-' + i + '"><span class="myth-tag tag-truth">What to check</span>' + esc(m.truth) + '</span>' +
        '<span class="myth-flip" aria-hidden="true">Tap to reveal</span></button></li>';
    }).join("");
    $all(".myth").forEach(function (b) {
      b.addEventListener("click", function () {
        var open = b.getAttribute("aria-expanded") === "true";
        b.setAttribute("aria-expanded", String(!open));
      });
    });

    $("#glossary-landing").innerHTML = glossaryHTML(C.glossary, "landing", -1);
    wireGlossary($("#glossary-landing"), "landing");
    $("#faq-list").innerHTML = C.faqs.map(function (f) {
      return "<details><summary>" + esc(f.q) + "</summary><p>" + esc(f.a) + "</p></details>";
    }).join("");
    $all("#faq-list details").forEach(function (d, i) {
      d.addEventListener("toggle", function () { if (d.open) T.trackOnce("faq" + i, "faq_open", { item: String(i + 1) }); });
    });
    $("#landing-contact").insertAdjacentHTML("beforeend", contactButtons().replace(/btn-primary/g, "btn-ghost"));
    $("#landing-team").innerHTML = teamBadges() + "<p>" + esc(C.reviewOffer.body) + "</p>";
    $("#billing-landing").innerHTML = billingHTML("div");
    buildActionBar();

    $("#six-list").innerHTML = C.sixQuestions.map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("");

    setupVideo();
  }

  function videoEmbed(url) {
    if (!url) return null;
    var m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/);
    if (m) return "https://www.youtube-nocookie.com/embed/" + m[1] + "?rel=0";
    m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return "https://player.vimeo.com/video/" + m[1] + "?dnt=1";
    return null;
  }

  var videoSrc = null;
  function setupVideo() {
    videoSrc = videoEmbed(CFG.video && CFG.video.url);
    // While in preview, show where the video will go so the layout can be reviewed.
    var placeholder = !videoSrc && CFG.previewBanner && CFG.video && CFG.video.previewPlaceholder;
    if (!videoSrc && !placeholder) return; // no video yet: hero shows the three questions instead
    $("#hero-video").hidden = false;
    if (placeholder) {
      $("#hero-video").classList.add("is-placeholder");
      $(".video-poster-text").textContent = "Preview: Dr. Dusty's video will play here";
      $("#video-load").addEventListener("click", function () { toast("Add the video link in config.js to turn this on."); });
    } else {
      $("#watch-cta").hidden = false;
      $("#questions-cta").hidden = true;
    }
    // The three questions move to their own band just below the hero.
    $("#three-host").appendChild($(".hero-card"));
    $("#three-band").hidden = false;
    document.body.classList.add("has-video");
    if (!placeholder) $(".video-poster-text").textContent = CFG.video.title || "Watch the video";
    if (CFG.video.length) $("#video-len").textContent = " \u00b7 " + CFG.video.length;
    if (CFG.video.poster) { var img = $("#poster-img"); img.src = CFG.video.poster; img.hidden = false; }
    $("#video-load").addEventListener("click", playVideo);
  }

  function playVideo() {
    if (!videoSrc) return;
    T.trackOnce("video", "video_play", {});
    var frame = $("#video-frame");
    if (frame.querySelector("iframe")) return;
    var f = document.createElement("iframe");
    f.src = videoSrc + (videoSrc.indexOf("?") > -1 ? "&" : "?") + "autoplay=1";
    f.title = (CFG.video && CFG.video.title) || "Video";
    f.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    f.setAttribute("allowfullscreen", "");
    f.referrerPolicy = "strict-origin";
    frame.innerHTML = "";
    frame.appendChild(f);
    f.focus();
  }

  // ---------- plain-language terms ----------
  function glossaryHTML(list, where, openIndex) {
    return list.map(function (g, i) {
      return '<details class="term" data-term="' + esc(g.id) + '"' + (i === openIndex ? " open" : "") + '><summary><span class="term-name">' + esc(g.term) + "</span></summary>" +
        '<div class="term-body"><p>' + esc(g.simple) + '</p><p class="term-example"><span class="term-ex-label">Example</span>' + esc(g.example) + "</p></div></details>";
    }).join("");
  }
  function wireGlossary(root, where) {
    $all("details.term", root).forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) T.trackOnce("term-" + where + "-" + d.dataset.term, "term_open", { term: d.dataset.term, where: where });
      });
    });
  }

  // Phone-only bar on the results screen: call, or jump to the follow-up form.
  function buildActionBar() {
    var c = CFG.contact || {}, items = [];
    if (c.phoneHref) items.push('<a class="btn btn-primary" data-cta="call" href="tel:' + esc(c.phoneHref) + '">Call us</a>');
    if (fuEnabled()) items.push('<button type="button" class="btn btn-ghost" data-scroll="follow-up">Message us</button>');
    else if (c.smsHref) items.push('<a class="btn btn-ghost" data-cta="text" href="' + esc(smsLink()) + '">Text us</a>');
    else items.push('<button type="button" class="btn btn-ghost" data-scroll="follow-up">Get help</button>');
    $("#action-bar").innerHTML = items.join("");
  }

  // ---------- views & history ----------
  function show(view, opts) {
    ["landing", "quiz", "results"].forEach(function (v) { $("#view-" + v).hidden = v !== view; });
    document.body.setAttribute("data-view", view);
    $("#action-bar").hidden = view !== "results";
    if (!(opts && opts.fromHistory)) {
      history.pushState({ v: view, step: step }, "", location.pathname);
    }
    if (!(opts && opts.noScroll)) scrollTop();
    if (view === "quiz") focusHeading("#quiz-heading");
    if (view === "results") focusHeading("#results-title");
  }

  window.addEventListener("popstate", function (e) {
    var st = e.state;
    if (!st || !st.v) return; // in-page anchor jumps carry no state
    if (st.v === "quiz") { step = st.step || 0; renderStep(); show("quiz", { fromHistory: true }); }
    else if (st.v === "results") { renderResults(); show("results", { fromHistory: true }); }
    else show("landing", { fromHistory: true });
  });

  var runId = 0;
  function startQuiz(from) {
    runId++;
    T.track("navigator_start", { from: from || "hero" });
    step = 0;
    renderStep();
    show("quiz");
  }

  function restart() {
    runId++;
    T.track("navigator_start", { from: "results-restart" });
    S = freshState();
    S.fu = freshFU();
    step = 0;
    renderStep();
    show("quiz");
    toast("Answers cleared. Starting fresh.");
  }

  // ---------- questionnaire ----------
  var STEPS = [
    { id: "situation", title: "What brings you here today?", sub: "We'll tailor your results to where you are." },
    { id: "plan", title: "What do you know about your plan?", sub: "Share what you know. \"I'm not sure\" is a perfectly good answer." },
    { id: "cost", title: "What does dental coverage cost your family?", sub: "Optional. Leave anything blank you don't know. We'll show you how to find it." },
    { id: "topics", title: "What can we help you understand?", sub: "Pick as many as you like." },
  ];

  function radioCards(name, options, current, cls) {
    return '<div class="choice-grid ' + (cls || "") + '">' + options.map(function (o) {
      var id = name + "-" + o.id;
      return '<label class="choice" for="' + id + '">' +
        '<input type="radio" name="' + name + '" id="' + id + '" value="' + esc(o.id) + '"' + (current === o.id ? " checked" : "") + ">" +
        '<span class="choice-body"><span class="choice-label">' + esc(o.label) + "</span>" +
        (o.hint ? '<span class="choice-hint">' + esc(o.hint) + "</span>" : "") + "</span>" +
        '<span class="choice-check" aria-hidden="true"></span></label>';
    }).join("") + "</div>";
  }

  function moneyField(id, label, help, value) {
    return '<div class="field">' +
      '<label for="' + id + '">' + label + "</label>" +
      (help ? '<p class="help" id="' + id + '-help">' + help + "</p>" : "") +
      '<div class="input-affix"><span aria-hidden="true">$</span>' +
      '<input id="' + id + '" name="' + id + '" type="text" inputmode="decimal" autocomplete="off" placeholder="Leave blank if unsure" value="' + esc(value) + '" aria-describedby="' + id + '-help ' + id + '-err"></div>' +
      '<p class="error" id="' + id + '-err" aria-live="polite"></p></div>';
  }

  // Step wording adapts to the journey chosen in step 1.
  var STEP_COPY = {
    explore: {
      plan: ["What do you know about the plan you're considering?", "If you're comparing several, start with the one you're leaning toward. \"I'm not sure\" is a perfectly good answer."],
      cost: ["What would the plan cost your family?", "Optional. Your enrollment materials usually list the premium per paycheck."],
    },
    current: {
      plan: ["What do you know about your current plan?", "Your insurance card or benefits portal can help. \"I'm not sure\" is a perfectly good answer."],
      cost: ["What does your plan cost your family today?", "Optional. Leave anything blank you don't know. We'll show you how to find it."],
    },
    parkview: {
      plan: ["Tell us about your plan", "This helps us show how it may work at Parkview. \"I'm not sure\" is a perfectly good answer."],
    },
    direct: {
      plan: ["Do you have dental insurance now?", "If not, just tap Skip. If you do, share what you know."],
      cost: ["What does dental coverage cost your family?", "Optional, but it's the first number in the comparison."],
    },
  };
  function stepCopy(s) {
    var j = STEP_COPY[S.situation] && STEP_COPY[S.situation][s.id];
    return j ? { title: j[0], sub: j[1] } : { title: s.title, sub: s.sub };
  }

  function stepHTML(i) {
    var s = Object.assign({}, STEPS[i], stepCopy(STEPS[i]));
    var h = '<div class="step" data-step="' + s.id + '">' +
      '<h1 class="step-title" id="quiz-heading" tabindex="-1">' + esc(s.title) + "</h1>" +
      '<p class="step-sub">' + esc(s.sub) + "</p>";

    if (s.id === "situation") {
      h += '<fieldset><legend class="sr-only">' + esc(s.title) + "</legend>" + radioCards("situation", C.situations, S.situation, "stack") + "</fieldset>";
    }

    if (s.id === "plan") {
      var opts = ['<option value="">Choose one (optional)</option>'].concat(C.carriers.map(function (c) {
        return '<option' + (S.carrier === c ? " selected" : "") + ">" + esc(c) + "</option>";
      }), ['<option' + (S.carrier === "Other" ? " selected" : "") + ">Other</option>", '<option' + (S.carrier === "Not sure" ? " selected" : "") + ">Not sure</option>"]);
      h += '<div class="field"><label for="carrier">Insurance company</label>' +
        '<p class="help" id="carrier-help">Listed alphabetically. The same company can offer very different plans, so this alone doesn\'t tell us your benefits.</p>' +
        '<select id="carrier" name="carrier" aria-describedby="carrier-help">' + opts.join("") + "</select></div>";
      h += '<fieldset class="field"><legend>Plan type</legend>' + radioCards("planType", C.planTypes, S.planType, "chips") + "</fieldset>";
      h += '<fieldset class="field"><legend>Does your plan include <strong>out-of-network</strong> dental benefits?</legend>' +
        '<p class="help">Many PPO plans do, but rules vary from plan to plan. This is the most important thing to know.</p>' +
        radioCards("oon", C.oonOptions, S.oon, "chips") + "</fieldset>";
      h += '<p class="note">Have Medicaid or CHIP? Those work differently from private insurance. This tool focuses on private dental benefits, and our office is happy to answer questions about the others.</p>';
    }

    if (s.id === "cost") {
      h += moneyField("monthly", "Monthly dental premium your household pays",
        "Only your share, not your employer's. If it comes out of each paycheck, check your pay stub or benefits portal.", S.monthlyRaw);
      h += '<div class="field"><label for="people">People covered by the plan</label>' +
        '<p class="help" id="people-help">Including you, if you\'re covered.</p>' +
        '<input id="people" name="people" type="text" inputmode="numeric" autocomplete="off" placeholder="Leave blank if unsure" value="' + esc(S.peopleRaw) + '" aria-describedby="people-help people-err" class="input-short">' +
        '<p class="error" id="people-err" aria-live="polite"></p></div>';
      h += moneyField("max", "Annual maximum per person",
        "The most the plan pays for each person in a year. Often listed in your Summary of Benefits.", S.maxRaw);
      h += '<div class="live-calc" id="live-calc" aria-live="polite"></div>';
    }

    if (s.id === "topics") {
      h += '<fieldset><legend class="sr-only">' + esc(s.title) + '</legend><div class="choice-grid two">' + C.topics.map(function (t) {
        var id = "topic-" + t.id;
        return '<label class="choice" for="' + id + '"><input type="checkbox" name="topics" id="' + id + '" value="' + t.id + '"' +
          (S.topics.indexOf(t.id) > -1 ? " checked" : "") + '><span class="choice-body"><span class="choice-label">' + esc(t.label) +
          '</span></span><span class="choice-check box" aria-hidden="true"></span></label>';
      }).join("") + "</div></fieldset>";
      h += '<p class="note">Please don\'t share details about your child\'s health here. Our team is glad to talk through anything specific.</p>';
    }
    return h + "</div>";
  }

  function readStep() {
    var f = $("#quiz-form");
    var id = STEPS[step].id;
    if (id === "situation") { var r = f.querySelector('input[name="situation"]:checked'); S.situation = r ? r.value : null; }
    if (id === "plan") {
      S.carrier = f.carrier.value;
      var p = f.querySelector('input[name="planType"]:checked'); S.planType = p ? p.value : null;
      var o = f.querySelector('input[name="oon"]:checked'); S.oon = o ? o.value : null;
    }
    if (id === "cost") { S.monthlyRaw = f.monthly.value; S.peopleRaw = f.people.value; S.maxRaw = f.max.value; }
    if (id === "topics") { S.topics = $all('input[name="topics"]:checked', f).map(function (x) { return x.value; }); }
  }

  function stepAnswered() {
    var id = STEPS[step].id;
    if (id === "situation") return !!S.situation;
    if (id === "plan") return !!(S.carrier || S.planType || S.oon);
    if (id === "cost") return !!(S.monthlyRaw.trim() || S.peopleRaw.trim() || S.maxRaw.trim());
    if (id === "topics") return S.topics.length > 0;
    return true;
  }

  function costErrors(showAll) {
    var res = { monthly: L.parseMoney(S.monthlyRaw), people: L.parseCount(S.peopleRaw), max: L.parseMoney(S.maxRaw) };
    var bad = false;
    ["monthly", "people", "max"].forEach(function (k) {
      var input = $("#" + k), err = $("#" + k + "-err");
      if (!input) return;
      var e = res[k].error;
      if (e) bad = true;
      if (showAll || input.dataset.touched) {
        err.textContent = e || "";
        input.setAttribute("aria-invalid", e ? "true" : "false");
      }
    });
    return { bad: bad, res: res };
  }

  function updateLiveCalc() {
    var box = $("#live-calc");
    if (!box) return;
    var r = costErrors(false).res;
    var parts = [];
    var annual = L.annualPremium(r.monthly.value);
    if (annual !== null) {
      parts.push('<p class="live-big"><strong>' + L.formatUSD(annual) + '</strong> a year</p><p class="live-small">' +
        (annual === 0 ? "Your household pays no premium. The plan's value still depends on what it pays for your family's care."
          : L.formatUSD(r.monthly.value) + " &times; 12 months, paid before anyone sees a dentist.") + "</p>");
    }
    var comb = L.combinedIndividualMax(r.people.value, r.max.value);
    if (comb !== null && r.people.value > 1) {
      parts.push('<p class="live-small">' + r.people.value + " people &times; " + L.formatUSD(r.max.value) + " individual maximum = " +
        L.formatUSD(comb) + " in separate per-person limits. That's not a shared family benefit or an amount you should expect back.</p>");
    }
    box.innerHTML = parts.join("");
    box.classList.toggle("has", parts.length > 0);
  }

  function renderStep() {
    T.trackOnce("view-" + runId + "-" + step, "step_view", { step: String(step + 1) });
    $("#step-host").innerHTML = stepHTML(step);
    var pct = Math.round(((step + 1) / (STEPS.length + 1)) * 100);
    $("#progress-bar").style.width = pct + "%";
    $("#step-count").textContent = "Step " + (step + 1) + " of " + STEPS.length;
    $("#btn-back").textContent = step === 0 ? "← Home" : "← Back";
    var form = $("#quiz-form");
    form.oninput = form.onchange = function (e) {
      if (e && e.target && e.type === "change" && e.target.id) e.target.dataset.touched = "1";
      readStep();
      if (STEPS[step].id === "cost") { costErrors(false); updateLiveCalc(); }
      updateNextLabel();
    };
    $all("input[type=text]", form).forEach(function (i) {
      i.addEventListener("blur", function () { i.dataset.touched = "1"; readStep(); costErrors(false); });
    });
    if (STEPS[step].id === "cost") updateLiveCalc();
    updateNextLabel();
  }

  function focusHeading(sel) {
    var h = $(sel);
    if (h) h.focus({ preventScroll: true });
  }

  function updateNextLabel() {
    var last = step === STEPS.length - 1;
    var btn = $("#btn-next");
    if (last) btn.textContent = "See my results";
    else btn.textContent = stepAnswered() ? "Next" : "Skip for now";
  }

  function onNext(e) {
    e.preventDefault();
    readStep();
    if (STEPS[step].id === "cost") {
      var chk = costErrors(true);
      if (chk.bad) {
        var first = $('[aria-invalid="true"]');
        if (first) first.focus();
        return;
      }
    }
    T.trackOnce("done-" + runId + "-" + step, "step_complete", { step: String(step + 1), skipped: stepAnswered() ? "no" : "yes" });
    if (step < STEPS.length - 1) {
      step++;
      renderStep();
      history.pushState({ v: "quiz", step: step }, "", location.pathname);
      scrollTop();
      focusHeading("#quiz-heading");
    } else {
      renderResults();
      show("results");
      T.trackOnce("complete-" + runId, "navigator_complete", { journey: lastResults.situation });
    }
  }

  function onBack() {
    readStep();
    history.back();
  }

  // ---------- results ----------
  function answersForLogic() {
    return {
      situation: S.situation, carrier: S.carrier, planType: S.planType, oon: S.oon,
      monthlyPremium: L.parseMoney(S.monthlyRaw).value,
      people: L.parseCount(S.peopleRaw).value,
      perPersonMax: L.parseMoney(S.maxRaw).value,
      topics: S.topics,
    };
  }

  // Text message body. On results it names the path and topic labels the parent picked
  // (fixed labels from content.js, never anything they typed) so the team has context in Weave.
  function smsBodyText() {
    var c = CFG.contact || {};
    var base = c.smsBody || "";
    if (!lastResults || !S.situation) return base;
    var parts = ["Hi Parkview! I used the Dental Benefits Navigator."];
    var j = C.smsJourney && C.smsJourney[S.situation];
    if (j) parts.push(j + ".");
    var labels = C.topics.filter(function (t) { return S.topics.indexOf(t.id) > -1 && t.id !== "other" && t.id !== "unsure"; })
      .map(function (t) { return t.label.replace(/\?$/, ""); });
    if (labels.length) parts.push("I'd like help with: " + labels.join("; ") + ".");
    else parts.push("I'd love some help.");
    return parts.join(" ");
  }
  function smsLink() {
    var c = CFG.contact || {};
    if (!c.smsHref) return "";
    var body = smsBodyText();
    return "sms:" + c.smsHref + (body ? "?&body=" + encodeURIComponent(body) : "");
  }

  function contactButtons() {
    var c = CFG.contact || {};
    var out = [];
    var ext = '" target="_blank" rel="noopener noreferrer">';
    if (c.phoneHref) out.push('<a class="btn btn-primary btn-lg" data-cta="call" href="tel:' + esc(c.phoneHref) + '">Call ' + esc(c.phoneDisplay || "our office") + "</a>");
    if (c.smsHref) out.push('<a class="btn btn-ghost btn-lg" data-cta="text" href="' + esc(smsLink()) + '">Text us</a>');
    if (c.appointmentUrl) out.push('<a class="btn btn-ghost btn-lg" data-cta="appointment" href="' + esc(c.appointmentUrl) + ext + esc(c.appointmentLabel || "Request an appointment") + "</a>");
    if (c.messageUrl) out.push('<a class="btn btn-ghost btn-lg" data-cta="reach-out" href="' + esc(c.messageUrl) + ext + esc(c.messageLabel || "Have us reach out") + "</a>");
    if (!c.appointmentUrl && !c.messageUrl && c.websiteUrl) out.push('<a class="btn ' + (c.phoneHref ? "btn-ghost" : "btn-primary") + ' btn-lg" data-cta="website" href="' + esc(c.websiteUrl) + ext + esc(c.websiteLabel || "Visit our website") + "</a>");
    return out.join("");
  }

  function teamBadges() {
    if (!(CFG.benefitsTeam || []).length) return "";
    return '<ul class="team-badges" aria-label="Our benefits team">' + (CFG.benefitsTeam || []).map(function (n) {
      return '<li><span class="avatar" aria-hidden="true">' + esc(n.charAt(0)) + "</span>" + esc(n) + "</li>";
    }).join("") + "</ul>";
  }

  function billingHTML(tag) {
    var B = C.billing;
    return '<' + tag + ' class="billing"' + (tag === "section" ? ' aria-labelledby="billing-' + tag + '"' : "") + '><h2 id="billing-' + tag + '">' + esc(B.title) + '</h2><ul class="billing-list">' +
      B.points.map(function (p) { return '<li><span class="billing-ico" aria-hidden="true"></span><div><h3>' + esc(p.h) + "</h3><p>" + esc(p.p) + "</p></div></li>"; }).join("") +
      '</ul><p class="fine">' + esc(B.fine) + "</p></" + tag + ">";
  }

  function nudgeHTML() {
    var c = CFG.contact || {};
    var text = (C.nudges[S.situation] || C.nudges.unsure);
    var links = [];
    if (c.smsHref) links.push('<a data-cta="text" href="' + esc(smsLink()) + '">Text us</a>');
    if (c.phoneHref) links.push('<a data-cta="call" href="tel:' + esc(c.phoneHref) + '">Call ' + esc(c.phoneDisplay || "") + "</a>");
    if (c.appointmentUrl) links.push('<a data-cta="appointment" href="' + esc(c.appointmentUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(c.appointmentLabel || "Request an appointment") + "</a>");
    return '<div class="nudge no-print"><p>' + esc(text) + '</p><p class="nudge-links">' + links.join("") + "</p></div>";
  }

  var lastResults = null;

  function renderResults() {
    var R = L.buildResults(answersForLogic(), C);
    lastResults = R;
    var a = answersForLogic();

    var summary = [];
    var sit = C.situations.filter(function (x) { return x.id === S.situation; })[0];
    if (sit) summary.push(sit.label);
    if (S.carrier && S.carrier !== "Not sure") summary.push(S.carrier);
    var pt = C.planTypes.filter(function (x) { return x.id === S.planType; })[0];
    if (pt && pt.id !== "unsure") summary.push(pt.label);

    var costHTML;
    if (R.cost.known) {
      costHTML = '<p class="stat">' + L.formatUSD(R.cost.annual) + '<span> a year</span></p>' +
        (R.cost.annual === 0
          ? "<p>Your household doesn't pay a premium, perhaps because an employer covers it. The plan's real value still depends on what it pays for your family's care.</p>"
          : "<p>That's " + L.formatUSD(a.monthlyPremium) + " a month &times; 12, paid before anyone walks into a dental office. Compare it with what the plan is likely to pay for your family's care.</p>");
    } else {
      costHTML = '<p class="stat stat-unknown">Not entered</p>' +
        "<p>We didn't guess, because a made-up number wouldn't help you. To find it, look for the dental deduction on a pay stub or in your benefits portal. If it's per paycheck, multiply by your paychecks per year, then divide by 12.</p>";
    }
    if (R.cost.combined !== null && R.cost.people > 1) {
      costHTML += '<p class="fine">Your ' + R.cost.people + " covered people each have a " + L.formatUSD(R.cost.perPersonMax) +
        " annual maximum. Added together that's " + L.formatUSD(R.cost.combined) +
        ", but these are separate per-person limits, not a shared family benefit, and not an amount you should expect to be reimbursed.</p>";
    } else if (R.cost.perPersonMax !== null && R.cost.perPersonMax !== undefined) {
      costHTML += '<p class="fine">Annual maximum: ' + L.formatUSD(R.cost.perPersonMax) + " per person. That's a ceiling on what the plan pays, not what you should expect to receive.</p>";
    }

    var topicsHTML = R.topics.length ? '<section class="r-section" aria-labelledby="r-topics"><h2 id="r-topics">Your questions, answered</h2><div class="accordion">' +
      R.topics.map(function (t, i) {
        return "<details" + (i === 0 ? " open" : "") + "><summary>" + esc(t.label) + "</summary><p>" + esc(t.answer) + "</p></details>";
      }).join("") + "</div></section>" : "";

    var checklistHTML = '<ol class="checklist">' + R.checklist.core.map(function (q, i) {
      return '<li><label><input type="checkbox"><span class="cl-box" aria-hidden="true"></span><span class="cl-text"><span class="cl-num">' + (i + 1) + ".</span> " + esc(q) + "</span></label></li>";
    }).join("") + "</ol>" +
      (R.checklist.extra.length ? '<h3 class="cl-sub">Also ask, based on your answers</h3><ul class="checklist extra">' + R.checklist.extra.map(function (q) {
        return '<li><label><input type="checkbox"><span class="cl-box" aria-hidden="true"></span><span class="cl-text">' + esc(q) + "</span></label></li>";
      }).join("") + "</ul>" : "");

    var mathPrem = S.math.premiumRaw !== null ? S.math.premiumRaw : (R.cost.known ? String(R.cost.annual) : "");

    var html =
      '<div class="results-hero"><div class="wrap">' +
        '<p class="eyebrow light"><span>Your results</span><span>Private to this device</span></p>' +
        '<h1 id="results-title" tabindex="-1">' + esc(R.title) + "</h1>" +
        '<p class="results-lead">' + esc(R.lead) + "</p>" +
        (summary.length ? '<ul class="summary-chips" aria-label="Your answers">' + summary.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" : "") +
        '<nav class="results-nav no-print" aria-label="Jump to a section"><button type="button" class="chip" data-scroll="checklist">My checklist</button><button type="button" class="chip" data-scroll="r-words-sec">Key terms</button><button type="button" class="chip" data-scroll="r-next-sec">Next steps</button><button type="button" class="chip" data-scroll="follow-up">Talk to us</button><button type="button" class="chip chip-ghost" data-action="edit">Edit answers</button></nav>' +
      "</div></div>" +

      '<div class="wrap results-body">' +
        '<div class="card-row">' +
          '<article class="card oon-card tone-' + R.oon.tone + '"><p class="card-kicker">Out-of-network benefits</p><h2>' + esc(R.oon.label) + "</h2><p>" + esc(R.oon.body) + "</p></article>" +
          '<article class="card cost-card"><p class="card-kicker">What coverage costs your household</p>' + costHTML + "</article>" +
        "</div>" +

        '<section class="r-section guidance" aria-labelledby="r-guide"><h2 id="r-guide">What this means for you</h2><p>' + esc(R.guidance) + "</p></section>" +
        nudgeHTML() +
        '<div class="r-section">' + billingHTML("section") + "</div>" +

        topicsHTML +

        '<section class="r-section words" id="r-words-sec" aria-labelledby="r-words"><h2 id="r-words">Words worth knowing for you</h2>' +
          '<p>The terms that matter most for where you are, each with a quick example.</p>' +
          '<div class="glossary" id="glossary-results">' + glossaryHTML(R.terms, "results", 0) + "</div>" +
          (R.terms.length < C.glossary.length ? '<details class="more-terms"><summary>See all ' + C.glossary.length + ' terms</summary><div class="glossary" id="glossary-all">' +
            glossaryHTML(C.glossary.filter(function (g) { return R.terms.indexOf(g) === -1; }), "results", -1) + "</div></details>" : "") +
          '<p class="fine">' + esc(C.glossaryNote) + "</p>" +
        "</section>" +

        '<section class="r-section insight" aria-labelledby="r-100"><h2 id="r-100">"Covered at 100%." 100% of what?</h2>' +
          '<div class="equation" role="img" aria-label="What the plan pays equals its coverage percentage times the plan\'s allowable amount, which may be less than the dentist\'s fee.">' +
            '<span class="eq-box">Plan pays</span><span class="eq-op">=</span><span class="eq-box">Coverage %</span><span class="eq-op">&times;</span><span class="eq-box hl">Plan\'s allowable amount</span></div>' +
          "<p>The percentage is usually applied to an amount your plan sets, which may differ from the dentist's actual fee. Deductibles and annual maximums still apply. So \"100% covered\" doesn't always mean no bill. It's a question worth asking for any dentist, in network or out.</p>" +
          '<p class="fine">Think of it like car insurance: you don\'t buy it for oil changes, you buy it for the big accident. Many dental plans help most with routine care and limit what they pay for larger treatment.</p>' +
        "</section>" +

        '<section class="r-section checklist-card" id="checklist" aria-labelledby="r-check" tabindex="-1"><div class="cl-head"><h2 id="r-check">Your checklist for your insurer</h2>' +
          '<p>Take this to your insurer, benefits administrator or HR. Tick them off as you go.</p></div>' +
          checklistHTML +
          '<div class="btn-row no-print"><button type="button" class="btn btn-primary" data-action="download">Download checklist</button><button type="button" class="btn btn-ghost" data-action="copy">Copy</button><button type="button" class="btn btn-ghost" data-action="print">Print or save as PDF</button></div>' +
        "</section>" +
        nudgeHTML() +

        '<section class="r-section math" aria-labelledby="r-math"><details id="math-details"' + (R.showMath ? " open" : "") + '><summary><h2 id="r-math">Do the math <span class="opt">optional</span></h2><span class="sum-sub">Compare a year with insurance against paying directly, using your own numbers.</span></summary>' +
          '<div class="math-body">' +
            moneyField("m-prem", "Yearly premium your household pays", "Pre-filled from your answers if you entered a monthly premium.", mathPrem) +
            moneyField("m-oop", "What you'd still pay out of pocket in a year with the plan", "Deductibles, your share of costs, and anything above the plan's allowable amounts or maximums.", S.math.oopRaw) +
            moneyField("m-direct", "What the same care would cost if you paid directly", "Our team can talk with you about Parkview's fees for routine care.", S.math.directRaw) +
            '<div class="math-out" id="math-out" aria-live="polite"></div>' +
            '<ul class="fine-list"><li>This only compares the numbers you enter. It doesn\'t estimate fees or reimbursement.</li><li>Leave room for unexpected care, and count any employer contribution or pre-tax savings.</li><li>It is never a recommendation to buy, keep or cancel coverage.</li></ul>' +
          "</div></details></section>" +

        '<section class="r-section" id="r-next-sec" aria-labelledby="r-next"><h2 id="r-next">Your next steps</h2><ol class="steps">' +
          R.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></section>" +

        followUpHTML() +

        '<section class="share-card no-print" aria-labelledby="r-share"><h2 id="r-share">Know a parent who\'s choosing benefits?</h2>' +
          '<p>Share the Navigator. Only the link is shared, never your answers.</p>' +
          '<div class="btn-row"><button type="button" class="btn btn-primary" data-action="share">Share with a parent</button><button type="button" class="btn btn-ghost" data-action="restart">Start over</button></div></section>' +
      "</div>";

    $("#results-host").innerHTML = html;
    buildActionBar();
    wireGlossary($("#results-host"), "results");

    // Math wiring
    var mathInputs = ["m-prem", "m-oop", "m-direct"];
    function updateMath(showErr) {
      S.math.premiumRaw = $("#m-prem").value; S.math.oopRaw = $("#m-oop").value; S.math.directRaw = $("#m-direct").value;
      var p = L.parseMoney(S.math.premiumRaw), o = L.parseMoney(S.math.oopRaw), d = L.parseMoney(S.math.directRaw);
      [["m-prem", p], ["m-oop", o], ["m-direct", d]].forEach(function (pair) {
        var input = $("#" + pair[0]);
        if (showErr || input.dataset.touched) {
          $("#" + pair[0] + "-err").textContent = pair[1].error || "";
          input.setAttribute("aria-invalid", pair[1].error ? "true" : "false");
        }
      });
      var out = $("#math-out");
      var cmp = L.compareScenario(p.value, o.value, d.value);
      if (!cmp) {
        out.className = "math-out";
        out.innerHTML = "<p>Fill in all three amounts to see the comparison. We won't fill gaps with guesses.</p>";
        return;
      }
      var abs = L.formatUSD(Math.abs(cmp.difference));
      var verdict = cmp.verdict === "direct-less" ? "In this scenario, paying directly costs <strong>" + abs + " less</strong> for the year."
        : cmp.verdict === "insurance-less" ? "In this scenario, insurance costs <strong>" + abs + " less</strong> for the year."
        : "In this scenario, both options cost <strong>about the same</strong>.";
      T.trackOnce("math-" + runId, "math_used", {});
      out.className = "math-out has";
      out.innerHTML = '<div class="math-cols"><div><span>With insurance</span><strong>' + L.formatUSD(cmp.withInsurance) + '</strong><small>premium + out of pocket</small></div>' +
        '<div><span>Paying directly</span><strong>' + L.formatUSD(cmp.directPay) + "</strong><small>same care</small></div></div><p class=\"verdict\">" + verdict +
        " It's an illustration based only on your numbers. Unexpected care can change the picture.</p>";
    }
    mathInputs.forEach(function (id) {
      var el = $("#" + id);
      el.addEventListener("input", function () { updateMath(false); });
      el.addEventListener("blur", function () { el.dataset.touched = "1"; updateMath(false); });
    });
    updateMath(false);
    wireFollowUp();

  }

  // ---------- optional follow-up request ----------
  var FU_MODE = (CFG.followUp && CFG.followUp.mode) || "off";
  function fuEnabled() {
    if (FU_MODE === "demo") return true;
    return (FU_MODE === "json" || FU_MODE === "form") && !!(CFG.followUp && CFG.followUp.endpoint);
  }
  function freshFU() {
    return { firstName: "", contactMethod: "", phone: "", email: "", bestTime: "any", family: "", helpWith: [], includeAnswers: true, consent: false, status: "idle", openedAt: 0 };
  }
  S.fu = freshFU();

  function fuRadios(name, opts, cur) {
    return '<div class="choice-grid chips">' + opts.map(function (o) {
      var id = "fu-" + name + "-" + o.id;
      return '<label class="choice" for="' + id + '"><input type="radio" name="fu-' + name + '" id="' + id + '" value="' + o.id + '"' + (cur === o.id ? " checked" : "") +
        '><span class="choice-body"><span class="choice-label">' + esc(o.label) + '</span></span><span class="choice-check" aria-hidden="true"></span></label>';
    }).join("") + "</div>";
  }

  function callLine() {
    var c = CFG.contact || {};
    return "Ask for " + esc(teamNames()) + (c.phoneDisplay ? " at " + esc(c.phoneDisplay) : "") + ".";
  }

  function followUpHTML() {
    var F = C.followUp, fu = S.fu;
    var rt = (CFG.followUp && CFG.followUp.responseTime) || "";
    var head = '<section class="contact-card no-print" id="follow-up" aria-labelledby="r-contact" tabindex="-1">';
    if (!fuEnabled()) {
      return head + '<h2 id="r-contact">' + esc(C.reviewOffer.title) + "</h2>" + teamBadges() +
        "<p>" + esc(C.reviewOffer.body) + "</p>" +
        '<div class="btn-row contact-btns">' + contactButtons() + "</div>" +
        '<p class="fine">The appointment and reach-out forms open on our secure website. Please don\'t include insurance ID numbers.</p></section>';
    }
    if (fu.status === "sent" || fu.status === "demo-sent") {
      var demo = fu.status === "demo-sent";
      return head + '<div class="fu-done" role="status"><span class="fu-check" aria-hidden="true"></span>' +
        '<h2 id="r-contact">' + (demo ? "Demo only: this request was not sent" : "Thanks, " + esc(fu.firstName.trim()) + "! We'll be in touch.") + "</h2>" +
        (demo ? "<p>This preview doesn't send anything. When the form is connected, parents will see a confirmation here.</p>"
              : "<p>Our team will reach out " + esc(rt || "soon") + " by " + esc(fu.contactMethod === "email" ? "email" : fu.contactMethod === "text" ? "text" : "phone") + ". If it's urgent, call our office. " + callLine() + "</p>") +
        '<div class="btn-row">' + contactButtons() + "</div></div></section>";
    }
    var needPhone = fu.contactMethod === "call" || fu.contactMethod === "text";
    return head +
      (FU_MODE === "demo" ? '<p class="demo-flag">Preview: this form is not connected yet and sends nothing.</p>' : "") +
      '<h2 id="r-contact">' + esc(F.title) + "</h2><p>" + esc(F.lead) + (rt ? " We usually respond " + esc(rt) + "." : "") + "</p>" +
      '<form id="fu-form" class="fu-form" novalidate autocomplete="on">' +
        '<div class="fu-grid">' +
          '<div class="field"><label for="fu-name">Your first name</label><input type="text" id="fu-name" name="given-name" autocomplete="given-name" maxlength="60" value="' + esc(fu.firstName) + '" aria-describedby="fu-name-err"><p class="error" id="fu-name-err"></p></div>' +
          '<fieldset class="field" aria-describedby="fu-method-err"><legend>Best way to reach you</legend>' + fuRadios("method", [{ id: "call", label: "Call" }, { id: "text", label: "Text" }, { id: "email", label: "Email" }], fu.contactMethod) + '<p class="error" id="fu-method-err"></p></fieldset>' +
          '<div class="field" id="fu-phone-wrap"' + (needPhone ? "" : " hidden") + '><label for="fu-phone">Mobile or phone number</label><input type="tel" id="fu-phone" autocomplete="tel-national" inputmode="tel" value="' + esc(fu.phone) + '" aria-describedby="fu-phone-err"><p class="error" id="fu-phone-err"></p></div>' +
          '<div class="field" id="fu-email-wrap"' + (fu.contactMethod === "email" ? "" : " hidden") + '><label for="fu-email">Email</label><input type="email" id="fu-email" autocomplete="email" inputmode="email" value="' + esc(fu.email) + '" aria-describedby="fu-email-err"><p class="error" id="fu-email-err"></p></div>' +
        "</div>" +
        '<fieldset class="field"><legend>What can we help with? <span class="opt">optional</span></legend><div class="choice-grid two">' + F.helpOptions.map(function (o) {
          var id = "fu-help-" + o.id;
          return '<label class="choice" for="' + id + '"><input type="checkbox" id="' + id + '" value="' + o.id + '" name="fu-help"' + (fu.helpWith.indexOf(o.id) > -1 ? " checked" : "") + '><span class="choice-body"><span class="choice-label">' + esc(o.label) + '</span></span><span class="choice-check box" aria-hidden="true"></span></label>';
        }).join("") + "</div></fieldset>" +
        '<fieldset class="field"><legend>Best time to reach you <span class="opt">optional</span></legend>' + fuRadios("time", F.timeOptions, fu.bestTime) + "</fieldset>" +
        '<fieldset class="field"><legend>Your family is&hellip; <span class="opt">optional</span></legend>' + fuRadios("family", F.familyOptions, fu.family) + "</fieldset>" +
        '<label class="consent"><input type="checkbox" id="fu-answers"' + (fu.includeAnswers ? " checked" : "") + '><span class="cl-box" aria-hidden="true"></span><span>Include my Navigator answers so the team is prepared <span class="muted">(reason for visiting, plan details and questions you picked)</span></span></label>' +
        '<label class="consent"><input type="checkbox" id="fu-consent"' + (fu.consent ? " checked" : "") + ' aria-describedby="fu-consent-err"><span class="cl-box" aria-hidden="true"></span><span>' + esc(F.consent) + "</span></label>" +
        '<p class="error" id="fu-consent-err"></p>' +
        '<div class="hp" aria-hidden="true"><label for="fu-website">Leave this empty</label><input type="text" id="fu-website" tabindex="-1" autocomplete="off"></div>' +
        '<p class="fu-safety">' + esc(F.safety) + " " + esc(F.privacyNote) + "</p>" +
        '<p class="error fu-send-err" id="fu-send-err" role="alert"></p>' +
        '<div class="btn-row"><button type="submit" class="btn btn-primary btn-lg" id="fu-submit">' + (fu.status === "sending" ? "Sending…" : "Ask our team to follow up") + "</button></div>" +
      "</form>" +
      '<p class="fu-or">Prefer to call? ' + callLine() + "</p>" +
      '<div class="btn-row">' + contactButtons() + "</div></section>";
  }

  function readFU() {
    var fu = S.fu, m = $('input[name="fu-method"]:checked'), t = $('input[name="fu-time"]:checked'), fam = $('input[name="fu-family"]:checked');
    fu.firstName = $("#fu-name").value;
    fu.contactMethod = m ? m.value : "";
    fu.phone = $("#fu-phone").value;
    fu.email = $("#fu-email").value;
    fu.bestTime = t ? t.value : "any";
    fu.family = fam ? fam.value : "";
    fu.helpWith = $all('input[name="fu-help"]:checked').map(function (x) { return x.value; });
    fu.includeAnswers = $("#fu-answers").checked;
    fu.consent = $("#fu-consent").checked;
  }

  function showFUErrors(errs) {
    var map = { firstName: ["fu-name-err", "fu-name"], contactMethod: ["fu-method-err", null], phone: ["fu-phone-err", "fu-phone"], email: ["fu-email-err", "fu-email"], consent: ["fu-consent-err", "fu-consent"] };
    Object.keys(map).forEach(function (k) {
      $("#" + map[k][0]).textContent = errs[k] || "";
      if (map[k][1]) $("#" + map[k][1]).setAttribute("aria-invalid", errs[k] ? "true" : "false");
    });
  }

  function sendFollowUp(payload) {
    var cfg = CFG.followUp || {};
    if (FU_MODE === "json") {
      return fetch(cfg.endpoint, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload), credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store",
      }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
    }
    // "form" mode: ordinary form post. The destination must allow CORS so we can
    // confirm delivery; if it doesn't, we report failure rather than guess.
    var names = cfg.fieldNames || {};
    var body = new URLSearchParams();
    Object.keys(payload).forEach(function (k) {
      var v = Array.isArray(payload[k]) ? payload[k].join(", ") : payload[k];
      body.append(names[k] || k, v);
    });
    return fetch(cfg.endpoint, { method: "POST", body: body, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }

  function rerenderFU(focusSel) {
    var sec = $("#follow-up");
    var tmp = document.createElement("div");
    tmp.innerHTML = followUpHTML();
    sec.replaceWith(tmp.firstChild);
    wireFollowUp();
    var f = $(focusSel || "#r-contact");
    if (f) { if (!f.hasAttribute("tabindex")) f.setAttribute("tabindex", "-1"); f.focus(); }
  }

  function wireFollowUp() {
    var form = $("#fu-form");
    if (!form) return;
    if (!S.fu.openedAt) S.fu.openedAt = Date.now();
    form.addEventListener("change", function (e) {
      readFU();
      if (e.target.name === "fu-method") {
        $("#fu-phone-wrap").hidden = !(S.fu.contactMethod === "call" || S.fu.contactMethod === "text");
        $("#fu-email-wrap").hidden = S.fu.contactMethod !== "email";
      }
    });
    form.addEventListener("input", readFU);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (S.fu.status === "sending") return;
      readFU();
      var v = L.validateFollowUp(S.fu);
      showFUErrors(v.errors);
      if (!v.ok) {
        var first = $('#fu-form [aria-invalid="true"]') || $('input[name="fu-method"]');
        if (first) first.focus();
        return;
      }
      // Spam guards: hidden honeypot field, and humans take more than 3 seconds.
      if ($("#fu-website").value || Date.now() - S.fu.openedAt < 3000) {
        $("#fu-send-err").textContent = "Please wait a moment and try again.";
        return;
      }
      var payload = L.followUpPayload(Object.assign({}, S.fu, { consentText: C.followUp.consent }), L.answersSummary(answersForLogic(), C));
      if (FU_MODE === "demo") { S.fu.status = "demo-sent"; rerenderFU(); return; }
      S.fu.status = "sending";
      var btn = $("#fu-submit"); btn.disabled = true; btn.textContent = "Sending…";
      $("#fu-send-err").textContent = "";
      sendFollowUp(payload).then(function () {
        S.fu.status = "sent"; rerenderFU();
      }, function () {
        S.fu.status = "idle";
        btn.disabled = false; btn.textContent = "Ask our team to follow up";
        $("#fu-send-err").textContent = "Sorry, your request didn't go through, and nothing was sent. Please try again, or call our office. " + callLine().replace(/<[^>]+>/g, "");
      });
    });
  }

  // ---------- global actions ----------
  document.addEventListener("click", function (e) {
    var sc = e.target.closest("[data-scroll]");
    if (sc) {
      e.preventDefault();
      var target = document.getElementById(sc.getAttribute("data-scroll"));
      if (target) {
        target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
      return;
    }
    var t = e.target.closest("[data-action]");
    if (!t) return;
    var act = t.getAttribute("data-action");
    if (act === "start") startQuiz(t.getAttribute("data-from") || "hero");
    if (act === "restart") restart();
    if (act === "edit") { T.track("navigator_start", { from: "edit" }); step = 0; renderStep(); show("quiz"); }
    if (act === "copy" && lastResults) { T.track("resource_download", { resource: "checklist-copy" }); copyText(L.checklistText(lastResults, CFG.practiceName, C), "Checklist copied. Paste it into your notes, a text or an email."); }
    if (act === "download" && lastResults) { T.track("resource_download", { resource: "checklist-txt" }); downloadChecklist(); }
    if (act === "print") { T.track("resource_download", { resource: "checklist-print" }); window.print(); }
    if (act === "share") shareApp();
    if (act === "play") {
      e.preventDefault();
      var hv = $("#hero-video");
      hv.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      playVideo();
    }
  });

  function downloadChecklist() {
    var text = L.checklistText(lastResults, CFG.practiceName, C);
    try {
      var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "dental-benefits-checklist.txt";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      toast("Checklist downloaded.");
    } catch (e) {
      copyText(text, "Download isn't available here, so we copied the checklist instead.");
    }
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest('[data-cta], a[href^="tel:"], a[href^="sms:"], a.btn[target="_blank"], [data-action="share"], #fu-submit');
    if (!el) return;
    var cta = el.getAttribute("data-cta") || (el.matches('a[href^="tel:"]') ? "call" : el.matches('a[href^="sms:"]') ? "text" : el.matches('[data-action="share"]') ? "share" : el.id === "fu-submit" ? "follow-up" : "website");
    var where = el.closest("#action-bar") ? "phone-bar" : el.closest("#view-results") ? "results" : "landing";
    T.track("cta_click", { cta: cta, where: where });
  }, true);

  document.addEventListener("DOMContentLoaded", function () {
    T.init(CFG.analytics);
    bindStatic();
    $("#quiz-form").addEventListener("submit", onNext);
    $("#btn-back").addEventListener("click", onBack);
    $("#brand-home").addEventListener("click", function (e) {
      e.preventDefault();
      show("landing");
    });
    // Always begin at the landing screen, even after a reload.
    history.replaceState({ v: "landing" }, "", location.pathname);
    document.body.setAttribute("data-view", "landing");
  });
})();
