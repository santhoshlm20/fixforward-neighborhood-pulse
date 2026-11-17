import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Category, Severity, Status } from "@/lib/civic/constants";

export type Lang = "en" | "ta";

const en = {
  "app.tagline": "Report It. Track It. Fix It.",
  "nav.dashboard": "Dashboard",
  "nav.report": "Report an issue",
  "nav.myReports": "My reports",
  "nav.map": "Issue map",
  "nav.admin": "Authority dashboard",
  "nav.issues": "Issue queue",
  "nav.departments": "Departments",
  "nav.officer": "Officer workspace",
  "nav.insights": "Civic insights",
  "nav.transparency": "Transparency portal",
  "nav.assistant": "AI assistant",
  "nav.settings": "Profile & settings",
  "nav.notifications": "Notifications",
  "nav.signIn": "Sign in",
  "nav.signOut": "Sign out",
  "nav.getStarted": "Get started",
  "common.viewAll": "View all",
  "common.loading": "Loading…",
  "common.search": "Search",
  "common.all": "All",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.submit": "Submit",
  "common.back": "Back",
  "common.demoData": "Demo data",
  "common.estimate": "Estimate",
  "dash.welcome": "Welcome back",
  "dash.subtitle": "Track your reports and see what's happening in your city.",
  "dash.total": "Reports submitted",
  "dash.inProgress": "In progress",
  "dash.resolved": "Resolved",
  "dash.supported": "Issues you support",
  "dash.recent": "Recent activity",
  "dash.nearby": "Issues around the city",
  "dash.quickReport": "Report an issue",
  "report.title": "Report a civic issue",
  "report.subtitle": "Takes about a minute. AI checks for duplicates and routes it to the right department.",
  "report.step.photo": "Photo",
  "report.step.details": "Details",
  "report.step.location": "Location",
  "report.step.review": "Review",
  "report.photo": "Upload or capture a photo",
  "report.photoHint": "A clear photo helps the team understand the problem. JPG or PNG, up to 8 MB.",
  "report.fieldTitle": "Issue title",
  "report.fieldDescription": "Description",
  "report.descHint": "You can write in English or Tamil.",
  "report.fieldCategory": "Category",
  "report.fieldWhen": "Date and time observed",
  "report.fieldNotes": "Additional notes (optional)",
  "report.fieldArea": "Area / landmark",
  "report.useGps": "Use my location",
  "report.pinHint": "Click the map to place the pin, or drag it.",
  "report.submit": "Submit report",
  "report.analyzing": "Analyzing your report…",
  "reports.empty": "You haven't reported anything yet.",
  "issue.aiAnalysis": "AI classification",
  "issue.priority": "Priority score",
  "issue.duplicates": "Duplicate & community reports",
  "issue.timeline": "Status history",
  "issue.support": "I'm affected too",
  "issue.supported": "You support this",
  "issue.feedback": "Rate the resolution",
  "map.title": "Interactive issue map",
  "map.list": "List",
  "map.map": "Map",
  "map.hotspots": "Hotspots",
  "assistant.title": "AI civic assistant",
  "assistant.placeholder": "Ask about reporting, your reports, or urgent issues…",
  "settings.language": "Language",
  "settings.theme": "Theme",
};

type Dict = typeof en;
export type TKey = keyof Dict;

const ta: Dict = {
  "app.tagline": "புகார் செய்யுங்கள். கண்காணியுங்கள். சரிசெய்யுங்கள்.",
  "nav.dashboard": "முகப்பு",
  "nav.report": "புகார் அளிக்க",
  "nav.myReports": "என் புகார்கள்",
  "nav.map": "பிரச்சினை வரைபடம்",
  "nav.admin": "அதிகாரி முகப்பு",
  "nav.issues": "பிரச்சினை வரிசை",
  "nav.departments": "துறைகள்",
  "nav.officer": "அலுவலர் பணியிடம்",
  "nav.insights": "நகர நுண்ணறிவு",
  "nav.transparency": "வெளிப்படைத்தன்மை",
  "nav.assistant": "AI உதவியாளர்",
  "nav.settings": "சுயவிவரம் & அமைப்புகள்",
  "nav.notifications": "அறிவிப்புகள்",
  "nav.signIn": "உள்நுழைய",
  "nav.signOut": "வெளியேறு",
  "nav.getStarted": "தொடங்குங்கள்",
  "common.viewAll": "அனைத்தும் காண்க",
  "common.loading": "ஏற்றுகிறது…",
  "common.search": "தேடு",
  "common.all": "அனைத்தும்",
  "common.save": "சேமி",
  "common.cancel": "ரத்து",
  "common.submit": "சமர்ப்பி",
  "common.back": "பின்செல்",
  "common.demoData": "மாதிரி தரவு",
  "common.estimate": "மதிப்பீடு",
  "dash.welcome": "மீண்டும் வருக",
  "dash.subtitle": "உங்கள் புகார்களைக் கண்காணித்து நகரில் நடப்பதைப் பாருங்கள்.",
  "dash.total": "சமர்ப்பித்த புகார்கள்",
  "dash.inProgress": "நடைபெறுகிறது",
  "dash.resolved": "தீர்க்கப்பட்டது",
  "dash.supported": "நீங்கள் ஆதரிக்கும் பிரச்சினைகள்",
  "dash.recent": "சமீபத்திய செயல்பாடு",
  "dash.nearby": "நகரம் முழுவதும் பிரச்சினைகள்",
  "dash.quickReport": "புகார் அளிக்க",
  "report.title": "நகர பிரச்சினையைப் புகாரளிக்கவும்",
  "report.subtitle": "சுமார் ஒரு நிமிடம். AI நகல்களைச் சரிபார்த்து சரியான துறைக்கு அனுப்பும்.",
  "report.step.photo": "புகைப்படம்",
  "report.step.details": "விவரங்கள்",
  "report.step.location": "இடம்",
  "report.step.review": "சரிபார்",
  "report.photo": "புகைப்படம் பதிவேற்றவும் அல்லது எடுக்கவும்",
  "report.photoHint": "தெளிவான புகைப்படம் குழுவுக்கு உதவும். JPG அல்லது PNG, 8 MB வரை.",
  "report.fieldTitle": "பிரச்சினையின் தலைப்பு",
  "report.fieldDescription": "விளக்கம்",
  "report.descHint": "ஆங்கிலம் அல்லது தமிழில் எழுதலாம்.",
  "report.fieldCategory": "வகை",
  "report.fieldWhen": "கண்ட தேதி மற்றும் நேரம்",
  "report.fieldNotes": "கூடுதல் குறிப்புகள் (விருப்பம்)",
  "report.fieldArea": "பகுதி / அடையாளம்",
  "report.useGps": "என் இருப்பிடம்",
  "report.pinHint": "வரைபடத்தில் கிளிக் செய்து குறியை வைக்கவும் அல்லது இழுக்கவும்.",
  "report.submit": "புகாரைச் சமர்ப்பி",
  "report.analyzing": "உங்கள் புகார் பகுப்பாய்வு செய்யப்படுகிறது…",
  "reports.empty": "நீங்கள் இன்னும் எதையும் புகாரளிக்கவில்லை.",
  "issue.aiAnalysis": "AI வகைப்பாடு",
  "issue.priority": "முன்னுரிமை மதிப்பெண்",
  "issue.duplicates": "நகல் & சமூக புகார்கள்",
  "issue.timeline": "நிலை வரலாறு",
  "issue.support": "நானும் பாதிக்கப்பட்டேன்",
  "issue.supported": "நீங்கள் ஆதரிக்கிறீர்கள்",
  "issue.feedback": "தீர்வை மதிப்பிடுங்கள்",
  "map.title": "பிரச்சினை வரைபடம்",
  "map.list": "பட்டியல்",
  "map.map": "வரைபடம்",
  "map.hotspots": "அதிக பிரச்சினை பகுதிகள்",
  "assistant.title": "AI நகர உதவியாளர்",
  "assistant.placeholder": "புகாரளித்தல், உங்கள் புகார்கள் அல்லது அவசர பிரச்சினைகள் பற்றி கேளுங்கள்…",
  "settings.language": "மொழி",
  "settings.theme": "தோற்றம்",
};

const CATEGORY_LABELS: Record<Lang, Record<Category, string>> = {
  en: {
    pothole: "Pothole",
    damaged_road: "Damaged road",
    streetlight: "Broken streetlight",
    garbage: "Overflowing garbage",
    water_leakage: "Water leakage",
    drainage: "Drainage blockage",
    public_property: "Damaged public property",
    other: "Other",
  },
  ta: {
    pothole: "சாலைக் குழி",
    damaged_road: "சேதமடைந்த சாலை",
    streetlight: "பழுதான தெருவிளக்கு",
    garbage: "நிரம்பிய குப்பை",
    water_leakage: "நீர் கசிவு",
    drainage: "வடிகால் அடைப்பு",
    public_property: "சேதமடைந்த பொதுச் சொத்து",
    other: "மற்றவை",
  },
};

const STATUS_LABELS: Record<Lang, Record<Status, string>> = {
  en: {
    submitted: "Submitted",
    ai_analyzed: "AI Analyzed",
    assigned: "Assigned",
    in_progress: "In Progress",
    resolution_submitted: "Resolution Submitted",
    verified: "Verified",
    resolved: "Resolved",
    reopened: "Reopened",
    rejected: "Rejected",
  },
  ta: {
    submitted: "சமர்ப்பிக்கப்பட்டது",
    ai_analyzed: "AI பகுப்பாய்வு",
    assigned: "ஒதுக்கப்பட்டது",
    in_progress: "நடைபெறுகிறது",
    resolution_submitted: "தீர்வு சமர்ப்பிக்கப்பட்டது",
    verified: "சரிபார்க்கப்பட்டது",
    resolved: "தீர்க்கப்பட்டது",
    reopened: "மீண்டும் திறக்கப்பட்டது",
    rejected: "நிராகரிக்கப்பட்டது",
  },
};

const SEVERITY_LABELS: Record<Lang, Record<Severity, string>> = {
  en: { low: "Low", medium: "Medium", high: "High", critical: "Critical" },
  ta: { low: "குறைவு", medium: "நடுத்தரம்", high: "அதிகம்", critical: "மிக அவசரம்" },
};

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: TKey) => string;
  cat: (c: Category) => string;
  status: (s: Status) => string;
  sev: (s: Severity) => string;
}

const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    try {
      const stored = localStorage.getItem("ff-lang");
      if (stored === "ta" || stored === "en") setLangState(stored);
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("ff-lang", l);
    } catch {
      /* ignore */
    }
  }, []);
  const dict = lang === "ta" ? ta : en;
  const value: I18n = {
    lang,
    setLang,
    t: (k) => dict[k] ?? en[k] ?? k,
    cat: (c) => CATEGORY_LABELS[lang][c] ?? c,
    status: (s) => STATUS_LABELS[lang][s] ?? s,
    sev: (s) => SEVERITY_LABELS[lang][s] ?? s,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}

export const categoryLabelEn = (c: Category) => CATEGORY_LABELS.en[c];
export const statusLabelEn = (s: Status) => STATUS_LABELS.en[s];
