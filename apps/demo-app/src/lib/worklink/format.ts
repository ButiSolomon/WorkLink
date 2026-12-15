import { CATS, FLOW, QUALS } from "./constants";
import type { Alerts, AppStatus, Application, CV, Data, Employer, Job, Me, Note } from "./types";
import { t, type Key } from "./i18n";
import type { Lang } from "./types";

export const uid = (p: string) => `${p}${Math.random().toString(36).slice(2, 9)}`;

export function day(offset: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function daysLeft(date: string) {
  const end = new Date(`${date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((end.getTime() - today.getTime()) / 86_400_000);
}

export function isOpen(job: Job) {
  return job.status === "published" && daysLeft(job.closing) >= 0;
}

export function rand(n: number) {
  const formatted = Math.round(n)
    .toLocaleString("en-ZA")
    .replace(/,/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/\u202f/g, " ");
  return `R${formatted}`;
}

export function salaryText(lang: Lang, job: Pick<Job, "salaryMin" | "salaryMax">) {
  const a = job.salaryMin;
  const b = job.salaryMax;
  if (a && b && a !== b) return `${rand(a)} – ${rand(b)} ${t(lang, "perMonth")}`;
  if (a || b) return `${rand(a || b)} ${t(lang, "perMonth")}`;
  return t(lang, "salaryNa");
}

export function closesText(lang: Lang, date: string) {
  const n = daysLeft(date);
  if (n < 0) return t(lang, "closed");
  if (n === 0) return t(lang, "closesToday");
  if (n === 1) return t(lang, "closesIn1");
  return t(lang, "closesIn", { n });
}

export function when(iso: string) {
  const d = iso.length <= 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return d.toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
}

export function whenInterview(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-ZA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function qualRank(q: string) {
  const i = QUALS.indexOf(q as (typeof QUALS)[number]);
  return i < 0 ? 0 : i;
}

export function qualifies(meQual: string, jobQual: string) {
  return qualRank(meQual) >= qualRank(jobQual);
}

export function alertsActive(alerts: Alerts) {
  return alerts.towns.length > 0 || alerts.cats.length > 0;
}

export function matchesAlerts(job: Job, alerts: Alerts) {
  if (!alertsActive(alerts)) return false;
  const townOk = alerts.towns.length === 0 || alerts.towns.includes(job.town);
  const catOk = alerts.cats.length === 0 || alerts.cats.includes(job.category);
  return townOk && catOk;
}

export function matchScore(job: Job, me: Me, alerts: Alerts) {
  let score = 0;
  if (job.town === me.town) score += 40;
  if (alerts.towns.includes(job.town)) score += 10;
  if (alerts.cats.includes(job.category)) score += 30;
  if (qualifies(me.qual, job.qual)) score += 20;
  if (job.featured) score += 5;
  const left = daysLeft(job.closing);
  if (left >= 0 && left <= 5) score += 5;
  return score;
}

export function isGoodMatch(job: Job, me: Me, alerts: Alerts) {
  if (!qualifies(me.qual, job.qual)) return false;
  return job.town === me.town || alerts.cats.includes(job.category);
}

export function matchReasonKeys(job: Job, me: Me, alerts: Alerts): Key[] {
  const keys: Key[] = [];
  if (job.town === me.town) keys.push("reasonTown");
  if (qualifies(me.qual, job.qual)) keys.push("reasonQual");
  if (alerts.cats.includes(job.category)) keys.push("reasonAlert");
  return keys;
}

export function employerBy(list: Employer[], id: string): Employer {
  return (
    list.find((e) => e.id === id) ?? {
      id,
      name: "Unknown",
      town: "",
      industry: "",
      verified: false,
      plan: "starter",
    }
  );
}

export function inboxOf(data: Pick<Data, "role" | "notes" | "myEmployer">): Note[] {
  const to = data.role === "employer" ? data.myEmployer : data.role === "admin" ? "admin" : "me";
  return data.notes.filter((n) => n.to === to);
}

export function reachedStep(app: Application) {
  let max = 0;
  for (const h of app.history) {
    const i = FLOW.indexOf(h.s);
    if (i + 1 > max) max = i + 1;
  }
  return max || 1;
}

export function payValue(job: Job) {
  return job.salaryMax || job.salaryMin || 0;
}

export function jobPlain(job: Job, employer: Employer, lang: Lang) {
  return [
    `Job: ${job.title}`,
    `${employer.name}${employer.verified ? " (verified employer)" : ""}, ${job.town}`,
    `${salaryText(lang, job)} · ${closesText(lang, job.closing)}`,
    "Apply free on Lekwa WorkLink. Never pay anyone for a job.",
  ].join("\n");
}

export function cvPlain(me: Me, cv: CV) {
  const lines = [
    me.name,
    `${me.town}, Mpumalanga`,
    [me.phone, me.email].filter(Boolean).join(" · "),
    "",
  ];
  if (cv.objective) lines.push("CAREER OBJECTIVE", cv.objective, "");
  if (cv.education.length) {
    lines.push("EDUCATION");
    for (const e of cv.education) lines.push(`${e.what} — ${[e.where, e.year].filter(Boolean).join(" · ")}`);
    lines.push("");
  }
  if (cv.experience.length) {
    lines.push("EXPERIENCE");
    for (const e of cv.experience) {
      lines.push(`${e.role} — ${[e.org, e.years].filter(Boolean).join(" · ")}`);
      if (e.did) lines.push(e.did);
    }
    lines.push("");
  }
  if (cv.skills) lines.push("SKILLS AND LANGUAGES", cv.skills, "");
  const refs = cv.references.filter((r) => r.name);
  lines.push("REFERENCES");
  if (refs.length) {
    for (const r of refs) lines.push(`${r.name} — ${[r.rel, r.phone].filter(Boolean).join(" · ")}`);
  } else lines.push("Available on request.");
  lines.push("", "CV made free on Lekwa WorkLink. Never pay anyone for a job.");
  return lines.join("\n");
}

export function categories() {
  return CATS;
}

export function badStatus(status: AppStatus) {
  return status === "unsuccessful" || status === "withdrawn";
}
