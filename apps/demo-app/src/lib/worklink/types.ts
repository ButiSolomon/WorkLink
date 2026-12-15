export type Role = "seeker" | "employer" | "admin" | "worker";
export type Lang = "en" | "zu" | "st" | "af";
export type ThemeChoice = "system" | "light" | "dark";
export type JobType = "full_time" | "part_time" | "contract" | "temporary" | "learnership" | "internship";
export type JobStatus = "published" | "pending_review" | "rejected" | "removed" | "closed" | "filled" | "deleted";
export type AppStatus =
  | "submitted"
  | "viewed"
  | "shortlisted"
  | "interview"
  | "unsuccessful"
  | "hired"
  | "withdrawn";
export type Plan = "starter" | "featured" | "pro";
export type TradeKind =
  | "plumber"
  | "electrician"
  | "builder"
  | "welder"
  | "painter"
  | "mechanic"
  | "other"
  | "cleaner"
  | "gardener"
  | "childminder";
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
  | "learn"
  | "listing"
  | "requests"
  | "badges";

export type Review = { id: string; by: string; stars: number; text: string; at: string };

// A photo of finished work. Real uploads carry a compressed data URL in `src`.
// Demo photos have no `src` and are drawn as a light placeholder tile (no download).
export type Photo = { id: string; caption: string; src?: string };

// How far each badge has got. "pending" means sent in, waiting for an admin to check.
export type Check = "none" | "pending" | "ok";

// Badge levels, from easiest to strongest:
// basic: phone code + selfie with ID matched by a person (everyone needs this to go live)
// id: ID number checked with Home Affairs via a verification company, and 2 references phoned
// police: SAPS police clearance certificate seen (needed for work inside homes)
// papers: trade papers seen where the law asks for them (wireman's licence, PIRB, trade certificate)
export type Badges = { basic: Check; id: Check; police: Check; papers: Check };
export type BadgeKey = keyof Badges;

// Who checked a badge, when, and why it was sent back.
export type BadgeNote = { by: string; at: string; result: "ok" | "rejected"; reason: string };

// Facts read from the ID number itself. The full number is not kept in this demo.
export type IdInfo = { dob: string; age: number; sex: "Female" | "Male"; citizen: boolean; last4: string };

export type Trade = {
  id: string;
  name: string;
  trade: TradeKind;
  town: string;
  phone: string;
  about: string;
  years: number;
  plan: Exclude<TradePlan, "none">;
  badges: Badges;
  badgeNotes?: Partial<Record<BadgeKey, BadgeNote>>;
  // For trade "other": what they do, in their own words.
  custom?: string;
  photos: Photo[];
  // Words of a short spoken intro. Demo trades play it with the phone's own voice.
  voiceText: string;
  reviews: Review[];
  // Hidden from customers straight away when someone reports a scam, until an admin checks.
  hidden?: boolean;
  // Banned after a confirmed report. Their ID number is blocked from signing up again.
  banned?: boolean;
};

export type MyTrade = {
  name: string;
  trade: TradeKind;
  custom: string;
  town: string;
  phone: string;
  about: string;
  years: number;
  plan: TradePlan;
  photos: Photo[];
  // A recorded voice note as a data URL, or "".
  voice: string;
  voiceSecs: number;
  waRequests: boolean;
  signedUp: boolean;
  phoneOk: boolean;
  // How the phone number was confirmed. Both ways are free; SMS codes cost money, so they come later.
  phoneVia: "" | "whatsapp" | "email";
  email: string;
  // Only the last 4 digits are kept on the phone in this demo.
  idLast4: string;
  idInfo: IdInfo | null;
  idPhoto: string;
  badgeNotes: Partial<Record<BadgeKey, BadgeNote>>;
  areas: string[];
  refs: { name: string; phone: string }[];
  selfie: string;
  policeDoc: string;
  papersDoc: string;
  badges: Badges;
  consents: { terms: boolean; idCheck: boolean; police: boolean };
};

export type NeedWhen = "today" | "week" | "flexible";

export type Quote = {
  id: string;
  tradeId: string;
  name: string;
  amount: number;
  note: string;
  at: string;
};

// "I need someone": a customer asks for a worker, nearby tradespeople reply with a quote.
export type Need = {
  id: string;
  custom?: string;
  mine: boolean;
  name: string;
  phone: string;
  kind: TradeKind;
  town: string;
  when: NeedWhen;
  details: string;
  at: string;
  status: "open" | "done" | "removed";
  quotes: Quote[];
  picked?: string;
};

export type CourseKind = "learnership" | "short" | "skills";

export type Course = {
  id: string;
  title: string;
  provider: string;
  town: string;
  kind: CourseKind;
  nqf: string;
  months: number;
  stipend: number;
  closing: string;
  reqs: string;
  about: string;
  accredited: boolean;
};

export type CourseApp = {
  id: string;
  courseId: string;
  motivation: string;
  at: string;
  status: "submitted" | "viewed" | "accepted" | "unsuccessful" | "withdrawn";
};

export type FlagKind = "trade" | "need" | "general";
export type FlagReason = "deposit" | "fake" | "unsafe" | "other";

// Scam reports about tradespeople, requests or anything else (job reports use Report).
export type Flag = {
  id: string;
  kind: FlagKind;
  refId: string;
  label: string;
  reason: FlagReason;
  details: string;
  at: string;
  status: "open" | "dismissed" | "actioned";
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
  // Optional: the employer also takes applications on their own website.
  applyUrl?: string;
  // How many job seekers tapped through to that website.
  extClicks?: number;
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
  // "website": the seeker went to the employer's own website. The employer does not get these here.
  via?: "website";
  finishedAt?: string;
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
export type Alerts = { towns: string[]; cats: string[]; waDaily?: boolean };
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
  needs: Need[];
  courses: Course[];
  interested: string[];
  courseApps: CourseApp[];
  adminName: string;
  flags: Flag[];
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
