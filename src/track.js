/*
 * Privacy-safe usage tracking.
 *
 * Counts how people move through the Navigator (starts, steps, completions,
 * downloads, button taps) so the team can improve it. It NEVER sends what a
 * parent enters: no insurance company, plan details, dollar amounts, topics,
 * names or contact details. Every event and every property value must appear
 * in the allow-list below; anything else is dropped before it leaves the page.
 *
 * Turned off by default. See `analytics` in config.js to connect a provider.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NAV_TRACK = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var STEP = ["1", "2", "3", "4"];
  var EVENTS = {
    navigator_start: { from: ["hero", "questions", "bottom", "results-restart", "edit"] },
    step_view: { step: STEP },
    step_complete: { step: STEP, skipped: ["yes", "no"] },
    navigator_complete: { journey: ["explore", "current", "parkview", "direct", "unsure"] },
    resource_download: { resource: ["checklist-txt", "checklist-print", "checklist-copy"] },
    cta_click: { cta: ["call", "text", "appointment", "reach-out", "website", "share", "follow-up"], where: ["results", "landing", "phone-bar"] },
    video_play: {},
    faq_open: { item: ["1", "2", "3", "4", "5", "6", "7", "8"] },
    term_open: { term: ["premium", "deductible", "coverage", "allowable", "oon", "annual-max", "reimbursement", "limits"], where: ["landing", "results"] },
    math_used: {},
  };

  /** Returns a clean copy of props, or null if the event is not allowed. */
  function sanitize(name, props) {
    var spec = EVENTS[name];
    if (!spec) return null;
    var out = {};
    props = props || {};
    Object.keys(spec).forEach(function (k) {
      var v = props[k] === undefined || props[k] === null ? null : String(props[k]);
      if (v !== null && spec[k].indexOf(v) !== -1) out[k] = v;
    });
    return out;
  }

  var cfg = { provider: "none" };
  var sent = []; // last events, for tests and the debug provider
  var onceKeys = {};

  function optedOut() {
    try {
      if (typeof navigator === "undefined") return false;
      return navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
    } catch (e) { return false; }
  }

  function deliver(name, props) {
    var w = typeof window !== "undefined" ? window : {};
    try {
      if (cfg.provider === "umami" && w.umami && w.umami.track) w.umami.track(name, props);
      else if (cfg.provider === "plausible" && w.plausible) w.plausible(name, { props: props });
      else if (cfg.provider === "vercel" && w.va) w.va("event", { name: name, data: props });
      else if (cfg.provider === "debug" && w.console) w.console.info("[track]", name, props);
    } catch (e) { /* tracking must never break the page */ }
  }

  function track(name, props) {
    var clean = sanitize(name, props);
    if (!clean) return false;
    sent.push({ name: name, props: clean });
    if (sent.length > 200) sent.shift();
    if (cfg.provider === "none" || optedOut()) return true;
    deliver(name, clean);
    return true;
  }

  /** Track an event at most once per page visit for a given key. */
  function trackOnce(key, name, props) {
    if (onceKeys[key]) return false;
    onceKeys[key] = true;
    return track(name, props);
  }

  function reset() { onceKeys = {}; }

  /** Load the provider's script, if configured. */
  function init(c) {
    cfg = c || { provider: "none" };
    if (typeof document === "undefined" || optedOut()) return;
    var p = cfg.provider;
    if ((p === "umami" || p === "plausible") && cfg.scriptUrl) {
      var s = document.createElement("script");
      s.defer = true;
      s.src = cfg.scriptUrl;
      if (p === "umami") {
        s.setAttribute("data-website-id", cfg.siteId || "");
        s.setAttribute("data-do-not-track", "true");
      }
      if (p === "plausible") s.setAttribute("data-domain", cfg.siteId || "");
      document.head.appendChild(s);
    }
    if (p === "vercel") {
      window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
      var v = document.createElement("script");
      v.defer = true;
      v.src = "/_vercel/insights/script.js";
      document.head.appendChild(v);
    }
  }

  return { EVENTS: EVENTS, sanitize: sanitize, track: track, trackOnce: trackOnce, init: init, reset: reset, sent: sent };
});
