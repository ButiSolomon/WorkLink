import type { AppStatus, JobType, Plan, ReportReason, TradeKind } from "./types.ts";

export const TRADE_KINDS: TradeKind[] = [
  "plumber",
  "electrician",
  "builder",
  "cleaner",
  "gardener",
  "childminder",
  "painter",
  "welder",
  "mechanic",
  "other",
];

// Areas people search by. "Lekwa farms" covers the farms around Standerton.
export const TOWNS = ["Standerton", "Sakhile", "Morgenzon", "Thuthukani", "Lekwa farms"] as const;

export const JOB_TYPES: JobType[] = [
  "full_time",
  "part_time",
  "contract",
  "temporary",
  "learnership",
  "internship",
];

export const CATS = [
  "Agriculture and Farming",
  "Retail and Sales",
  "Admin and Office",
  "Transport and Logistics",
  "Manufacturing",
  "Security",
  "Hospitality",
  "Construction and Trades",
  "Healthcare",
  "Learnerships and Internships",
] as const;

export const QUALS = [
  "No formal qualification",
  "Grade 10",
  "Grade 11",
  "Matric (Grade 12)",
  "Certificate",
  "Diploma",
  "Degree",
] as const;

export const FLOW: AppStatus[] = ["submitted", "viewed", "shortlisted", "interview", "hired"];

export const PLANS: Record<Plan, [string, string]> = {
  starter: ["Starter ad", "R149 per job"],
  featured: ["Featured ad", "R249 per job"],
  pro: ["Business Pro", "R499 per month"],
};

export const REPORT_REASONS: Record<ReportReason, string> = {
  money: "Asks applicants to pay money",
  fake: "Job or company looks fake",
  wrong: "Wrong or misleading details",
  offensive: "Offensive or unfair to some people",
  other: "Something else",
};

export const REPORT_KEYS = ["money", "fake", "wrong", "offensive", "other"] as const;

export const PIECE = [
  "Car washing",
  "Gardening",
  "Cleaning houses",
  "Looking after children",
  "Selling (spaza or street)",
  "Farm work",
  "Helping a builder",
  "Hair and nails",
  "Cooking for events",
] as const;

export const VOLUNTEER = [
  "Church or youth group",
  "Community clean-up",
  "Soup kitchen",
  "Helping at a school",
  "Sports coaching",
  "Caring for a sick family member",
] as const;

export const SOFT = [
  "Reliable and on time",
  "Good with my hands",
  "Good with people",
  "Good with numbers",
  "Can use a smartphone",
  "Can cook",
  "Physically fit",
  "Can drive (licence)",
] as const;

export const LANGS = [
  "isiZulu",
  "Sesotho",
  "English",
  "Afrikaans",
  "isiNdebele",
  "siSwati",
  "Setswana",
  "Xitsonga",
] as const;

export const DOCS_KEY = "worklink-docs-v2";
export const STORE_KEY = "worklink-demo-v2";

export const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Figtree:wght@400;500;600;700&display=swap";

const SCAM_PATTERNS = [
  /\b(registration|training|uniform|admin|processing|application)\s+fees?\b/gi,
  /\b(pay to apply|must pay|pay first|pay upfront|send money|cash send)\b/gi,
  /\be-?wallets?\b/gi,
  /\bairtime\b/gi,
  /\bdeposits?\b/gi,
  /\bR\s?\d{2,6}\b(?:\s+\w+){0,6}\s+(uniform|training|fee|deposit|airtime)/gi,
];

export function scamHits(text: string): string[] {
  const found = new Set<string>();
  for (const re of SCAM_PATTERNS) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) found.add(m[0].toLowerCase());
  }
  return [...found];
}
