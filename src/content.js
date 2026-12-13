/*
 * All parent-facing wording for the questionnaire and results lives here so
 * staff can review and edit copy without touching application code.
 * Keep language plain, warm and accurate. Never promise coverage or prices.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NAV_CONTENT = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var situations = [
    { id: "choosing", label: "I'm choosing benefits for 2027", hint: "Open enrollment is here" },
    { id: "have", label: "We already have dental insurance", hint: "I want to understand it" },
    { id: "returning", label: "We're thinking about coming back to Parkview", hint: "Welcome back" },
    { id: "direct", label: "I'm curious about paying directly", hint: "With or without insurance" },
    { id: "exploring", label: "I'm just exploring", hint: "No pressure" },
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
    { id: "unsure", label: "Not sure" },
  ];

  var oonOptions = [
    { id: "yes", label: "Yes" },
    { id: "no", label: "No" },
    { id: "unsure", label: "Not sure" },
  ];

  var topics = [
    { id: "use-at-parkview", label: "Can I use my insurance at Parkview?" },
    { id: "routine-cost", label: "What might routine checkups cost?" },
    { id: "how-oon-works", label: "How do out-of-network benefits work?" },
    { id: "treatment", label: "My child may need treatment" },
    { id: "open-enrollment", label: "Choosing benefits during open enrollment" },
    { id: "direct-pay", label: "Would paying directly make sense?" },
    { id: "scheduling", label: "Scheduling an appointment" },
    { id: "other", label: "Something else" },
  ];

  var resultTitles = {
    choosing: { title: "Your 2027 benefits game plan", lead: "Before you pick a plan, here's what to look at, and the questions that reveal what a plan really does for your family." },
    have: { title: "Getting the most from the plan you have", lead: "Here's what to confirm about your current plan, and how it may work with the dentist you choose." },
    returning: { title: "Welcome back. Here's how your benefits may fit.", lead: "Many families use their private dental benefits at Parkview. Here's how to find out what your plan does." },
    direct: { title: "Doing the math on direct pay", lead: "Paying directly can make sense for some families and not for others. Here's how to compare honestly." },
    exploring: { title: "Your dental benefits snapshot", lead: "A clear picture of what to know about your benefits, whatever you decide." },
  };

  var oon = {
    yes: {
      tone: "good",
      label: "Your plan may include out-of-network benefits",
      body: "Your plan may help pay for care at an out-of-network dentist like Parkview. Confirm which services are covered, how the plan sets its allowable amounts, and your deductibles and limits.",
    },
    no: {
      tone: "caution",
      label: "Your plan may not cover out-of-network care",
      body: "Your plan may not reimburse care at an out-of-network dentist. It's worth confirming with your insurer, since plan details change. Either way, you can still choose any dentist and pay directly. Your insurance doesn't decide where your child is seen.",
    },
    unsure: {
      tone: "neutral",
      label: "Let's find out about out-of-network benefits",
      body: "This is the single most useful thing to confirm. Ask your insurer or benefits administrator whether your specific plan includes out-of-network dental benefits. Many PPO plans do, but plans vary, even from the same company.",
    },
  };

  var situationGuidance = {
    choosing: "Compare plans with the six questions below, not by the company name or the premium alone. Two plans from the same insurer can work very differently.",
    have: "Your plan documents (often called a Summary of Benefits) are the source of truth. The checklist below helps you read them and ask the right follow-up questions.",
    returning: "Being out of network means Parkview doesn't have a contract with insurance companies. It doesn't automatically mean your insurance won't help. Our team can help you understand how your benefits may apply.",
    direct: "Compare three things: what your household pays in premiums each year, what you'd still pay out of pocket with the plan, and what the same care would cost if you paid directly. Leave room for unexpected needs, and remember any employer contribution.",
    exploring: "Dental insurance can be a wonderful resource. It just works differently from how many people expect. The six questions below are a great place to start.",
  };

  var topicAnswers = {
    "use-at-parkview": "Yes, many families use private dental benefits at Parkview. We're out of network with private insurance companies, which means we don't have a contract with them. Whether and how much your plan pays depends on your plan's out-of-network benefits. Medicaid and CHIP work differently from private insurance; please call the office about those.",
    "routine-cost": "Routine care costs depend on the care your child needs and on how your plan pays for out-of-network preventive visits. Ask your insurer what percentage it pays for out-of-network checkups and cleanings, and what amount that percentage is based on. Our team can talk through what a routine visit at Parkview may involve.",
    "how-oon-works": "With out-of-network benefits, your plan usually pays a percentage of an amount the plan sets (often called the allowable or maximum plan allowance), not necessarily the dentist's fee. Deductibles, annual maximums and plan rules still apply. Depending on the office, the plan may pay you or the dentist.",
    treatment: "Every child is different, so this tool doesn't give clinical advice. If your child may need treatment, the best next step is a conversation. Our team can talk about your benefits in general, and your child's dentist can talk about what your child needs. No coverage is guaranteed until your insurer decides.",
    "open-enrollment": "Open enrollment is the best time to ask questions, because it's when you can change plans. Use the checklist below to compare options side by side, and look at the total yearly cost, not just the monthly premium.",
    "direct-pay": "It depends on your numbers. Use \"Do the math\" below to compare a year of premiums plus what you'd still pay out of pocket against what the same care would cost if you paid directly. Think about unexpected needs too. This tool never recommends dropping coverage.",
    scheduling: "We'd love to meet your family. Reach out to our office and we'll help you find a time. You don't need to have your benefits figured out first.",
    other: "Our team is happy to help with questions this tool doesn't cover. Ask for Chloe, Paula or Alyssa.",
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

  var faqs = [
    { q: "Does Parkview accept dental insurance?", a: "Many families use their private dental benefits at Parkview every day. We're out of network with private dental insurance companies, which means we don't have a contract with them. It doesn't automatically mean your insurance won't help pay for your child's care." },
    { q: "What does \"out of network\" actually mean?", a: "An in-network dentist has a contract with an insurer that sets certain fees and rules. An out-of-network dentist doesn't. Many PPO plans still pay toward out-of-network care, but how much depends on your specific plan." },
    { q: "Will my plan pay anything if we come to Parkview?", a: "It depends on your plan's out-of-network benefits, the amounts it allows, your deductible and your annual maximum. The Navigator gives you the exact questions to ask, and our team is glad to help you understand how your benefits may apply." },
    { q: "Can you help me choose a plan during open enrollment?", a: "Yes. Our team can walk through your options with you, how each plan may work at Parkview, and what to ask your employer or insurer. The choice is always yours, and your plan documents decide what's covered." },
    { q: "Do I have to be a Parkview patient to use this?", a: "Not at all. It's free, it takes about two minutes, and it's useful whichever dentist you choose." },
    { q: "What about Medicaid or CHIP?", a: "Those work differently from private insurance, so this tool doesn't cover them. Please call our office and we'll talk it through with you." },
  ];

  var disclaimer = "This tool provides general dental benefits education and illustrative estimates, not a guarantee of coverage or a recommendation to buy or cancel insurance. Your specific plan documents and insurer determine benefits. Contact your insurer or benefits administrator to confirm. Parkview can help you understand how benefits may apply to care at our office.";

  var privacy = "Your answers stay on this device unless you choose to ask our team for help. Nothing is tracked, and everything clears when you close the page.";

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
    sixQuestions: sixQuestions, myths: myths, disclaimer: disclaimer, privacy: privacy, followUp: followUp, faqs: faqs,
  };
});
