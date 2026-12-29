import { CORE_SKILL_TRACKS } from "./skills-core";
import { BROADER_SKILL_TRACKS } from "./skills-broader";
import { EXTENDED_SKILL_TRACKS } from "./skills-extended";
import { AxisKey, CityTierKey, SkillTrackProfile } from "@/types/skill";

export const SKILL_TRACKS: SkillTrackProfile[] = [
  ...CORE_SKILL_TRACKS,
  ...BROADER_SKILL_TRACKS,
  ...EXTENDED_SKILL_TRACKS,
];

export const SKILL_MAP: Record<string, SkillTrackProfile> = Object.fromEntries(
  SKILL_TRACKS.map((s) => [s.slug, s])
);

export function getSkillTrackBySlug(slug: string): SkillTrackProfile | undefined {
  if (slug === "data-science-and-ai") return SKILL_MAP["data-science-ai"];
  return SKILL_MAP[slug];
}

export const AXIS_META: Array<{
  key: AxisKey;
  label: string;
  shortLabel: string;
  plainSub: string;
  fixHint: string;
  description: string;
}> = [
  {
    key: "analytical",
    label: "Data & Logic",
    shortLabel: "Data & Logic",
    plainSub: "Numbers & Decisions",
    fixHint: "Close this gap in ~4 weeks by slicing business data with SQL Joins, Excel Pivot Tables & KPI dashboards.",
    description: "Turning messy rows, metrics, and user drop-offs into clear ₹ business decisions.",
  },
  {
    key: "creative",
    label: "Product & Creative",
    shortLabel: "Product & Creative",
    plainSub: "Design & Ideas",
    fixHint: "Close this gap in ~4 weeks by tearing down 3 Indian apps in Figma and designing clean mobile user flows.",
    description: "Visual taste, clean Figma layouts, ad hooks, and empathy for how Indian users tap or buy.",
  },
  {
    key: "systems",
    label: "Systems & Security",
    shortLabel: "Systems & Security",
    plainSub: "Defense & Infra",
    fixHint: "Close this gap in ~5 weeks via Linux terminal fundamentals, HTTP status debugging, and OWASP checks.",
    description: "Protecting apps, fixing server/network bottlenecks, and catching bugs or fraud traps early.",
  },
  {
    key: "communication",
    label: "Growth & Influence",
    shortLabel: "Growth & Influence",
    plainSub: "Marketing & Strategy",
    fixHint: "Close this gap in ~3 weeks by presenting crisp 2-minute project walkthroughs and structured ROI pitches.",
    description: "Explaining complex work clearly, driving customer acquisition, and aligning team priorities.",
  },
  {
    key: "execution",
    label: "Building & Code",
    shortLabel: "Building & Code",
    plainSub: "Apps & Automation",
    fixHint: "Close this gap in ~5 weeks by shipping 2 live end-to-end mini apps or Python scripts onto GitHub.",
    description: "Hands-on software building, API wiring, automation scripts, and shipping working products cleanly.",
  },
  {
    key: "aiAdaptability",
    label: "AI Leverage",
    shortLabel: "AI Leverage",
    plainSub: "Future-Proof Speed",
    fixHint: "Close this gap in ~3 weeks by automating repetitive tasks with structured AI prompts, workflows & evals.",
    description: "Using AI copilots, RAG workflows, and smart agents to work 3x faster without blind hallucinations.",
  },
];

export const CITY_TIERS: Array<{
  key: CityTierKey;
  label: string;
  shortLabel: string;
  livingCostMonthlyInr: number;
  hubNotes: string;
}> = [
  {
    key: "mumbai-mmr",
    label: "Mumbai / Kalyan / Thane / Navi Mumbai",
    shortLabel: "Mumbai MMR",
    livingCostMonthlyInr: 22000,
    hubNotes: "BFSI, FinTech, Cyber Security SOC, Media & Enterprise Tech hub.",
  },
  {
    key: "bangalore",
    label: "Bengaluru",
    shortLabel: "Bengaluru",
    livingCostMonthlyInr: 25000,
    hubNotes: "Highest AI, SaaS engineering & product design compensation.",
  },
  {
    key: "pune",
    label: "Pune",
    shortLabel: "Pune",
    livingCostMonthlyInr: 17500,
    hubNotes: "Strong software GCCs, QA Automation, EV Embedded & high savings ROI.",
  },
  {
    key: "delhi-ncr",
    label: "Delhi NCR (Gurugram / Noida)",
    shortLabel: "Delhi NCR",
    livingCostMonthlyInr: 21000,
    hubNotes: "Consumer startups, D2C growth, analytics & consulting.",
  },
  {
    key: "tier2-remote",
    label: "Tier-2 / Remote India",
    shortLabel: "Remote / Tier-2",
    livingCostMonthlyInr: 12000,
    hubNotes: "Highest take-home savings rate with remote SaaS or agency roles.",
  },
];

export interface ComparisonPair {
  slug: string;
  skillASlug: string;
  skillBSlug: string;
  headline: string;
  verdict: string;
}

export const POPULAR_COMPARISONS: ComparisonPair[] = [
  { slug: "data-science-ai-vs-cyber-security", skillASlug: "data-science-ai", skillBSlug: "cyber-security", headline: "Data Science & AI vs. Cyber Security (India 2026–27)", verdict: "Choose Data Science & AI for SQL, Python, ML & metrics; choose Cyber Security for networks, SOC defense & lower heavy-math barriers." },
  { slug: "python-full-stack-vs-java-full-stack", skillASlug: "python-full-stack", skillBSlug: "java-full-stack", headline: "Python Full-Stack vs. Java Full-Stack", verdict: "Python ships faster for startups & AI apps; Java rules enterprise banks and large GCCs." },
  { slug: "digital-marketing-vs-mba-strategy-consulting", skillASlug: "digital-marketing", skillBSlug: "mba-strategy-consulting", headline: "Performance Digital Marketing vs. 2-Yr MBA", verdict: "Performance Marketing gets you earning in 3–5 months debt-free; MBA ROI pays off mainly from Top-20 B-schools." },
  { slug: "business-data-analytics-vs-data-science-ai", skillASlug: "business-data-analytics", skillBSlug: "data-science-ai", headline: "Business Analytics vs. Data Science & AI", verdict: "Business Analytics (SQL + Power BI) is the fastest non-heavy-coding pivot for B.Com/BBA grads; Data Science adds ML & RAG engineering." },
  { slug: "software-testing-qa-vs-cloud-devops", skillASlug: "software-testing-qa", skillBSlug: "cloud-devops", headline: "QA Automation (SDET) vs. Cloud & DevOps", verdict: "QA Automation enters faster (4–6 mos); Cloud DevOps carries a steeper Kubernetes/Terraform curve with higher 5-yr pay." },
  { slug: "ui-ux-design-vs-digital-marketing", skillASlug: "ui-ux-design", skillBSlug: "digital-marketing", headline: "UI/UX Product Design vs. Digital Marketing", verdict: "Both thrive without coding—pick UI/UX for visual craft & product systems, Digital Marketing for ad funnels & ROAS math." },
  { slug: "cyber-security-vs-cloud-devops", skillASlug: "cyber-security", skillBSlug: "cloud-devops", headline: "Cyber Security vs. Cloud & DevOps", verdict: "Heavy overlap on Linux & AWS IAM; Cyber hunts threats & app flaws, DevOps automates CI/CD & uptime." },
  { slug: "ai-prompt-automation-vs-python-full-stack", skillASlug: "ai-prompt-automation", skillBSlug: "python-full-stack", headline: "AI Workflow Automation vs. Python Full-Stack", verdict: "AI Automation launches high-leverage SMB workflows in 3–5 months with low code; Full-Stack gives deeper software longevity." },
  { slug: "business-data-analytics-vs-fintech-financial-analysis", skillASlug: "business-data-analytics", skillBSlug: "fintech-financial-analysis", headline: "Business Analytics vs. FinTech Modeling", verdict: "Business Analytics fits product/D2C/SaaS teams; FinTech Modeling targets Mumbai BFSI, valuation & FP&A." },
  { slug: "software-testing-qa-vs-python-full-stack", skillASlug: "software-testing-qa", skillBSlug: "python-full-stack", headline: "QA Automation vs. Python Full-Stack Dev", verdict: "QA Automation offers an easier coding on-ramp; Full-Stack offers broader product engineering upside." },
  { slug: "ui-ux-design-vs-product-management", skillASlug: "ui-ux-design", skillBSlug: "product-management", headline: "UI/UX Design vs. Product Management", verdict: "UI/UX builds flows & Figma interfaces hands-on; PM owns business KPIs & team prioritization." },
  { slug: "chartered-accountancy-vs-fintech-financial-analysis", skillASlug: "chartered-accountancy", skillBSlug: "fintech-financial-analysis", headline: "CA vs. FinTech & Financial Analysis", verdict: "CA grants statutory audit sign-off after 4.5–5 yrs; FinTech Modeling launches high-growth finance careers in 4–7 mos." },
  { slug: "python-full-stack-vs-data-science-ai", skillASlug: "python-full-stack", skillBSlug: "data-science-ai", headline: "Python Full-Stack vs. Data Science & AI", verdict: "Full-Stack builds interactive apps & APIs; Data Science builds forecasts, dashboards & RAG intelligence." },
  { slug: "digital-marketing-vs-content-video-strategy", skillASlug: "digital-marketing", skillBSlug: "content-video-strategy", headline: "Performance Marketing vs. Content & Video", verdict: "Performance Marketing owns paid acquisition & attribution; Content Strategy owns hooks, editing & organic watch-time." },
  { slug: "business-data-analytics-vs-supply-chain-analytics", skillASlug: "business-data-analytics", skillBSlug: "supply-chain-analytics", headline: "Business Analytics vs. Supply Chain Analytics", verdict: "Shared SQL + BI core; Supply Chain focuses on manufacturing inventory, EV OEMs & freight." },
  { slug: "java-full-stack-vs-cloud-devops", skillASlug: "java-full-stack", skillBSlug: "cloud-devops", headline: "Java Full-Stack vs. Cloud & DevOps", verdict: "Java writes enterprise banking APIs; DevOps automates the Kubernetes & AWS pipelines running them." },
  { slug: "data-science-ai-vs-ai-prompt-automation", skillASlug: "data-science-ai", skillBSlug: "ai-prompt-automation", headline: "Data Science & AI vs. AI Automation", verdict: "Data Science trains ML models from warehouse tables; AI Automation chains LLMs & webhooks for fast business wins." },
  { slug: "ecommerce-operations-vs-digital-marketing", skillASlug: "ecommerce-operations", skillBSlug: "digital-marketing", headline: "Quick-Commerce Ops vs. Digital Marketing", verdict: "E-Com Ops manages inventory & marketplace margins; Digital Marketing drives paid traffic & conversion." },
  { slug: "embedded-systems-iot-vs-python-full-stack", skillASlug: "embedded-systems-iot", skillBSlug: "python-full-stack", headline: "Embedded EV IoT vs. Python Full-Stack", verdict: "Embedded targets C/C++ hardware firmware; Full-Stack ships cloud web software." },
  { slug: "hr-talent-analytics-vs-business-data-analytics", skillASlug: "hr-talent-analytics", skillBSlug: "business-data-analytics", headline: "HR Talent Analytics vs. Business Analytics", verdict: "HR Analytics blends Boolean sourcing & retention BI; Business Analytics spans revenue, product & ops." },
];
