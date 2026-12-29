export interface AskFmsAnswer {
  id: string;
  question: string;
  keywords: string[];
  answer: string;
  highlights: string[];
  recommendedLinks: Array<{ label: string; href: string }>;
}

export const QUICK_FMS_PROMPTS = [
  "High-paying IT skills without heavy coding?",
  "Best skills after B.Com for ₹6+ LPA?",
  "Data Science vs. Cyber Security in India 2027?",
  "What is Pluralsight-style Skill IQ & how does it help?",
  "Is a ₹10L Tier-3 MBA worse ROI than a 6-month skill stack?",
  "Which certifications do Indian recruiters actually care about?",
];

export const ASK_FMS_KB: AskFmsAnswer[] = [
  {
    id: "no-coding-it",
    question: "High-paying IT skills without heavy coding?",
    keywords: ["no coding", "without coding", "non coding", "no code", "hate coding", "it"],
    answer:
      "You don't need 300 LeetCode DSA problems to break ₹4.5–9 LPA in Indian tech companies. Five high-demand skill stacks prioritize analytical, visual, or systems mastery over software engineering:",
    highlights: [
      "Business & Data Analytics (Excel + SQL + Power BI): ₹4.2–7.5 LPA fresher",
      "UI/UX Product Design (Figma + UX Research + Tokens): ₹4.2–8.0 LPA fresher",
      "Cyber Security SOC & VAPT (Linux + Networks + SIEM + Burp): ₹4.8–8.5 LPA fresher",
      "Performance Digital Marketing (Meta/Google Ads + GA4 + CRO): ₹3.6–6.5 LPA fresher",
      "AI Workflow Automation (n8n + Webhooks + JSON Prompting): ₹4.5–8.5 LPA fresher",
    ],
    recommendedLinks: [
      { label: "Take 3-Min Skill DNA Scan", href: "/test" },
      { label: "Try What-If Skill Stacker", href: "/tools/skill-stacker" },
    ],
  },
  {
    id: "bcom-skills",
    question: "Best skills after B.Com for ₹6+ LPA?",
    keywords: ["bcom", "b.com", "commerce", "mcom", "bba", "tally", "6 lpa", "finance"],
    answer:
      "Plain B.Com + Tally averages ₹2.0–2.8 LPA. Stacking SQL + Power BI, 3-Statement Financial Modeling, or Performance Growth directly onto your commerce intuition unlocks ₹4.5–8.5 LPA quickly:",
    highlights: [
      "SQL + Power BI + Excel Power Query -> Business / Revenue Analyst (₹4.2–7.5 LPA)",
      "3-Statement Modeling + SQL + Power BI -> FinTech / FP&A Analyst (₹4.5–8.5 LPA)",
      "Meta/Google Ads + CRO + Looker Studio -> Performance Growth (₹3.6–6.5 LPA)",
    ],
    recommendedLinks: [
      { label: "B.Com Rescue Hub", href: "/after/bcom" },
      { label: "Calculate Mumbai/Pune ROI", href: "/tools/salary-roi" },
    ],
  },
  {
    id: "ds-vs-cyber",
    question: "Data Science vs. Cyber Security in India 2027?",
    keywords: ["data science", "cyber", "cybersecurity", "vs", "ai"],
    answer:
      "Both score 91–94% AI-safe with ₹17–34+ LPA 5-year ceilings. The key filter is daily workflow taste:",
    highlights: [
      "Pick Data Science & AI if you enjoy SQL queries, Python EDA, ML metrics & business experiments.",
      "Pick Cyber Security if you prefer Linux terminals, TCP/IP packet hunting, SIEM alerts & AppSec VAPT without heavy stats.",
      "Mumbai / Navi Mumbai BFSI hubs hire Tier-1 Cyber SOC analysts rapidly within 5–8 months.",
    ],
    recommendedLinks: [
      { label: "Head-to-Head Matrix", href: "/compare/data-science-ai-vs-cyber-security" },
      { label: "Play 5-Min Live Sandbox", href: "/tools/sandbox" },
    ],
  },
  {
    id: "skill-iq-explained",
    question: "What is Skill IQ (0–300) & how does it help?",
    keywords: ["skill iq", "percentile", "300", "score", "test"],
    answer:
      "Skill IQ maps your 6 core skill axes (0–100 each) alongside situational/technical aptitude into a 0–300 benchmark and All-India Percentile—showing exactly how far you are from job-ready across 24 skill tracks.",
    highlights: [
      "0–120 (Novice): Needs structured Month 1–3 foundations via Interactive Skill Tree.",
      "121–210 (Proficient): Ready for Month 4–6 portfolio builds & Live Sandboxes.",
      "211–300 (Expert): Interview-ready top percentile across Indian product & GCC hiring.",
    ],
    recommendedLinks: [
      { label: "Measure Your Skill IQ Free", href: "/test" },
      { label: "Explore Interactive Skill Trees", href: "/tools/skill-tree" },
    ],
  },
  {
    id: "mba-roi",
    question: "Is a ₹10L Tier-3 MBA worse ROI than a 6-month skill stack?",
    keywords: ["mba", "roi", "tier 3", "fee", "loan", "savings", "degree"],
    answer:
      "Yes—outside India's Top-20 B-schools, spending ₹8–15L and 24 months on a generic MBA frequently yields ₹5–7.5 LPA starting pay. A 6-month skill stack typically breaks even in <3 months after offer.",
    highlights: [
      "6-Month Practical Stack: ₹25K–₹85K outlay, earning within 4–7 months.",
      "Test exact Mumbai/Bangalore/Pune numbers inside our Salary & ROI Simulator.",
    ],
    recommendedLinks: [
      { label: "Run Salary & ROI Simulator", href: "/tools/salary-roi" },
      { label: "Check Study Planner & Savings", href: "/tools/planner" },
    ],
  },
  {
    id: "certs-that-matter",
    question: "Which certifications do Indian recruiters actually care about?",
    keywords: ["certificate", "certification", "coursera", "udemy", "pl-300", "aws", "security+"],
    answer:
      "Generic completion certificates hold near-zero weight. Hiring managers trust vendor-proctored exams paired with live deployed GitHub/Power BI/SIEM proof:",
    highlights: [
      "Analytics/BI: Microsoft PL-300 (Power BI) + 2 clean SQL/DAX case studies.",
      "Cyber Security: CompTIA Security+ or eJPT/PJPT + Wazuh/Burp writeups.",
      "Cloud/DevOps: AWS Solutions Architect Associate / CKA + Terraform GitHub repos.",
      "Full-Stack & UI/UX: Live deployed SaaS URLs or Figma case studies beat every certificate.",
    ],
    recommendedLinks: [
      { label: "Run Resume Gap X-Ray", href: "/tools/resume-xray" },
      { label: "View Portfolio Blueprints", href: "/tools/projects-interview" },
    ],
  },
];

export function matchAskFms(query: string): AskFmsAnswer {
  const q = query.toLowerCase().trim();
  if (!q) return ASK_FMS_KB[0];
  let best = ASK_FMS_KB[0];
  let bestScore = -1;
  for (const item of ASK_FMS_KB) {
    let score = 0;
    if (item.question.toLowerCase() === q) score += 50;
    for (const kw of item.keywords) {
      if (q.includes(kw)) score += 10;
    }
    for (const word of q.split(/\s+/).filter((w) => w.length > 2)) {
      if (item.question.toLowerCase().includes(word) || item.answer.toLowerCase().includes(word)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}
