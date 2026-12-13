export type Role = "seeker" | "employer" | "admin" | "worker";
export type Lang = "en" | "zu" | "st";
export type ThemeChoice = "system" | "light" | "dark";
export type JobType = "full_time" | "part_time" | "contract" | "temporary" | "learnership" | "internship";
export type JobStatus = "published" | "pending_review" | "rejected" | "removed" | "closed";
export type AppStatus =
  | "submitted"
  | "viewed"
  | "shortlisted"
  | "interview"
  | "unsuccessful"
  | "hired"
  | "withdrawn";
export type Plan = "starter" | "featured" | "pro";
export type TradeKind = "plumber" | "electrician" | "builder" | "welder" | "painter" | "mechanic";
// Listing is free for tradespeople (Buti, 2026-12-13): many are work seekers too.
export type TradePlan = "none" | "listed";
export type ReportReason = "money" | "fake" | "wrong" | "offensive" | "other";
export type CvTemplate = "classic" | "modern" | "simple";
export type SortKey = "match" | "closing" | "new" | "pay";
export type TabId =
  | "jobs"
  | "apps"
  | "saved"
  | "cv"
  | "profile"
  | "dash"
  | "post"
  | "company"
  | "review"
  | "reports"
  | "verify"
  | "overview"
  | "listing";

export type Trade = {
  id: string;
  name: string;
  trade: TradeKind;
  town: string;
  phone: string;
  about: string;
  years: number;
  plan: Exclude<TradePlan, "none">;
  verified: boolean;
};

export type MyTrade = {
  name: string;
  trade: TradeKind;
  town: string;
  phone: string;
  about: string;
  years: number;
  plan: TradePlan;
};

export type Employer = {
  id: string;
  name: string;
  town: string;
  industry: string;
  verified: boolean;
  plan: Plan;
};

export type Job = {
  id: string;
  employerId: string;
  title: string;
  town: string;
  type: JobType;
  category: string;
  salaryMin: number;
  salaryMax: number;
  closing: string;
  featured: boolean;
  desc: string;
  reqs: string;
  qual: string;
  status: JobStatus;
  posted: string;
  rejectReason?: string;
};

export type Education = { id: string; what: string; where: string; year: string };
export type Experience = { id: string; role: string; org: string; years: string; did: string };
export type Reference = { id: string; name: string; rel: string; phone: string };

export type CV = {
  template: CvTemplate;
  objective: string;
  education: Education[];
  experience: Experience[];
  skills: string;
  references: Reference[];
};

export type Me = {
  id: "me";
  name: string;
  phone: string;
  email: string;
  town: string;
  qual: string;
  signedUp: boolean;
  deletionRequested?: boolean;
  consents: { terms: boolean; share: boolean; email: boolean; whatsapp: boolean };
};

export type Other = {
  id: string;
  name: string;
  town: string;
  headline: string;
  qual: string;
  phone: string;
  skills: string[];
  exp: string;
};

export type Application = {
  id: string;
  jobId: string;
  applicantId: string;
  status: AppStatus;
  cover: string;
  notes: string;
  interviewAt?: string;
  history: { s: AppStatus; at: string }[];
};

export type Doc = {
  id: string;
  type: "pdf" | "img";
  data: string;
  size: number;
  name: string;
  kind: string;
};

export type Report = {
  id: string;
  jobId: string;
  reason: ReportReason;
  details: string;
  at: string;
  status: "open" | "dismissed" | "removed";
};

export type Note = { id: string; to: string; text: string; at: string; read: boolean };
export type Alerts = { towns: string[]; cats: string[] };
export type Prefs = { lang: Lang; dataSaver: boolean; theme: ThemeChoice };

export type Filters = {
  q: string;
  town: string;
  type: string;
  cat: string;
  sort: SortKey;
  qualify: boolean;
  alertsOnly: boolean;
  pay: number;
};

export type Data = {
  role: Role;
  me: Me;
  cv: CV;
  employers: Employer[];
  jobs: Job[];
  trades: Trade[];
  myTrade: MyTrade;
  others: Other[];
  myEmployer: string;
  prefs: Prefs;
  docs: Doc[];
  reports: Report[];
  apps: Application[];
  saved: string[];
  notes: Note[];
  alerts: Alerts;
  filters: Filters;
  tab: Record<Role, TabId>;
};
