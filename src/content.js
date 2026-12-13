/*
 * All parent-facing wording for the questionnaire and results lives here so
 * staff can review and edit copy without touching application code.
 * Keep language plain, warm and accurate. Never promise coverage or prices.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NAV_CONTENT = factory();
})(typeof self !== "undefined" ? self : this, function () {
  // The three main journeys, plus direct pay and "not sure".
  var situations = [
    { id: "explore", label: "Exploring new insurance options", hint: "Open enrollment, a new job or a plan change" },
    { id: "current", label: "Understanding the benefits I have", hint: "What does my plan actually do?" },
    { id: "parkview", label: "Using my benefits at Parkview", hint: "New, current or returning family" },
    { id: "direct", label: "Thinking about paying directly", hint: "With or without insurance" },
    { id: "unsure", label: "I'm not sure yet", hint: "That's okay. We'll start with the basics." },
  ];

  // Neutral, alphabetical. Not an endorsement or a network list.
  var carriers = [
    "Aetna", "Ameritas", "Blue Cross Blue Shield", "Cigna", "Delta Dental",
    "Guardian", "Humana", "MetLife", "Principal", "United Concordia",
    "UnitedHealthcare",
  ];

  var planTypes = [
    { id: "ppo", label: "PPO" },
    { id: "hmo", label: "HMO / DHMO" },
    { id: "other", label: "Something else" },
    { id: "unsure", label: "I'm not sure" },
  ];

  var oonOptions = [
    { id: "yes", label: "Yes" },
    { id: "no", label: "No" },
    { id: "unsure", label: "I'm not sure" },
  ];

  var topics = [
    { id: "use-at-parkview", label: "Can I use my insurance at Parkview?" },
    { id: "routine-cost", label: "What might routine checkups cost?" },
    { id: "how-oon-works", label: "How do out-of-network benefits work?" },
    { id: "treatment", label: "My child may need treatment" },
    { id: "open-enrollment", label: "Choosing benefits during open enrollment" },
    { id: "direct-pay", label: "Would paying directly make sense?" },
    { id: "scheduling", label: "Scheduling an appointment" },
    { id: "words", label: "What do all these insurance words mean?" },
    { id: "unsure", label: "I'm not sure what to ask" },
    { id: "other", label: "Something else" },
  ];

  var resultTitles = {
    explore: { title: "Your plan-shopping game plan", lead: "Comparing options is the perfect time to ask great questions. Here's how to see what each plan really does for your family." },
    current: { title: "Getting the most from the plan you have", lead: "Your plan has rules worth knowing. Here's how to understand them, and how to put your benefits to work." },
    parkview: { title: "Using your benefits at Parkview", lead: "Many families use their private dental benefits with us every day. Here's how to find out what your plan does at Parkview." },
    direct: { title: "Doing the math on paying directly", lead: "Paying directly makes sense for some families and not for others. Here's a clear way to compare." },
    unsure: { title: "Your dental benefits, made simple", lead: "You don't need to be an insurance expert. Here are the basics, the words worth knowing and the questions that get you real answers." },
  };

  var oon = {
    yes: {
      tone: "good",
      label: "Good news: your plan may include out-of-network benefits",
      body: "That means it may help pay for care at the dentist you choose, including Parkview. Next, confirm which services are covered, the percentages it pays and how it sets its allowable amounts.",
    },
    no: {
      tone: "caution",
      label: "Your plan may not pay for out-of-network care",
      body: "Worth double-checking with your insurer, since details change from year to year. If it's confirmed, you still have options: choosing a plan that includes out-of-network benefits at your next enrollment, or paying directly for the care you choose.",
    },
    unsure: {
      tone: "neutral",
      label: "First step: find out about out-of-network benefits",
      body: "This one answer tells you the most. Ask your insurer or benefits administrator whether your specific plan includes out-of-network dental benefits. Many PPO plans do, and plans vary even within the same company.",
    },
  };

  var situationGuidance = {
    explore: "Look past the company name and the monthly premium. Compare each plan's out-of-network benefits, coverage percentages, deductibles and annual maximums, then add up the yearly cost. Two plans from the same insurer can work very differently.",
    current: "Your Summary of Benefits is the source of truth, and it's usually in your benefits portal or from HR. The words and checklist below make it much easier to read.",
    parkview: "Out of network simply means there's no contract between Parkview and your insurance company. What your plan pays is decided by its out-of-network benefits, and our team can help you understand them before your visit.",
    direct: "Compare three numbers: what your household pays in premiums each year, what you'd still pay out of pocket with the plan, and what the same care would cost paying directly. Leave room for unexpected needs and any employer contribution.",
    unsure: "Dental insurance can be a wonderful resource. It just works differently from how most people expect. Start with the plain-language words below, then use the checklist to get answers about your plan.",
  };

  var topicAnswers = {
    "use-at-parkview": "Very likely, if your plan includes out-of-network benefits. Many families use private dental benefits at Parkview every day. How much your plan pays depends on its out-of-network percentages, allowable amounts, deductible and annual maximum. Medicaid and CHIP work differently; please call us about those.",
    "routine-cost": "It depends on the care your child needs and how your plan pays for out-of-network checkups. Ask your insurer what percentage it pays for out-of-network preventive visits and what amount that percentage is based on. Our team is happy to walk you through what a routine visit at Parkview includes.",
    "how-oon-works": "Your plan pays a percentage of an amount it sets, often called the allowable amount, rather than a percentage of the dentist's fee. Your deductible and annual maximum still apply. Depending on the office, the plan pays you or the dentist. See \"Words worth knowing\" below for a worked example.",
    treatment: "Every child is different, so this tool doesn't give clinical advice. The best next step is a conversation. Our team can talk through how your benefits may apply, and your child's dentist can talk through what your child needs. Your insurer makes the final coverage decision.",
    "open-enrollment": "Open enrollment is your best chance to choose, so it's the perfect time to ask questions. Compare plans side by side with the checklist below, and look at the total yearly cost, not just the monthly premium.",
    "direct-pay": "It depends on your numbers. Use \"Do the math\" below to compare a year of premiums plus out-of-pocket costs against what the same care would cost paying directly. Think about unexpected needs too. This tool never recommends dropping coverage.",
    scheduling: "We'd love to meet your family. Call or text us and we'll find a time. You don't need to have your benefits figured out first.",
    words: "Deductibles, annual maximums, coverage percentages and allowable amounts each have a simple meaning. See \"Words worth knowing\" below, with a quick example for each.",
    unsure: "That's completely normal. Start with the six questions in your checklist below. They work for any plan, and your insurer or HR can answer every one.",
    other: "Our team is happy to help with anything this tool doesn't cover. Just ask for our benefits team.",
  };

  // Plain-language terms with practical examples. Example numbers are
  // illustrations only, never Parkview's fees or any real plan's terms.
  var glossary = [
    { id: "premium", term: "Premium", simple: "What you pay for the plan itself, usually taken out of each paycheck, whether or not anyone goes to the dentist.", example: "$60 a month \u00d7 12 = $720 a year before any care." },
    { id: "deductible", term: "Deductible", simple: "The amount you pay toward covered care each year before the plan starts paying its share. Many plans skip the deductible for checkups, so ask.", example: "With a $50 deductible, you pay the first $50 of covered costs, then the plan starts sharing costs." },
    { id: "coverage", term: "Coverage percentage (reimbursement rate)", simple: "The share of the cost the plan pays. Plans often pay more for prevention and less for bigger treatment.", example: "A plan might pay 100% for checkups, 80% for fillings and 50% for crowns. Yours sets its own numbers." },
    { id: "allowable", term: "Allowable amount", simple: "The amount your plan decides a service is worth. The coverage percentage applies to this number, which can be lower than the dentist's fee. It's also called the maximum plan allowance or UCR.", example: "If the plan allows $120 for a visit and pays 80%, it pays $96, even if the fee is higher." },
    { id: "oon", term: "Out-of-network benefits", simple: "What your plan pays when you see a dentist who doesn't have a contract with it. Many PPO plans include them, and some plans don't.", example: "Fee $150, plan allows $120, plan pays 80% of $120 = $96. Your share would be $54 (after any deductible)." },
    { id: "annual-max", term: "Annual maximum", simple: "The most the plan will pay for one person in a plan year. After that, the plan stops paying until the year resets. It's a limit, not money you're owed.", example: "With a $1,500 maximum, once the plan has paid $1,500 for your child this year, the rest is out of pocket." },
    { id: "reimbursement", term: "Reimbursement and claims", simple: "How the money moves. With out-of-network care, the plan may pay you back after you pay, or it may pay the office directly.", example: "You pay at the visit, the claim is sent, and the plan mails or deposits its share. Ask our team how it works at Parkview." },
    { id: "limits", term: "Waiting periods and frequency limits", simple: "Plan rules about when coverage starts and how often a service is covered.", example: "Two cleanings a year, X-rays every few years, or a 6-month wait before fillings are covered." },
  ];
  var glossaryNote = "Example numbers are for illustration only. They are not Parkview's fees or any specific plan's terms.";

  // Which terms to feature first in results, by journey.
  var journeyTerms = {
    explore: ["premium", "oon", "annual-max", "deductible"],
    current: ["deductible", "coverage", "annual-max", "limits"],
    parkview: ["oon", "allowable", "reimbursement", "annual-max"],
    direct: ["premium", "annual-max", "allowable", "deductible"],
    unsure: ["oon", "deductible", "annual-max", "coverage"],
  };

  var sixQuestions = [
    "Does my specific plan include out-of-network dental benefits?",
    "What percentage does it pay for out-of-network preventive and restorative services?",
    "What amount is that percentage based on, and how are allowable fees determined?",
    "What are the deductibles and annual maximums? Are there separate in-network and out-of-network limits?",
    "Are there waiting periods, frequency limits, age restrictions, exclusions or other plan rules?",
    "What does the plan cost my family each year, and what am I likely to receive in return?",
  ];

  var myths = [
    {
      myth: "\"Out of network means my insurance won't pay anything.\"",
      truth: "Many PPO plans include out-of-network benefits. Some don't. The only way to know is to check your specific plan.",
    },
    {
      myth: "\"Covered at 100% means I won't get a bill.\"",
      truth: "Ask: 100% of what? The percentage is usually based on an amount your plan sets, which may differ from the dentist's actual fee.",
    },
    {
      myth: "\"Same insurance company, same benefits.\"",
      truth: "One insurer can offer very different plans. Two families with the same card logo can have very different coverage.",
    },
    {
      myth: "\"My plan's directory is my only choice.\"",
      truth: "You can choose your child's dentist. Your plan decides how much it helps pay, and that depends on your plan's terms.",
    },
  ];

  // How Parkview handles insurance and payment (from the Patient Information page).
  var billing = {
    title: "How insurance works at Parkview",
    points: [
      { h: "We file the claim for you", p: "Our team sends the claim to your insurance company after each visit, so there's no paperwork for you to chase." },
      { h: "Your plan can pay us directly", p: "We accept assignment of benefits, which means your plan can send its share straight to Parkview. Ask us how this works with your plan." },
      { h: "Payment plans if you need them", p: "Cherry and CareCredit let you spread larger costs into monthly payments." },
    ],
    fine: "Payment for your portion is due at the visit. We're glad to help estimate it ahead of time, but your plan decides what it pays.",
  };

  // The personal offer shown with every set of contact buttons.
  var reviewOffer = {
    title: "Talk it through with our benefits team",
    body: "Our team helps Parkview families with insurance questions every day. Bring your questions or your plan details and we'll walk through how your benefits may work at Parkview, help you compare plans, or get your kids on the schedule. No obligation.",
  };

  // Short prompts placed after key results, by journey.
  var nudges = {
    explore: "Comparing plans? Our team can walk through how each option may work at Parkview.",
    current: "Want a second set of eyes on your plan? Our team can help you read it.",
    parkview: "Ready to come in, or want to know how your plan works here first? We can help with both.",
    direct: "Want to talk through paying directly? Our team is happy to help.",
    unsure: "Not sure where to start? That's what we're here for.",
  };

  // Prefilled text message: only the path and topic labels a parent picked, never anything they typed.
  var smsJourney = {
    explore: "I'm exploring new insurance options",
    current: "I'm trying to understand the benefits I have",
    parkview: "I'd like to use my benefits at Parkview",
    direct: "I'm thinking about paying directly",
    unsure: "I'm not sure where to start",
  };

  var faqs = [
    { q: "Can I use my dental insurance at Parkview?", a: "Many families use their private dental benefits at Parkview every day. We're out of network with private insurers, which means we don't have contracts with them. We file your claim for you and accept assignment of benefits, so your plan can pay us directly. What your plan pays depends on its out-of-network benefits, and our team is glad to help you find out." },
    { q: "What does \"out of network\" actually mean?", a: "An in-network dentist has a contract with an insurer that sets certain fees and rules. An out-of-network dentist doesn't. Many PPO plans still pay toward out-of-network care, but how much depends on your specific plan." },
    { q: "Will my plan pay anything if we come to Parkview?", a: "It depends on your plan's out-of-network benefits, the amounts it allows, your deductible and your annual maximum. The Navigator gives you the exact questions to ask, and our team is glad to help you understand how your benefits may apply." },
    { q: "Can you help me choose a plan during open enrollment?", a: "Yes. Our team can walk through your options with you, how each plan may work at Parkview, and what to ask your employer or insurer. The choice is always yours, and your plan documents decide what's covered." },
    { q: "Do I have to be a Parkview patient to use this?", a: "Not at all. It's free, it takes about two minutes, and it's useful whichever dentist you choose." },
    { q: "What about Medicaid or CHIP?", a: "Those work differently from private insurance, so this tool doesn't cover them. Please call our office and we'll talk it through with you." },
  ];

  var disclaimer = "This tool provides general dental benefits education and illustrative estimates, not a guarantee of coverage or a recommendation to buy or cancel insurance. Your specific plan documents and insurer determine benefits. Contact your insurer or benefits administrator to confirm. Parkview can help you understand how benefits may apply to care at our office.";

  var privacy = "Your answers stay on this device. Nothing you enter is saved or sent, and everything clears when you close the page.";
  // Shown instead when anonymous usage counting is switched on in config.js.
  var privacyWithAnalytics = "Your answers stay on this device. We count anonymous visits and button taps to improve this tool, never what you enter.";

  var followUp = {
    title: "Want a hand? Our team will reach out.",
    lead: "Whether you'd like help comparing plans, understanding how your benefits may work at Parkview, or getting your kids on the schedule, we'll follow up personally. No pressure and no obligation.",
    helpOptions: [
      { id: "choose-plan", label: "Help choosing a plan" },
      { id: "benefits", label: "How my benefits may work at Parkview" },
      { id: "schedule", label: "Scheduling a visit" },
      { id: "other", label: "Something else" },
    ],
    familyOptions: [
      { id: "new", label: "New to Parkview" },
      { id: "current", label: "Current family" },
      { id: "former", label: "Been with you before" },
    ],
    timeOptions: [
      { id: "any", label: "Any time" },
      { id: "morning", label: "Morning" },
      { id: "afternoon", label: "Afternoon" },
      { id: "evening", label: "Evening" },
    ],
    consent: "I agree that Parkview Pediatric Dentistry may contact me using the method above about dental benefits and scheduling.",
    safety: "Please don't include your child's health details, insurance ID numbers or birthdates. We'll talk through specifics together.",
    privacyNote: "We use this only to follow up with you. We never sell it or use it for advertising.",
  };

  return {
    situations: situations, carriers: carriers, planTypes: planTypes,
    oonOptions: oonOptions, topics: topics, resultTitles: resultTitles,
    oon: oon, situationGuidance: situationGuidance, topicAnswers: topicAnswers,
    sixQuestions: sixQuestions, myths: myths, disclaimer: disclaimer, privacy: privacy, privacyWithAnalytics: privacyWithAnalytics, followUp: followUp, faqs: faqs,
    glossary: glossary, glossaryNote: glossaryNote, journeyTerms: journeyTerms,
    billing: billing, reviewOffer: reviewOffer, nudges: nudges, smsJourney: smsJourney,
  };
});
