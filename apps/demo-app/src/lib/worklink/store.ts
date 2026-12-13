import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { clearDocs, writeDocs } from "./docs";
import { day, employerBy, uid } from "./format";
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
};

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
};

export type Store = Data & Actions;

const memory = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (name) => (typeof window === "undefined" ? (memory.get(name) ?? null) : localStorage.getItem(name)),
  setItem: (name, value) => {
    if (typeof window === "undefined") memory.set(name, value);
    else localStorage.setItem(name, value);
  },
  removeItem: (name) => {
    if (typeof window === "undefined") memory.delete(name);
    else localStorage.removeItem(name);
  },
};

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
        if (s.apps.some((a) => a.jobId === jobId && a.applicantId === "me" && a.status !== "withdrawn")) return;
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
          trades: p.trades?.length ? p.trades.map((tr) => ({ ...tr, plan: "listed" as const })) : current.trades,
          myTrade: p.myTrade?.name
            ? { ...p.myTrade, plan: p.myTrade.plan === "none" ? "none" : "listed" }
            : current.myTrade,
          docs: current.docs,
          filters: current.filters,
          tab: { ...current.tab, ...p.tab, worker: "listing" },
        };
      },
    },
  ),
);
