import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { clearDocs, writeDocs } from "./docs";
import { day, employerBy, uid } from "./format";
import { demoQuotes, idInfo } from "./local";
import { seed } from "./seed";
import type {
  Alerts,
  AppStatus,
  Application,
  CV,
  Data,
  Doc,
  Education,
  Experience,
  Filters,
  BadgeKey,
  Check,
  FlagKind,
  FlagReason,
  Need,
  NeedWhen,
  Photo,
  TradeKind,
  Job,
  Me,
  MyTrade,
  Plan,
  Prefs,
  Reference,
  ReportReason,
  Role,
  TabId,
} from "./types";

export type QuickInput = {
  qual: string;
  year: string;
  school: string;
  piece: string[];
  other: string;
  vol: string[];
  soft: string[];
  licence: string;
  langs: string[];
  want: string;
};

export type JobInput = {
  title: string;
  town: string;
  type: Job["type"];
  category: string;
  qual: string;
  salaryMin: number;
  salaryMax: number;
  closing: string;
  desc: string;
  reqs: string;
  tier: "starter" | "featured";
  applyUrl: string;
};

export type NeedInput = {
  custom?: string;
  name: string;
  phone: string;
  kind: TradeKind;
  town: string;
  when: NeedWhen;
  details: string;
};

export type SignupInput = {
  name: string;
  phone: string;
  idNumber: string;
  selfie: string;
  idPhoto: string;
  trade: TradeKind;
  custom: string;
  town: string;
  areas: string[];
  years: number;
  about: string;
  refs: { name: string; phone: string }[];
  policeDoc: string;
  papersDoc: string;
  consents: { terms: boolean; idCheck: boolean; police: boolean };
};


// Photos and a voice note live in the phone's own storage in this demo, so cap them.
export const MEDIA_LIMIT = 1_500_000;
export const MAX_PHOTOS = 6;

type Actions = {
  setRole: (role: Role) => void;
  setTab: (role: Role, tab: TabId) => void;
  setPrefs: (patch: Partial<Prefs>) => void;
  setFilters: (patch: Partial<Filters>) => void;
  toggleSave: (jobId: string) => "saved" | "removed";
  apply: (jobId: string, cover: string) => void;
  withdraw: (id: string) => void;
  updateMe: (patch: Partial<Pick<Me, "name" | "phone" | "email" | "town" | "qual">>) => void;
  setConsent: (key: keyof Me["consents"], value: boolean) => void;
  requestDeletion: () => void;
  setAlerts: (alerts: Alerts) => void;
  patchCv: (patch: Partial<Pick<CV, "objective" | "skills" | "template">>) => void;
  patchEdu: (id: string, patch: Partial<Education>) => void;
  patchExp: (id: string, patch: Partial<Experience>) => void;
  patchRef: (id: string, patch: Partial<Reference>) => void;
  addEdu: () => void;
  addExp: () => void;
  addRef: () => void;
  delEdu: (id: string) => void;
  delExp: (id: string) => void;
  delRef: (id: string) => void;
  applyQuickCv: (input: QuickInput) => void;
  addDoc: (doc: Omit<Doc, "id">) => boolean;
  removeDoc: (id: string) => void;
  postJob: (input: JobInput) => "salary" | "ok";
  updateCompany: (patch: { name: string; industry: string; town: string }) => void;
  setPlan: (plan: Plan) => void;
  setMyEmployer: (id: string) => void;
  setAppStatus: (id: string, status: AppStatus) => void;
  setAppNotes: (id: string, notes: string) => void;
  setInterview: (id: string, interviewAt: string) => void;
  closeJob: (id: string) => void;
  approveJob: (id: string) => boolean;
  rejectJob: (id: string, reason: string) => void;
  reportJob: (jobId: string, reason: ReportReason, details: string) => void;
  removeReported: (reportId: string) => void;
  dismissReports: (jobId: string) => void;
  verifyEmployer: (id: string) => void;
  updateMyTrade: (patch: Partial<MyTrade>) => void;
  setListed: (on: boolean) => void;
  markInboxRead: () => void;
  reset: () => void;
  postNeed: (input: NeedInput) => string;
  addDemoQuotes: (needId: string) => number;
  quoteNeed: (needId: string, amount: number, note: string) => void;
  pickQuote: (needId: string, quoteId: string) => void;
  closeNeed: (needId: string) => void;
  addReview: (tradeId: string, stars: number, text: string) => void;
  addPhoto: (photo: Omit<Photo, "id">) => "ok" | "full" | "big";
  removePhoto: (id: string) => void;
  setVoice: (voice: string, secs: number) => "ok" | "big";
  setWaRequests: (on: boolean) => void;
  toggleInterest: (courseId: string) => boolean;
  flag: (kind: FlagKind, refId: string, label: string, reason: FlagReason, details: string) => void;
  dismissFlag: (id: string) => void;
  actOnFlag: (id: string) => void;
  confirmPhone: (via: "whatsapp" | "email", phone: string, email: string) => void;
  signupTrade: (input: SignupInput) => void;
  sendBadgeDoc: (key: "police" | "papers", data: string, consent: boolean) => "ok" | "big";
  sendRefs: (refs: { name: string; phone: string }[]) => void;
  setBadge: (tradeId: string, key: BadgeKey, result: "ok" | "rejected", reason: string) => void;
  setAdminName: (name: string) => void;
  resendBasic: (selfie: string, idPhoto: string) => void;
  fillJob: (id: string) => void;
  deleteJob: (id: string) => void;
  extendJob: (id: string, days: number) => void;
  adminRemoveJob: (id: string, reason: string) => void;
  applyCourse: (courseId: string, motivation: string) => void;
  withdrawCourse: (id: string) => void;
  openExternal: (jobId: string) => void;
  markExtDone: (appId: string) => void;
};

function mediaSize(photos: Photo[], voice: string, ...docs: string[]) {
  return photos.reduce((sum, p) => sum + (p.src?.length ?? 0), 0) + voice.length + docs.reduce((sum, d) => sum + d.length, 0);
}

const BADGE_NAME: Record<BadgeKey, string> = {
  basic: "Basic (phone and selfie with ID)",
  id: "ID checked",
  police: "Police cleared",
  papers: "Qualified (trade papers)",
};

export type Store = Data & Actions;

const memory = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (name) => (typeof window === "undefined" ? (memory.get(name) ?? null) : localStorage.getItem(name)),
  setItem: (name, value) => {
    if (typeof window === "undefined") memory.set(name, value);
    else {
      try {
        localStorage.setItem(name, value);
      } catch {
        /* phone storage full: keep working in memory for this visit */
      }
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined") memory.delete(name);
    else localStorage.removeItem(name);
  },
};

// Only customers who chose this tradesperson in one of their requests may review them.
export function hiredBy(needs: Need[], tradeId: string) {
  return needs.some((n) => n.mine && n.picked && n.quotes.some((q) => q.id === n.picked && q.tradeId === tradeId));
}

function note(to: string, text: string) {
  return { id: uid("n"), to, text, at: new Date().toISOString(), read: false };
}

export const useWorklink = create<Store>()(
  persist(
    (set, get) => ({
      ...seed(),
      setRole: (role) => set({ role }),
      setTab: (role, tab) => set((s) => ({ tab: { ...s.tab, [role]: tab } })),
      setPrefs: (patch) => set((s) => ({ prefs: { ...s.prefs, ...patch } })),
      setFilters: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
      toggleSave: (jobId) => {
        const has = get().saved.includes(jobId);
        set((s) => ({ saved: has ? s.saved.filter((id) => id !== jobId) : [...s.saved, jobId] }));
        return has ? "removed" : "saved";
      },
      apply: (jobId, cover) => {
        const s = get();
        if (s.apps.some((a) => a.jobId === jobId && a.applicantId === "me" && a.status !== "withdrawn" && a.via !== "website")) return;
        const job = s.jobs.find((j) => j.id === jobId);
        if (!job) return;
        const employer = employerBy(s.employers, job.employerId);
        const now = new Date().toISOString();
        const application: Application = {
          id: uid("a"),
          jobId,
          applicantId: "me",
          status: "submitted",
          cover,
          notes: "",
          history: [{ s: "submitted", at: now }],
        };
        set({
          apps: [application, ...s.apps],
          me: { ...s.me, consents: { ...s.me.consents, share: true } },
          notes: [
            note("me", `Application sent: ${job.title} at ${employer.name}.`),
            note(job.employerId, `New applicant: ${s.me.name} applied for ${job.title}.`),
            ...s.notes,
          ],
        });
      },
      withdraw: (id) => {
        const s = get();
        const app = s.apps.find((a) => a.id === id);
        if (!app) return;
        const now = new Date().toISOString();
        set({
          apps: s.apps.map((a) =>
            a.id === id ? { ...a, status: "withdrawn", history: [...a.history, { s: "withdrawn", at: now }] } : a,
          ),
        });
      },
      updateMe: (patch) => set((s) => ({ me: { ...s.me, ...patch } })),
      setConsent: (key, value) =>
        set((s) => ({ me: { ...s.me, consents: { ...s.me.consents, [key]: value } } })),
      requestDeletion: () => set((s) => ({ me: { ...s.me, deletionRequested: true } })),
      setAlerts: (alerts) => set({ alerts }),
      patchCv: (patch) => set((s) => ({ cv: { ...s.cv, ...patch } })),
      patchEdu: (id, patch) =>
        set((s) => ({ cv: { ...s.cv, education: s.cv.education.map((e) => (e.id === id ? { ...e, ...patch } : e)) } })),
      patchExp: (id, patch) =>
        set((s) => ({ cv: { ...s.cv, experience: s.cv.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)) } })),
      patchRef: (id, patch) =>
        set((s) => ({ cv: { ...s.cv, references: s.cv.references.map((e) => (e.id === id ? { ...e, ...patch } : e)) } })),
      addEdu: () =>
        set((s) => ({ cv: { ...s.cv, education: [...s.cv.education, { id: uid("ed"), what: "", where: "", year: "" }] } })),
      addExp: () =>
        set((s) => ({
          cv: { ...s.cv, experience: [...s.cv.experience, { id: uid("ex"), role: "", org: "", years: "", did: "" }] },
        })),
      addRef: () =>
        set((s) => ({ cv: { ...s.cv, references: [...s.cv.references, { id: uid("rf"), name: "", rel: "", phone: "" }] } })),
      delEdu: (id) => set((s) => ({ cv: { ...s.cv, education: s.cv.education.filter((e) => e.id !== id) } })),
      delExp: (id) => set((s) => ({ cv: { ...s.cv, experience: s.cv.experience.filter((e) => e.id !== id) } })),
      delRef: (id) => set((s) => ({ cv: { ...s.cv, references: s.cv.references.filter((e) => e.id !== id) } })),
      applyQuickCv: (input) => {
        const s = get();
        const strengths = input.soft
          .filter((x) => x !== "Can drive (licence)")
          .slice(0, 2)
          .map((x) => x.toLowerCase())
          .join(" and ");
        const qualBit = input.qual === "No formal qualification" ? "Hard-working" : `${input.qual.replace(" (Grade 12)", "")} holder`;
        const want = input.want.trim() || "general work";
        const objective = `${qualBit} from ${s.me.town}${strengths ? `, ${strengths}` : ""}. Looking for ${want} where I can work hard, learn and grow.`;
        const experience = [];
        const piece = [...input.piece, input.other.trim()].filter(Boolean);
        if (piece.length) {
          experience.push({
            id: uid("ex"),
            role: "Piece jobs",
            org: `Self-employed, ${s.me.town}`,
            years: "",
            did: `${piece.join(", ")}. Found my own customers, worked unsupervised and handled money honestly.`,
          });
        }
        if (input.vol.length) {
          experience.push({
            id: uid("ex"),
            role: "Community volunteer",
            org: s.me.town,
            years: "",
            did: `${input.vol.join(", ")}. Showed up when needed and worked well with others.`,
          });
        }
        const skills = [
          ...input.soft.map((x) => (x === "Can drive (licence)" && input.licence.trim() ? `Driver's licence ${input.licence.trim()}` : x)),
          ...input.langs,
        ].join(", ");
        const references = s.cv.references.some((r) => r.name)
          ? s.cv.references
          : [{ id: uid("rf"), name: "", rel: "Teacher, pastor or someone you worked for", phone: "" }];
        set({
          me: { ...s.me, qual: input.qual },
          cv: {
            ...s.cv,
            objective,
            education: [{ id: uid("ed"), what: input.qual, where: input.school.trim(), year: input.year.trim() }],
            experience,
            skills,
            references,
          },
        });
      },
      addDoc: (doc) => {
        const next = [...get().docs, { id: uid("d"), ...doc }];
        try {
          writeDocs(next);
        } catch {
          return false;
        }
        set({ docs: next });
        return true;
      },
      removeDoc: (id) => {
        const next = get().docs.filter((d) => d.id !== id);
        try {
          writeDocs(next);
        } catch {
          /* still drop it from memory */
        }
        set({ docs: next });
      },
      postJob: (input) => {
        if (input.salaryMax && input.salaryMin && input.salaryMax < input.salaryMin) return "salary";
        const s = get();
        const title = input.title.trim();
        const job: Job = {
          id: uid("j"),
          employerId: s.myEmployer,
          title,
          town: input.town,
          type: input.type,
          category: input.category,
          qual: input.qual,
          salaryMin: input.salaryMin,
          salaryMax: input.salaryMax,
          closing: input.closing,
          featured: input.tier === "featured",
          desc: input.desc.trim(),
          reqs: input.reqs.trim() || "None stated.",
          applyUrl: input.applyUrl.trim() || undefined,
          status: "pending_review",
          posted: day(0),
        };
        set({
          jobs: [job, ...s.jobs],
          notes: [note("admin", `New job to review: ${title}`), ...s.notes],
        });
        return "ok";
      },
      updateCompany: (patch) => {
        const id = get().myEmployer;
        set((s) => ({
          employers: s.employers.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        }));
      },
      setPlan: (plan) => {
        const id = get().myEmployer;
        set((s) => ({ employers: s.employers.map((e) => (e.id === id ? { ...e, plan } : e)) }));
      },
      setMyEmployer: (id) => set({ myEmployer: id }),
      setAppStatus: (id, status) => {
        const s = get();
        const app = s.apps.find((a) => a.id === id);
        if (!app || app.status === status) return;
        const job = s.jobs.find((j) => j.id === app.jobId);
        const now = new Date().toISOString();
        const employer = job ? employerBy(s.employers, job.employerId) : null;
        const extra =
          app.applicantId === "me" && job && employer
            ? [note("me", `${employer.name}: your application for ${job.title} is now "${status.replaceAll("_", " ")}".`)]
            : [];
        set({
          apps: s.apps.map((a) => (a.id === id ? { ...a, status, history: [...a.history, { s: status, at: now }] } : a)),
          notes: [...extra, ...s.notes],
        });
      },
      setAppNotes: (id, notes) => set((s) => ({ apps: s.apps.map((a) => (a.id === id ? { ...a, notes } : a)) })),
      setInterview: (id, interviewAt) => {
        const s = get();
        const app = s.apps.find((a) => a.id === id);
        if (!app || app.interviewAt === interviewAt) return;
        const job = s.jobs.find((j) => j.id === app.jobId);
        const employer = job ? employerBy(s.employers, job.employerId) : null;
        const extra =
          app.applicantId === "me" && job && employer && interviewAt
            ? [note("me", `${employer.name} set an interview for ${job.title}.`)]
            : [];
        set({
          apps: s.apps.map((a) => (a.id === id ? { ...a, interviewAt } : a)),
          notes: [...extra, ...s.notes],
        });
      },
      closeJob: (id) => set((s) => ({ jobs: s.jobs.map((j) => (j.id === id ? { ...j, status: "closed" } : j)) })),
      approveJob: (id) => {
        const s = get();
        const job = s.jobs.find((j) => j.id === id);
        if (!job) return false;
        const employer = employerBy(s.employers, job.employerId);
        if (!employer.verified) return false;
        set({
          jobs: s.jobs.map((j) => (j.id === id ? { ...j, status: "published", posted: day(0) } : j)),
          notes: [
            note(job.employerId, `Your job "${job.title}" is approved and live.`),
            note("admin", `Approved: ${job.title}`),
            ...s.notes,
          ],
        });
        return true;
      },
      rejectJob: (id, reason) => {
        const s = get();
        const job = s.jobs.find((j) => j.id === id);
        if (!job) return;
        set({
          jobs: s.jobs.map((j) => (j.id === id ? { ...j, status: "rejected", rejectReason: reason } : j)),
          notes: [note(job.employerId, `Your job "${job.title}" was not approved: ${reason}`), ...s.notes],
        });
      },
      reportJob: (jobId, reason, details) => {
        const s = get();
        const job = s.jobs.find((j) => j.id === jobId);
        if (!job) return;
        set({
          reports: [{ id: uid("r"), jobId, reason, details, at: new Date().toISOString(), status: "open" }, ...s.reports],
          notes: [note("admin", `Job reported: ${job.title}`), ...s.notes],
        });
      },
      removeReported: (reportId) => {
        const s = get();
        const report = s.reports.find((r) => r.id === reportId);
        if (!report) return;
        const job = s.jobs.find((j) => j.id === report.jobId);
        if (!job) return;
        set({
          jobs: s.jobs.map((j) => (j.id === job.id ? { ...j, status: "removed" } : j)),
          reports: s.reports.map((r) => (r.jobId === job.id && r.status === "open" ? { ...r, status: "removed" } : r)),
          notes: [note(job.employerId, `Your job "${job.title}" was removed after reports from job seekers.`), ...s.notes],
        });
      },
      dismissReports: (jobId) =>
        set((s) => ({
          reports: s.reports.map((r) => (r.jobId === jobId && r.status === "open" ? { ...r, status: "dismissed" } : r)),
        })),
      verifyEmployer: (id) => {
        const employer = get().employers.find((e) => e.id === id);
        if (!employer) return;
        set((s) => ({
          employers: s.employers.map((e) => (e.id === id ? { ...e, verified: true } : e)),
          notes: [note(id, "Your company is verified."), ...s.notes],
        }));
      },
      updateMyTrade: (patch) => set((s) => ({ myTrade: { ...s.myTrade, ...patch } })),
      setListed: (on) => {
        set((s) => ({ myTrade: { ...s.myTrade, plan: on ? "listed" : "none" } }));
      },
      markInboxRead: () => {
        const s = get();
        const to = s.role === "employer" ? s.myEmployer : s.role === "admin" ? "admin" : "me";
        set({ notes: s.notes.map((n) => (n.to === to ? { ...n, read: true } : n)) });
      },
      reset: () => {
        try {
          clearDocs();
        } catch {
          /* ignore */
        }
        set(seed());
      },
      postNeed: (input) => {
        const s = get();
        const id = uid("nd");
        const need: Need = {
          id,
          mine: true,
          name: input.name.trim() || s.me.name,
          phone: input.phone.trim() || s.me.phone,
          kind: input.kind,
          custom: input.kind === "other" ? input.custom?.trim() : undefined,
          town: input.town,
          when: input.when,
          details: input.details.trim(),
          at: new Date().toISOString(),
          status: "open",
          quotes: [],
        };
        set({ needs: [need, ...s.needs], notes: [note("admin", `New request: ${input.kind} in ${input.town}`), ...s.notes] });
        return id;
      },
      addDemoQuotes: (needId) => {
        const s = get();
        const need = s.needs.find((n) => n.id === needId);
        if (!need || need.status !== "open") return 0;
        const quotes = demoQuotes(need, s.trades, new Date().toISOString());
        if (!quotes.length) return 0;
        set({
          needs: s.needs.map((n) => (n.id === needId ? { ...n, quotes: [...n.quotes, ...quotes] } : n)),
          notes: [
            note("me", `${quotes.length} quote${quotes.length === 1 ? "" : "s"} for your request: ${quotes.map((q) => `${q.name} R${q.amount}`).join(", ")}.`),
            ...s.notes,
          ],
        });
        return quotes.length;
      },
      quoteNeed: (needId, amount, text) => {
        const s = get();
        const need = s.needs.find((n) => n.id === needId);
        if (!need) return;
        const quote = { id: uid("q"), tradeId: "me", name: s.myTrade.name, amount, note: text.trim(), at: new Date().toISOString() };
        set({
          needs: s.needs.map((n) =>
            n.id === needId ? { ...n, quotes: [...n.quotes.filter((q) => q.tradeId !== "me"), quote] } : n,
          ),
          notes: need.mine ? [note("me", `New quote from ${s.myTrade.name}: R${amount}.`), ...s.notes] : s.notes,
        });
      },
      pickQuote: (needId, quoteId) =>
        set((s) => ({ needs: s.needs.map((n) => (n.id === needId ? { ...n, picked: quoteId } : n)) })),
      closeNeed: (needId) =>
        set((s) => ({ needs: s.needs.map((n) => (n.id === needId ? { ...n, status: "done" } : n)) })),
      addReview: (tradeId, stars, text) => {
        const s = get();
        if (!hiredBy(s.needs, tradeId)) return;
        // One review per person per tradesperson: a new one replaces your old one.
        const review = { id: `rv-me-${tradeId}`, by: `${s.me.name.split(" ")[0]}, ${s.me.town}`, stars, text: text.trim(), at: new Date().toISOString() };
        set({
          trades: s.trades.map((tr) =>
            tr.id === tradeId ? { ...tr, reviews: [review, ...tr.reviews.filter((r) => r.id !== review.id)] } : tr,
          ),
        });
      },
      addPhoto: (photo) => {
        const s = get();
        if (s.myTrade.photos.length >= MAX_PHOTOS) return "full";
        const next = [...s.myTrade.photos, { id: uid("ph"), ...photo }];
        if (mediaSize(next, s.myTrade.voice, s.myTrade.selfie, s.myTrade.policeDoc, s.myTrade.papersDoc) > MEDIA_LIMIT) return "big";
        set({ myTrade: { ...s.myTrade, photos: next } });
        return "ok";
      },
      removePhoto: (id) =>
        set((s) => ({ myTrade: { ...s.myTrade, photos: s.myTrade.photos.filter((p) => p.id !== id) } })),
      setVoice: (voice, secs) => {
        const s = get();
        if (mediaSize(s.myTrade.photos, voice, s.myTrade.selfie, s.myTrade.policeDoc, s.myTrade.papersDoc) > MEDIA_LIMIT) return "big";
        set({ myTrade: { ...s.myTrade, voice, voiceSecs: secs } });
        return "ok";
      },
      setWaRequests: (on) => set((s) => ({ myTrade: { ...s.myTrade, waRequests: on } })),
      toggleInterest: (courseId) => {
        const has = get().interested.includes(courseId);
        set((s) => ({ interested: has ? s.interested.filter((id) => id !== courseId) : [...s.interested, courseId] }));
        return !has;
      },
      flag: (kind, refId, label, reason, details) => {
        const s = get();
        set({
          flags: [{ id: uid("f"), kind, refId, label, reason, details: details.trim(), at: new Date().toISOString(), status: "open" }, ...s.flags],
          // A reported tradesperson is hidden from customers straight away, until an admin checks.
          trades: kind === "trade" ? s.trades.map((tr) => (tr.id === refId ? { ...tr, hidden: true } : tr)) : s.trades,
          notes: [note("admin", `Scam report: ${label}${kind === "trade" ? " (hidden until checked)" : ""}`), ...s.notes],
        });
      },
      dismissFlag: (id) => {
        const s = get();
        const f = s.flags.find((x) => x.id === id);
        if (!f) return;
        const flags = s.flags.map((x) => (x.id === id ? { ...x, status: "dismissed" as const } : x));
        // Show the tradesperson again once no other report about them is open.
        const stillOpen = flags.some((x) => x.kind === "trade" && x.refId === f.refId && x.status === "open");
        set({
          flags,
          trades: f.kind === "trade" && !stillOpen ? s.trades.map((tr) => (tr.id === f.refId ? { ...tr, hidden: false } : tr)) : s.trades,
        });
      },
      actOnFlag: (id) => {
        const s = get();
        const f = s.flags.find((x) => x.id === id);
        if (!f) return;
        set({
          flags: s.flags.map((x) => (x.kind === f.kind && x.refId === f.refId && x.status === "open" ? { ...x, status: "actioned" } : x)),
          trades: f.kind === "trade" ? s.trades.map((tr) => (tr.id === f.refId ? { ...tr, hidden: true, banned: true } : tr)) : s.trades,
          needs: f.kind === "need" ? s.needs.map((n) => (n.id === f.refId ? { ...n, status: "removed" } : n)) : s.needs,
        });
      },
      confirmPhone: (via, phone, email) =>
        set((s) => ({ myTrade: { ...s.myTrade, phoneOk: true, phoneVia: via, phone: phone.trim() || s.myTrade.phone, email: email.trim() } })),
      signupTrade: (input) => {
        const s = get();
        const id = input.idNumber.replace(/\s/g, "");
        const pend = (on: boolean): Check => (on ? "pending" : "none");
        set({
          myTrade: {
            ...s.myTrade,
            name: input.name.trim(),
            phone: input.phone.trim(),
            idLast4: id.slice(-4),
            idInfo: idInfo(id),
            selfie: input.selfie,
            idPhoto: input.idPhoto,
            trade: input.trade,
            custom: input.trade === "other" ? input.custom.trim() : "",
            badgeNotes: {},
            town: input.town,
            areas: input.areas,
            years: input.years,
            about: input.about.trim(),
            refs: input.refs,
            policeDoc: input.policeDoc,
            papersDoc: input.papersDoc,
            consents: input.consents,
            signedUp: true,
            phoneOk: true,
            plan: "listed",
            badges: {
              basic: "pending",
              id: pend(input.consents.idCheck && input.refs.length >= 2),
              police: pend(Boolean(input.policeDoc) && input.consents.police),
              papers: pend(Boolean(input.papersDoc)),
            },
          },
          notes: [
            note("admin", `New tradesperson to check: ${input.name.trim()} (${input.trade}, ${input.town})`),
            note("me", "Thanks for signing up. We will check your selfie with ID, usually within a day. Then you go live on the list."),
            ...s.notes,
          ],
        });
      },
      sendBadgeDoc: (key, data, consent) => {
        const s = get();
        const mt = s.myTrade;
        const docs = { policeDoc: mt.policeDoc, papersDoc: mt.papersDoc, [key === "police" ? "policeDoc" : "papersDoc"]: data };
        if (mediaSize(mt.photos, mt.voice, mt.selfie, docs.policeDoc, docs.papersDoc) > MEDIA_LIMIT) return "big";
        set({
          myTrade: {
            ...mt,
            ...docs,
            consents: key === "police" ? { ...mt.consents, police: consent } : mt.consents,
            badges: { ...mt.badges, [key]: "pending" },
          },
          notes: [note("admin", `${mt.name} sent papers for: ${BADGE_NAME[key]}`), ...s.notes],
        });
        return "ok";
      },
      sendRefs: (refs) => {
        const s = get();
        set({
          myTrade: { ...s.myTrade, refs, consents: { ...s.myTrade.consents, idCheck: true }, badges: { ...s.myTrade.badges, id: "pending" } },
          notes: [note("admin", `${s.myTrade.name} asked for the ID checked badge`), ...s.notes],
        });
      },
      setBadge: (tradeId, key, result, reason) => {
        const s = get();
        const check: Check = result === "ok" ? "ok" : "none";
        const record = { by: s.adminName.trim() || "Admin", at: new Date().toISOString(), result, reason: reason.trim() };
        const msg = result === "ok"
          ? `Badge approved: ${BADGE_NAME[key]}.`
          : `Badge not approved: ${BADGE_NAME[key]}. Reason: ${reason.trim()}. Please fix it and send again from My listing.`;
        if (tradeId === "me") {
          set({
            myTrade: {
              ...s.myTrade,
              badges: { ...s.myTrade.badges, [key]: check },
              badgeNotes: { ...s.myTrade.badgeNotes, [key]: record },
            },
            notes: [note("me", msg), ...s.notes],
          });
          return;
        }
        set({
          trades: s.trades.map((tr) =>
            tr.id === tradeId ? { ...tr, badges: { ...tr.badges, [key]: check }, badgeNotes: { ...tr.badgeNotes, [key]: record } } : tr,
          ),
        });
      },
      setAdminName: (adminName) => set({ adminName }),
      resendBasic: (selfie, idPhoto) => {
        const s = get();
        set({
          myTrade: { ...s.myTrade, selfie: selfie || s.myTrade.selfie, idPhoto: idPhoto || s.myTrade.idPhoto, badges: { ...s.myTrade.badges, basic: "pending" } },
          notes: [note("admin", `${s.myTrade.name} sent a new selfie with ID`), ...s.notes],
        });
      },
      fillJob: (id) => {
        const s = get();
        const job = s.jobs.find((j) => j.id === id);
        if (!job) return;
        set({
          jobs: s.jobs.map((j) => (j.id === id ? { ...j, status: "filled" } : j)),
          notes: s.apps.some((a) => a.jobId === id && a.applicantId === "me" && !["withdrawn", "hired", "unsuccessful"].includes(a.status))
            ? [note("me", `${job.title}: this position has been filled. Keep going, more jobs are coming.`), ...s.notes]
            : s.notes,
        });
      },
      deleteJob: (id) => {
        const s = get();
        const job = s.jobs.find((j) => j.id === id);
        if (!job) return;
        set({
          jobs: s.jobs.map((j) => (j.id === id ? { ...j, status: "deleted" } : j)),
          saved: s.saved.filter((x) => x !== id),
          notes: s.apps.some((a) => a.jobId === id && a.applicantId === "me" && a.status !== "withdrawn")
            ? [note("me", `${job.title}: the employer removed this job.`), ...s.notes]
            : s.notes,
        });
      },
      extendJob: (id, days) =>
        set((s) => ({
          jobs: s.jobs.map((j) => {
            if (j.id !== id) return j;
            const base = new Date(`${j.closing}T12:00:00`) > new Date() ? new Date(`${j.closing}T12:00:00`) : new Date();
            base.setDate(base.getDate() + days);
            return { ...j, closing: base.toISOString().slice(0, 10), status: j.status === "closed" ? "published" : j.status };
          }),
        })),
      adminRemoveJob: (id, reason) => {
        const s = get();
        const job = s.jobs.find((j) => j.id === id);
        if (!job) return;
        set({
          jobs: s.jobs.map((j) => (j.id === id ? { ...j, status: "removed", rejectReason: reason } : j)),
          notes: [note(job.employerId, `Your job "${job.title}" was removed by Lekwa WorkLink: ${reason}`), ...s.notes],
        });
      },
      applyCourse: (courseId, motivation) => {
        const s = get();
        const course = s.courses.find((c) => c.id === courseId);
        if (!course || s.courseApps.some((a) => a.courseId === courseId && a.status !== "withdrawn")) return;
        set({
          courseApps: [{ id: uid("ca"), courseId, motivation: motivation.trim(), at: new Date().toISOString(), status: "submitted" }, ...s.courseApps],
          interested: s.interested.includes(courseId) ? s.interested : [...s.interested, courseId],
          me: { ...s.me, consents: { ...s.me.consents, share: true } },
          notes: [note("me", `Application sent: ${course.title} at ${course.provider}. Free, always.`), ...s.notes],
        });
      },
      openExternal: (jobId) => {
        const s = get();
        const job = s.jobs.find((j) => j.id === jobId);
        if (!job?.applyUrl) return;
        const had = s.apps.some((a) => a.jobId === jobId && a.applicantId === "me" && a.via === "website");
        const now = new Date().toISOString();
        const followBy = day(3);
        set({
          jobs: s.jobs.map((j) => (j.id === jobId ? { ...j, extClicks: (j.extClicks ?? 0) + 1 } : j)),
          apps: had ? s.apps : [{
            id: uid("a"), jobId, applicantId: "me", status: "submitted", cover: "", notes: "",
            history: [{ s: "submitted", at: now }], via: "website",
          }, ...s.apps],
          notes: had ? s.notes : [note("me", `${job.title}: did you finish your application on the company website? Follow up by ${followBy} if you hear nothing.`), ...s.notes],
        });
      },
      markExtDone: (appId) =>
        set((s) => ({ apps: s.apps.map((a) => (a.id === appId ? { ...a, finishedAt: new Date().toISOString() } : a)) })),
      withdrawCourse: (id) =>
        set((s) => ({ courseApps: s.courseApps.map((a) => (a.id === id ? { ...a, status: "withdrawn" } : a)) })),
    }),
    {
      name: "worklink-demo-v2",
      skipHydration: true,
      version: 2,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        role: s.role,
        me: s.me,
        cv: s.cv,
        employers: s.employers,
        jobs: s.jobs,
        others: s.others,
        myEmployer: s.myEmployer,
        prefs: s.prefs,
        reports: s.reports,
        apps: s.apps,
        saved: s.saved,
        notes: s.notes,
        alerts: s.alerts,
        trades: s.trades,
        myTrade: s.myTrade,
        needs: s.needs,
        interested: s.interested,
        courseApps: s.courseApps,
        adminName: s.adminName,
        flags: s.flags,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<Data> | undefined;
        if (!p?.jobs || !p.me || !p.cv || !p.employers) return current;
        return {
          ...current,
          ...p,
          prefs: { ...current.prefs, ...p.prefs },
          alerts: p.alerts?.towns && p.alerts.cats ? p.alerts : current.alerts,
          reports: p.reports ?? [],
          saved: p.saved ?? [],
          notes: p.notes ?? [],
          apps: p.apps ?? [],
          // Saves from before photos and reviews existed get the new demo tradespeople.
          trades: p.trades?.length && p.trades.every((tr) => Array.isArray(tr.reviews) && tr.badges)
            ? p.trades.map((tr) => ({ ...tr, plan: "listed" as const }))
            : current.trades,
          myTrade: p.myTrade?.name
            ? { ...current.myTrade, ...p.myTrade, plan: p.myTrade.plan === "none" ? "none" : "listed" }
            : current.myTrade,
          needs: p.needs ?? current.needs,
          courses: current.courses,
          interested: p.interested ?? [],
          courseApps: p.courseApps ?? [],
          adminName: p.adminName ?? "",
          flags: p.flags ?? current.flags,
          docs: current.docs,
          filters: current.filters,
          tab: { ...current.tab, ...p.tab },
        };
      },
    },
  ),
);
