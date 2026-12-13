/*
 * Parkview Dental Benefits Navigator: site settings.
 *
 * This is the ONE file staff need to edit to go live. Everything here is
 * public (it ships to every visitor), so never put secrets in it.
 *
 * Items marked VERIFY must be confirmed by the Parkview team before launch.
 */
window.NAV_CONFIG = {
  practiceName: "Parkview Pediatric Dentistry",
  productName: "Dental Benefits Navigator",
  city: "Lubbock, Texas",

  // Who parents can ask for by name (from the campaign script).
  // Optional: first names to show on the site, e.g. ["Name", "Name"]. Leave empty to say "our benefits team".
  benefitsTeam: [],

  contact: {
    // Office line, confirmed by Dr. Dusty 12/13/2026. Leave both "" to hide the call button.
    phoneHref: "+18067962408",
    phoneDisplay: "(806) 796-2408",
    // Texting: the number parents text (Weave delivers texts to the office inbox
    // when the line is text-enabled). Leave "" to hide the Text button.
    smsHref: "+18067962408",
    // Optional starter message. Never include anything a parent entered.
    smsBody: "Hi Parkview! I used the Dental Benefits Navigator and would love some help.",
    // VERIFY: an existing, approved Parkview page (contact or appointment page).
    // Parkview website forms (Dusty confirmed 12/13 they are set up to receive patient info).
    // The Navigator only links to them; it never sends anything itself.
    appointmentUrl: "https://parkviewkidsdentistry.com/schedule-appointment",
    appointmentLabel: "Request an appointment",
    messageUrl: "https://parkviewkidsdentistry.com/contact-us",
    messageLabel: "Have us reach out",
    websiteUrl: "https://www.parkviewkidsdentistry.com/",
    websiteLabel: "Visit parkviewkidsdentistry.com",
  },

  video: {
    // Dr. Dusty's founder video, shown at the top of the page.
    // Paste a YouTube (youtube.com / youtu.be) or Vimeo link when published.
    // While this is "", the video area and "Watch" button stay hidden,
    // so the live site never promises a video that does not exist yet.
    url: "",
    title: "Dr. Dusty explains how dental insurance really works",
    length: "5 min",
    // Optional still image shown before the video plays, e.g. "dr-dusty.jpg"
    // placed in the src/ folder (16:9, at least 1280x720). "" uses a plain frame.
    poster: "",
    // While previewBanner is true and url is "", show a labelled placeholder
    // where the video will go. Never shows on the approved live site.
    previewPlaceholder: true,
  },

  // Optional "Have our team follow up" form shown AFTER results.
  // mode:
  //   "off"  - form hidden; parents see the call / website buttons only.
  //   "demo" - form works on screen but sends NOTHING and says so clearly.
  //            For internal review only. Never launch publicly in demo mode.
  //   "json" - POSTs the request as JSON to `endpoint` (a secure, approved,
  //            BAA-covered destination). Success is shown only if the
  //            destination confirms it.
  //   "form" - POSTs as an ordinary web form to `endpoint` using `fieldNames`
  //            (for form services such as a HIPAA Jotform form).
  // IMPORTANT: when using "json" or "form", also add the endpoint's origin to
  // `connect-src` in BOTH src/index.html (meta tag) and vercel.json, or the
  // browser will block the request (by design).
  followUp: {
    mode: "off",
    endpoint: "",
    // Only for mode "form": the destination's field names.
    fieldNames: {
      firstName: "firstName", contactMethod: "contactMethod", phone: "phone",
      email: "email", bestTime: "bestTime", family: "family", helpWith: "helpWith",
      answers: "answers", consent: "consent", submittedAt: "submittedAt",
    },
    // How soon parents can expect to hear back (shown on the form and success screen).
    responseTime: "within one business day",
  },

  // Anonymous usage counts: starts, completions, drop-off by step, downloads
  // and button taps. Never sends anything a parent enters (see track.js).
  // provider: "none" (off) | "umami" | "plausible" | "vercel" | "debug" (browser console only)
  // When switching on a provider, also allow its script/endpoint host in the
  // Content-Security-Policy in BOTH src/index.html and vercel.json.
  analytics: {
    provider: "none",
    scriptUrl: "",   // e.g. "https://cloud.umami.is/script.js"
    siteId: "",      // Umami website ID, or the Plausible domain
  },

  // The public link parents share with each other. Leave "" to use the
  // current page address automatically.
  shareUrl: "",

  // Shows a small "Preview: pending Parkview approval" ribbon. Set to false
  // once brand, copy, contact details and disclaimer have been approved.
  previewBanner: true,
};
