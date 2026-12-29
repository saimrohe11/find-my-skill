import { SkillTrackProfile } from "@/types/skill";

export type ParentLanguage = "en" | "hi" | "mr";

export interface ParentCopyPack {
  tabLabel: string;
  headerBadge: string;
  headerTitle: string;
  studentLabel: string;
  qualificationLabel: string;
  cityLabel: string;
  trackHeading: string;
  whatJobMeansTitle: string;
  sectionTitle: string;
  p1Title: string;
  p1Fresher: string;
  p1TwoYr: string;
  p1FiveYr: string;
  p1Sub: string;
  p2Title: string;
  p2ColMetric: string;
  p2ColTrad: string;
  p2ColSkill: string;
  p2TimeRow: [string, string, string];
  p2CostRow: [string, string, string];
  p2ProofRow: [string, string, string];
  p2Highlight: string;
  p3Title: string;
  p3SafeLabel: string;
  p3Reassure: string;
  p3EmployersLabel: string;
  nextStepTitle: string;
  nextStepBody: (months: [number, number], trackShort: string) => string;
  footerNote: string;
}

export const PARENT_I18N: Record<ParentLanguage, ParentCopyPack> = {
  en: {
    tabLabel: "Simple English",
    headerBadge: "Career & Skill Clarity Brief for Parents — 2026–27",
    headerTitle: "Practical Career Roadmap & Salary Reality",
    studentLabel: "Student Name",
    qualificationLabel: "Current Background",
    cityLabel: "Target Job Belt",
    trackHeading: "Recommended Career Skill Path",
    whatJobMeansTitle: "What This Career Actually Does (In Plain Words)",
    sectionTitle: "3 Things Every Parent Wants to Know",
    p1Title: "1. Realistic Indian Salary Progression",
    p1Fresher: "Year 0 (Fresher)",
    p1TwoYr: "Year 2 Growth",
    p1FiveYr: "Year 5 Ceiling",
    p1Sub: "Estimated annual CTC figures based on verified 2026–27 Indian hiring bands.",
    p2Title: "2. Focused 6-Month Skill Path vs. Traditional 2-Yr Master's",
    p2ColMetric: "Comparison",
    p2ColTrad: "2-Yr Theory Degree",
    p2ColSkill: "6-Month Focused Skills",
    p2TimeRow: ["Time to First Salary", "24+ Months waiting", "5–7 Months job-ready"],
    p2CostRow: ["Typical Family Spend", "₹4L – ₹12L tuition", "₹3L – ₹10L+ saved"],
    p2ProofRow: ["What Employers Check", "Written semester marks", "Live practical portfolio"],
    p2Highlight: "18 months faster entry + ₹3L–₹10L saved vs. debt-heavy theory degrees.",
    p3Title: "3. Job Security & AI Safety Score",
    p3SafeLabel: "AI-Resilient Score",
    p3Reassure:
      "Roles built on verified real-world problem solving, security, or client metrics remain strongly protected from basic AI automation.",
    p3EmployersLabel: "Indian & Global Recruiters Hiring This Skill",
    nextStepTitle: "Structured Next Step (Zero Hype, Calm Execution)",
    nextStepBody: (months, shortTitle) =>
      `Follow a focused ${months[0]}–${months[1]} month practical milestone plan for ${shortTitle}: master core job tools in Months 1–3, build 3 real verified projects in Months 4–5, and attend mock technical rounds in Month 6.`,
    footerNote: "Generated independently by Find My Skills · 100% Free Career Intelligence for Indian Families",
  },
  hi: {
    tabLabel: "हिंदी (Hindi)",
    headerBadge: "माता-पिता के लिए करियर और स्किल स्पष्टता रिपोर्ट — 2026–27",
    headerTitle: "सही करियर दिशा, सैलरी और भविष्य की सुरक्षा",
    studentLabel: "विद्यार्थी का नाम",
    qualificationLabel: "वर्तमान शिक्षा",
    cityLabel: "लक्षित शहर",
    trackHeading: "सुझाया गया सबसे उपयुक्त करियर विकल्प",
    whatJobMeansTitle: "इस काम में असल में क्या करना होता है? (सरल शब्दों में)",
    sectionTitle: "हर माता-पिता के लिए 3 सबसे ज़रूरी बातें",
    p1Title: "1. भारत में सैलरी की वास्तविक प्रगति (LPA)",
    p1Fresher: "शुरुआती (Fresher)",
    p1TwoYr: "2 साल अनुभव",
    p1FiveYr: "5 साल अनुभव",
    p1Sub: "2026–27 के वास्तविक भारतीय जॉब मार्केट डेटा पर आधारित अनुमानित सैलरी।",
    p2Title: "2. स्मार्ट तुलना: 6 महीने की प्रैक्टिकल स्किल बनाम 2 साल की डिग्री",
    p2ColMetric: "तुलना बिंदु",
    p2ColTrad: "पारंपरिक 2-साल डिग्री",
    p2ColSkill: "फोकस्ड स्किल रोडमैप",
    p2TimeRow: ["नौकरी लगने का समय", "24+ महीने का इंतज़ार", "5–7 महीने में तैयार"],
    p2CostRow: ["परिवार का अनुमानित खर्च", "₹4 से ₹12 लाख फीस", "₹3 से ₹10 लाख तक की बचत"],
    p2ProofRow: ["कंपनियां क्या देखती हैं", "सिर्फ थ्योरी परीक्षा के अंक", "असली प्रैक्टिकल प्रोजेक्ट्स"],
    p2Highlight: "18 महीने जल्दी नौकरी की शुरुआत और ₹3L–₹10L तक की सीधी बचत।",
    p3Title: "3. नौकरी की सुरक्षा और AI-सुरक्षा स्कोर",
    p3SafeLabel: "AI-सुरक्षित स्कोर",
    p3Reassure:
      "जिन कामों में प्रैक्टिकल निर्णय, डेटा समझ या सिस्टम सुरक्षा शामिल होती है, वे साधारण AI ऑटोमेशन से सुरक्षित रहते हैं।",
    p3EmployersLabel: "इस स्किल में भर्ती करने वाली प्रमुख कंपनियाँ",
    nextStepTitle: "अगला व्यवस्थित कदम (बिना किसी दबाव के)",
    nextStepBody: (months, shortTitle) =>
      `${shortTitle} के लिए ${months[0]}–${months[1]} महीने का स्पष्ट प्लान: पहले 3 महीनों में मुख्य टूल्स सीखना, अगले 2 महीनों में 3 असली प्रोजेक्ट बनाना और आखिरी महीने में इंटरव्यू की पूरी तैयारी।`,
    footerNote: "Find My Skills द्वारा स्वतंत्र रूप से तैयार · भारतीय परिवारों के लिए 100% निःशुल्क रिपोर्ट",
  },
  mr: {
    tabLabel: "मराठी (Marathi)",
    headerBadge: "पालकांसाठी करिअर व कौशल्य स्पष्टता अहवाल — 2026–27",
    headerTitle: "योग्य करिअर निवड, पगार वाढ आणि नोकरीची सुरक्षितता",
    studentLabel: "विद्यार्थ्याचे नाव",
    qualificationLabel: "सध्याचे शिक्षण",
    cityLabel: "लक्ष्य शहर / विभाग",
    trackHeading: "शिफारस केलेले सर्वोत्तम करिअर क्षेत्र",
    whatJobMeansTitle: "या नोकरीत नेमके काम काय असते? (सोप्या भाषेत)",
    sectionTitle: "प्रत्येक पालकांसाठी 3 सर्वात महत्त्वाच्या गोष्टी",
    p1Title: "1. भारतातील पगाराची वास्तविक वाढ (वार्षिक पॅकेज)",
    p1Fresher: "सुरुवात (Fresher)",
    p1TwoYr: "2 वर्षे अनुभव",
    p1FiveYr: "5 वर्षे अनुभव",
    p1Sub: "कल्याण, ठाणे, मुंबई, पुणे आणि प्रमुख भारतीय शहरांतील 2026–27 च्या आकडेवारीनुसार.",
    p2Title: "2. 6 महिन्यांचे प्रॅक्टिकल कौशल्य वि. 2 वर्षांची पारंपरिक पदवी",
    p2ColMetric: "तुलना",
    p2ColTrad: "2 वर्षांची थेअरी पदवी",
    p2ColSkill: "केंद्रित कौशल्य मार्ग",
    p2TimeRow: ["नोकरीसाठी लागणारा वेळ", "24+ महिने प्रतीक्षा", "5–7 महिन्यांत तयारी"],
    p2CostRow: ["कुटुंबाचा अंदाजे खर्च", "₹4 ते ₹12 लाख फी", "₹3 ते ₹10 लाखांची बचत"],
    p2ProofRow: ["कंपन्या काय तपासतात", "फक्त लेखी परीक्षा गुण", "प्रत्यक्ष प्रोजेक्ट्स व कौशल्य"],
    p2Highlight: "18 महिने आधी करिअरची सुरुवात आणि ₹3L–₹10L ची थेट बचत.",
    p3Title: "3. नोकरीची सुरक्षितता आणि AI-संरक्षण स्कोर",
    p3SafeLabel: "AI-सुरक्षित गुण",
    p3Reassure:
      "प्रत्यक्ष तांत्रिक निर्णय, विश्लेषण किंवा प्रणाली सुरक्षा असलेल्या कौशल्यांवर सामान्य AI मुळे नोकरी जाण्याचा धोका खूप कमी असतो.",
    p3EmployersLabel: "भरती करणाऱ्या नामांकित भारतीय व जागतिक कंपन्या",
    nextStepTitle: "पुढील शांत व नियोजित पाऊल",
    nextStepBody: (months, shortTitle) =>
      `${shortTitle} साठी ${months[0]}–${months[1]} महिन्यांचा टप्प्याटप्प्याचा आराखडा: पहिल्या 3 महिन्यांत मुख्य साधने शिकणे, 4–5 व्या महिन्यात 3 प्रत्यक्ष प्रोजेक्ट्स तयार करणे आणि 6 व्या महिन्यात सराव मुलाखती देणे.`,
    footerNote: "Find My Skills द्वारे स्वतंत्रपणे तयार · भारतीय पालक आणि विद्यार्थ्यांसाठी 100% मोफत",
  },
};

export function buildParentWhatsappUrl(params: {
  lang: ParentLanguage;
  studentName: string;
  track: SkillTrackProfile;
  city: string;
  shareOrigin?: string;
}): string {
  const { lang, studentName, track, city, shareOrigin = "https://findmyskill-in.web.app" } = params;
  const f = `₹${track.salaryLpa.fresher[0]}–${track.salaryLpa.fresher[1]} LPA`;
  const five = `₹${track.salaryLpa.fiveYear[0]}–${track.salaryLpa.fiveYear[1]} LPA`;

  let msg = "";
  if (lang === "hi") {
    msg = `नमस्ते! मैंने Find My Skills पर अपना 2026-27 करियर और स्किल रिपोर्ट देखा।\n\nविद्यार्थी: ${studentName} (${city})\nसर्वोत्तम स्किल पाथ: ${track.title}\nशुरुआती सैलरी: ${f} | 5 साल बाद: ${five}\nAI सुरक्षा स्कोर: ${track.aiSafetyScore}% सुरक्षित\n\nपूरा रोडमैप देखें: ${shareOrigin}/skills/${track.slug}`;
  } else if (lang === "mr") {
    msg = `नमस्कार! मी Find My Skills वर माझा 2026-27 करिअर व कौशल्य अहवाल तपासला.\n\nविद्यार्थी: ${studentName} (${city})\nसर्वोत्तम क्षेत्र: ${track.title}\nसुरुवातीचा पगार: ${f} | 5 वर्षांनी: ${five}\nAI सुरक्षा स्कोर: ${track.aiSafetyScore}% सुरक्षित\n\nसंपूर्ण माहिती पहा: ${shareOrigin}/skills/${track.slug}`;
  } else {
    msg = `Hello! Sharing my Find My Skills 2026-27 Career & Skill Clarity Summary:\n\nStudent: ${studentName} (${city})\nTop Matched Track: ${track.title}\nRealistic Fresher Salary: ${f} | 5-Year Potential: ${five}\nAI Job Safety Score: ${track.aiSafetyScore}%\n\nView full 6-month roadmap: ${shareOrigin}/skills/${track.slug}`;
  }

  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}
