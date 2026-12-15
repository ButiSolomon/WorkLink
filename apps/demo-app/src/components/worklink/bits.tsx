import { MapPin, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TOWNS } from "@/lib/worklink/constants";
import { employerBy, isGoodMatch, isOpen, matchReasonKeys, qualifies, salaryText, closesText, daysLeft } from "@/lib/worklink/format";
import { statusLabel, t, typeLabel } from "@/lib/worklink/i18n";
import { useWorklink } from "@/lib/worklink/store";
import type { CV, Job, Me } from "@/lib/worklink/types";
import { useSheet } from "./sheet-context";

export const fieldClass =
  "min-h-11 w-full rounded-xl border border-line bg-field px-3 py-2 text-base font-normal text-fg";

export function Logo({ className }: { className?: string }) {
  return (
    // Lekwa WorkLink mark: a "W" whose outer strokes rise like raised arms, with a dot
    // above the centre peak (a person who just found work). Master files: brand/logo/.
    <svg viewBox="0 0 64 64" className={cn("size-9 shrink-0", className)} aria-hidden="true">
      <rect width="64" height="64" rx="15" className="fill-navy-2" />
      <polyline
        points="14,21 23,46 32,30 41,46 50,21"
        fill="none"
        stroke="var(--c-teal-hi)"
        strokeWidth="7.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="15.5" r="5.2" fill="var(--c-amber-hi)" />
    </svg>
  );
}

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5", className)} aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z" />
    </svg>
  );
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto grid w-full max-w-3xl gap-4 px-4 py-5", className)}>{children}</div>;
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-3 rounded-2xl bg-card p-4 shadow-card", className)}>{children}</div>;
}

const chipTones = {
  neutral: "border-line bg-bg text-fg",
  teal: "border-transparent bg-teal-soft text-teal",
  amber: "border-transparent bg-amber-soft text-amber",
  danger: "border-transparent bg-danger-soft text-danger",
  navy: "border-transparent bg-fg text-bg",
};

export function Chip({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof chipTones;
  children: ReactNode;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap", chipTones[tone])}>
      {children}
    </span>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1 text-sm font-semibold">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function ShieldNote() {
  const lang = useWorklink((s) => s.prefs.lang);
  return (
    <div className="flex gap-3 rounded-2xl bg-teal-soft p-3 text-sm text-fg" role="note">
      <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal" aria-hidden="true" />
      <p>
        <strong className="text-teal">{t(lang, "neverTitle")}</strong> {t(lang, "never")}{" "}
        <ReportScamLink />
      </p>
    </div>
  );
}

export function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-2xl bg-card p-3 shadow-card">
      <b className="block font-display text-2xl font-extrabold tabular-nums">{n}</b>
      <span className="text-xs text-muted">{label}</span>
    </div>
  );
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function openWhatsApp(text: string) {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  if (url.length > 1800) return "long" as const;
  window.open(url, "_blank", "noopener,noreferrer");
  return "ok" as const;
}

export function CvPaper({ cv, me }: { cv: CV; me: Me }) {
  return (
    <article className={cn("cv-paper", cv.template === "modern" && "cv-modern", cv.template === "simple" && "cv-simple")}>
      <div>
        <h2>{me.name}</h2>
        <p className="cv-meta">
          {me.town}, Mpumalanga · {me.phone} · {me.email}
        </p>
      </div>
      {cv.objective ? (
        <div>
          <h4>Career objective</h4>
          <p>{cv.objective}</p>
        </div>
      ) : null}
      {cv.education.length ? (
        <div>
          <h4>Education</h4>
          {cv.education.map((e) => (
            <p key={e.id}>
              <strong>{e.what}</strong>
              <span className="cv-meta block">{[e.where, e.year].filter(Boolean).join(" · ")}</span>
            </p>
          ))}
        </div>
      ) : null}
      {cv.experience.length ? (
        <div>
          <h4>Experience</h4>
          {cv.experience.map((e) => (
            <p key={e.id} className="mb-2">
              <strong>{e.role}</strong>
              <span className="cv-meta block">{[e.org, e.years].filter(Boolean).join(" · ")}</span>
              {e.did ? <span className="block">{e.did}</span> : null}
            </p>
          ))}
        </div>
      ) : null}
      {cv.skills ? (
        <div>
          <h4>Skills and languages</h4>
          <p>{cv.skills}</p>
        </div>
      ) : null}
      {cv.references.length ? (
        <div>
          <h4>References</h4>
          {cv.references.map((r) => (
            <p key={r.id}>
              <strong>{r.name || "—"}</strong>
              <span className="cv-meta block">{[r.rel, r.phone].filter(Boolean).join(" · ")}</span>
            </p>
          ))}
        </div>
      ) : null}
    </article>
  );
}

export function JobCard({ job, extra }: { job: Job; extra?: ReactNode }) {
  const data = useWorklink();
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const employer = employerBy(data.employers, job.employerId);
  const applied = data.apps.some((a) => a.jobId === job.id && a.applicantId === "me" && a.status !== "withdrawn");
  const external = Boolean(job.applyUrl);
  const left = closesText(lang, job.closing);
  const closingSoon = isOpen(job) && daysLeft(job.closing) <= 5;
  const good = isGoodMatch(job, data.me, data.alerts);
  const low = !qualifies(data.me.qual, job.qual);
  const reasons = matchReasonKeys(job, data.me, data.alerts);

  return (
    <button
      type="button"
      onClick={() => sheet.openJob(job.id)}
      className={cn(
        "grid w-full gap-2 rounded-2xl bg-card p-4 text-left shadow-card transition-shadow",
        job.featured && "border-l-4 border-l-teal",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{job.title}</h3>
          <p className="text-sm text-muted">
            {employer.name} · {job.town}
          </p>
        </div>
        {job.featured ? <Chip tone="teal">{t(lang, "featured")}</Chip> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {employer.verified ? <Chip tone="teal">✓ {t(lang, "verified")}</Chip> : <Chip tone="amber">{t(lang, "notVerifiedShort")}</Chip>}
        {!data.prefs.dataSaver ? <Chip>{typeLabel(lang, job.type)}</Chip> : null}
        <Chip>{salaryText(lang, job)}</Chip>
        <Chip tone={closingSoon ? "amber" : "neutral"}>{isOpen(job) ? left : job.status === "removed" ? t(lang, "removed") : t(lang, "closed")}</Chip>
        {applied ? <Chip tone="navy">{t(lang, "applied")}</Chip> : null}
        {external && !data.prefs.dataSaver ? <Chip>{t(lang, "viaSite")}</Chip> : null}
        {low ? <Chip tone="amber">{t(lang, "aboveQual")}</Chip> : good ? <Chip tone="teal">{t(lang, "goodMatch")}</Chip> : null}
        {extra}
      </div>
      {!data.prefs.dataSaver && reasons.length ? (
        <p className="text-xs text-muted">{reasons.map((k) => t(lang, k)).join(" · ")}</p>
      ) : null}
    </button>
  );
}

export function DocGrid({ docs, onRemove, lockId }: { docs: { id: string; type: "pdf" | "img"; data: string; kind: string; size: number }[]; onRemove?: (id: string) => void; lockId?: boolean }) {
  if (!docs.length) return null;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {docs.map((d) => (
        <div key={d.id} className="grid overflow-hidden rounded-xl border border-line bg-bg">
          {d.type === "pdf" ? (
            <span className="aspect-doc grid place-items-center text-sm font-extrabold text-muted">PDF</span>
          ) : (
            <img src={d.data} alt={d.kind} className="aspect-doc w-full object-cover outline outline-1 -outline-offset-1 outline-black/10" />
          )}
          <div className="grid gap-1 p-2 text-xs">
            <strong>{d.kind}{lockId && d.kind === "ID" ? " · private" : ""}</strong>
            <span className="text-muted">{Math.round(d.size / 1024)} KB</span>
            {onRemove ? (
              <Button variant="link" className="justify-start text-xs" onClick={() => onRemove(d.id)}>
                Remove
              </Button>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

export function statusTone(status: string): "teal" | "danger" | "neutral" {
  if (status === "hired" || status === "shortlisted" || status === "interview") return "teal";
  if (status === "unsuccessful" || status === "withdrawn" || status === "rejected" || status === "removed") return "danger";
  return "neutral";
}

export function StatusChip({ status }: { status: string }) {
  const lang = useWorklink((s) => s.prefs.lang);
  return <Chip tone={statusTone(status)}>{statusLabel(lang, status)}</Chip>;
}

// One-tap area filter. Easier than a dropdown on a small phone.
export function AreaChips({ value, onChange }: { value: string; onChange: (town: string) => void }) {
  const lang = useWorklink((s) => s.prefs.lang);
  return (
    <div className="scroll-x" role="group" aria-label={t(lang, "areas")}>
      {["", ...TOWNS].map((town) => (
        <button
          key={town || "all"}
          type="button"
          aria-pressed={value === town}
          onClick={() => onChange(town)}
          className={value === town
            ? "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-teal bg-teal-soft px-3 text-sm font-semibold text-teal"
            : "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-line bg-card px-3 text-sm font-semibold text-fg"}
        >
          {town ? <MapPin className="size-3.5" aria-hidden="true" /> : null}
          {town || t(lang, "allAreas")}
        </button>
      ))}
    </div>
  );
}

export function ReportScamLink() {
  const lang = useWorklink((s) => s.prefs.lang);
  const sheet = useSheet();
  return (
    <Button variant="link" className="text-danger" onClick={() => sheet.openFlag("general", "", "")}>
      {t(lang, "reportScam")}
    </Button>
  );
}
