import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LANGS, PIECE, REPORT_KEYS, SOFT, VOLUNTEER, QUALS } from "@/lib/worklink/constants";
import {
  closesText,
  cvPlain,
  employerBy,
  inboxOf,
  isOpen,
  jobPlain,
  qualifies,
  salaryText,
  when,
} from "@/lib/worklink/format";
import { reasonLabel, statusLabel, t, typeLabel } from "@/lib/worklink/i18n";
import { useWorklink, type QuickInput } from "@/lib/worklink/store";
import type { AppStatus, ReportReason } from "@/lib/worklink/types";
import { Chip, copyText, CvPaper, DocGrid, fieldClass, Field, openWhatsApp, ShieldNote, WhatsAppIcon } from "./bits";
import { useSheet, type SheetState } from "./sheet-context";
import { CourseSheet, FlagSheet, NeedSheet, TradeSheet, WaSheet } from "./sheets-more";

export function SheetHost({ sheet }: { sheet: SheetState }) {
  const close = useSheet().close;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const node = ref.current?.querySelector<HTMLElement>("input, select, textarea, button");
    node?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [close, sheet]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-navy/70 md:items-center md:p-6" onClick={close}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        className="sheet-in sheet-pad max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-card p-5 text-fg shadow-card md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <SheetBody sheet={sheet} />
      </div>
    </div>
  );
}

function SheetBody({ sheet }: { sheet: SheetState }) {
  if (sheet.kind === "job") return <JobSheet id={sheet.id} />;
  if (sheet.kind === "apply") return <ApplySheet id={sheet.id} />;
  if (sheet.kind === "report") return <ReportSheet id={sheet.id} />;
  if (sheet.kind === "quick") return <QuickSheet />;
  if (sheet.kind === "notes") return <NotesSheet />;
  if (sheet.kind === "applicants") return <ApplicantsSheet id={sheet.id} />;
  if (sheet.kind === "cv") return <CvSheet appId={sheet.appId} />;
  if (sheet.kind === "trade") return <TradeSheet id={sheet.id} />;
  if (sheet.kind === "need") return <NeedSheet trade={sheet.trade} />;
  if (sheet.kind === "flag") return <FlagSheet target={sheet.target} refId={sheet.refId} label={sheet.label} />;
  if (sheet.kind === "wa") return <WaSheet jobId={sheet.jobId} />;
  if (sheet.kind === "course") return <CourseSheet id={sheet.id} />;
  return <RejectSheet id={sheet.id} />;
}

function CloseRow({ title, subtitle }: { title: string; subtitle?: string }) {
  const close = useSheet().close;
  const lang = useWorklink((s) => s.prefs.lang);
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-display text-2xl font-extrabold">{title}</h2>
        {subtitle ? <p className="text-sm text-muted">{subtitle}</p> : null}
      </div>
      <Button variant="plain" size="sm" onClick={close}>{t(lang, "close")}</Button>
    </div>
  );
}

function JobSheet({ id }: { id: string }) {
  const data = useWorklink();
  const toggleSave = useWorklink((s) => s.toggleSave);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const job = data.jobs.find((j) => j.id === id);
  if (!job) return null;
  const employer = employerBy(data.employers, job.employerId);
  const mine = data.apps.find((a) => a.jobId === id && a.applicantId === "me" && a.status !== "withdrawn" && a.via !== "website");
  const ext = data.apps.find((a) => a.jobId === id && a.applicantId === "me" && a.via === "website");
  const openExternal = useWorklink((s) => s.openExternal);
  const saved = data.saved.includes(id);
  const seeker = data.role === "seeker";
  const text = jobPlain(job, employer, lang);

  return (
    <div className="grid gap-4">
      <CloseRow title={job.title} subtitle={employer.name} />
      <div className="flex flex-wrap gap-2">
        <Chip>{typeLabel(lang, job.type)}</Chip>
        <Chip>{job.town}</Chip>
        <Chip>{salaryText(lang, job)}</Chip>
        <Chip tone={!isOpen(job) ? "danger" : "neutral"}>{isOpen(job) ? closesText(lang, job.closing) : t(lang, job.status === "removed" ? "removed" : "closed")}</Chip>
      </div>
      <p className="text-xs text-muted">{t(lang, "postedOn", { d: job.posted })}</p>
      {employer.verified ? (
        <p className="rounded-xl bg-teal-soft px-3 py-2 text-sm font-semibold text-teal">✓ {t(lang, "verified")}. {t(lang, "verifiedLong")}</p>
      ) : (
        <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber">{t(lang, "notVerified")}</p>
      )}
      <div>
        <h3 className="font-display text-lg font-semibold">{t(lang, "aboutJob")}</h3>
        <p>{job.desc}</p>
      </div>
      <div>
        <h3 className="font-display text-lg font-semibold">{t(lang, "whatYouNeed")}</h3>
        <p>{job.reqs}</p>
        <p className="text-sm text-muted">{t(lang, "minimum")}: {job.qual} · {t(lang, "category")}: {job.category}</p>
      </div>
      {seeker && !qualifies(data.me.qual, job.qual) ? (
        <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber">{t(lang, "qualGap", { q: job.qual, mine: data.me.qual })}</p>
      ) : null}
      {seeker ? (
        mine ? <p className="rounded-xl bg-teal-soft px-3 py-2 font-semibold text-teal">{t(lang, "appliedStatus", { s: statusLabel(lang, mine.status) })}</p>
        : isOpen(job) && job.applyUrl ? (
          <div className="grid gap-2">
            <div className="grid gap-1 rounded-2xl border-2 border-teal p-3">
              <Button onClick={() => sheet.openApply(id)}>{t(lang, "applyCv")}</Button>
              <p className="text-xs text-muted">{t(lang, "applyCvHelp")}</p>
            </div>
            <div className="grid gap-1 rounded-2xl border border-line p-3">
              <a
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-teal px-4 font-semibold text-teal"
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                onClick={() => { openExternal(id); toast(t(lang, "extOpened")); }}
              >
                <ExternalLink className="size-4" aria-hidden="true" /> {t(lang, "applySite")}
              </a>
              <p className="text-xs text-muted">{t(lang, "applySiteHelp")}</p>
              {ext ? <p className="text-xs font-semibold text-teal">✓ {t(lang, "extOpened")}</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="wa" onClick={() => sheet.openWa(id)}><WhatsAppIcon /> {t(lang, "waApply")}</Button>
              <Button variant="ghost" onClick={() => {
                const result = toggleSave(id);
                toast(t(lang, result === "saved" ? "savedToast" : "unsavedToast"));
              }}>{saved ? t(lang, "savedJob") : t(lang, "saveJob")}</Button>
            </div>
          </div>
        ) : isOpen(job) ? (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => sheet.openApply(id)}>{t(lang, "apply")}</Button>
            <Button variant="wa" onClick={() => sheet.openWa(id)}><WhatsAppIcon /> {t(lang, "waApply")}</Button>
            <Button variant="ghost" onClick={() => {
              const result = toggleSave(id);
              toast(t(lang, result === "saved" ? "savedToast" : "unsavedToast"));
            }}>{saved ? t(lang, "savedJob") : t(lang, "saveJob")}</Button>
          </div>
        ) : null
      ) : null}
      <div className="flex flex-wrap gap-2">
        <a className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wa px-4 font-semibold text-on-wa" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon /> {t(lang, "share")}
        </a>
        <Button variant="plain" onClick={() => { void copyText(text).then((ok) => toast(t(lang, ok ? "copied" : "copyFail"))); }}>{t(lang, "copyDetails")}</Button>
        {seeker ? <Button variant="danger" onClick={() => sheet.openReport(id)}>{t(lang, "report")}</Button> : null}
      </div>
      <ShieldNote />
    </div>
  );
}

function ApplySheet({ id }: { id: string }) {
  const data = useWorklink();
  const apply = useWorklink((s) => s.apply);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const job = data.jobs.find((j) => j.id === id);
  const [cover, setCover] = useState("");
  const [share, setShare] = useState(data.me.consents.share);
  if (!job) return null;
  const employer = employerBy(data.employers, job.employerId);
  const certs = data.docs.filter((d) => d.kind !== "ID").length;
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!share) return;
        apply(id, cover.trim());
        sheet.close();
        toast(t(lang, "appliedToast"));
      }}
    >
      <CloseRow title={t(lang, "applyTitle", { title: job.title })} subtitle={employer.name} />
      <p className="text-sm text-muted">{t(lang, "employerSees")}</p>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-bg p-3">
        <div>
          <h3 className="font-display text-lg font-semibold">{t(lang, "yourCv")}</h3>
          <p className="text-sm text-muted">{data.me.name}</p>
        </div>
        <Button variant="link" onClick={() => sheet.go("cv")}>{t(lang, "editCv")}</Button>
      </div>
      <Field label={t(lang, "coverLabel")}>
        <textarea className={`${fieldClass} min-h-24`} maxLength={600} placeholder={t(lang, "coverPh")} value={cover} onChange={(e) => setCover(e.target.value)} />
      </Field>
      {certs ? <p className="text-sm">{t(lang, "certsSent", { n: certs })}</p> : <p className="text-sm text-muted">{t(lang, "idNotSent")}</p>}
      <label className="flex min-h-11 items-start gap-3 text-sm font-normal">
        <input type="checkbox" className="mt-0.5 size-5 accent-teal" checked={share} onChange={(e) => setShare(e.target.checked)} required />
        <span>{t(lang, "shareOk")}</span>
      </label>
      <p className="text-sm text-muted">{t(lang, "neverTitle")}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{t(lang, "send")}</Button>
        <Button variant="plain" onClick={sheet.close}>{t(lang, "cancel")}</Button>
      </div>
    </form>
  );
}

function ReportSheet({ id }: { id: string }) {
  const job = useWorklink((s) => s.jobs.find((j) => j.id === id));
  const reportJob = useWorklink((s) => s.reportJob);
  const lang = useWorklink((s) => s.prefs.lang);
  const sheet = useSheet();
  const [details, setDetails] = useState("");
  if (!job) return null;
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        reportJob(id, String(fd.get("reason") ?? "other") as ReportReason, details.trim());
        sheet.close();
        toast(t(lang, "reportThanks"));
      }}
    >
      <CloseRow title={t(lang, "reportTitle")} subtitle={job.title} />
      <p className="text-sm text-muted">{t(lang, "reportIntro")}</p>
      <fieldset className="grid gap-2">
        <legend className="mb-1 font-semibold">{t(lang, "reportWhat")}</legend>
        {REPORT_KEYS.map((key, i) => (
          <label key={key} className="flex min-h-11 items-start gap-3 text-sm font-normal">
            <input type="radio" name="reason" value={key} defaultChecked={i === 0} className="mt-0.5 size-5 accent-teal" />
            <span>{reasonLabel(lang, key)}</span>
          </label>
        ))}
      </fieldset>
      <Field label={t(lang, "reportMore")}>
        <textarea className={`${fieldClass} min-h-24`} placeholder={t(lang, "reportPh")} value={details} onChange={(e) => setDetails(e.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="danger">{t(lang, "reportSend")}</Button>
        <Button variant="plain" onClick={sheet.close}>{t(lang, "cancel")}</Button>
      </div>
    </form>
  );
}

function Picks({ name, items }: { name: string; items: readonly string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <label key={item} className="pick inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-3 text-sm">
          <input type="checkbox" name={name} value={item} className="size-4 accent-teal" />
          {item}
        </label>
      ))}
    </div>
  );
}

function QuickSheet() {
  const me = useWorklink((s) => s.me);
  const applyQuickCv = useWorklink((s) => s.applyQuickCv);
  const lang = useWorklink((s) => s.prefs.lang);
  const sheet = useSheet();
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const vals = (name: string) => fd.getAll(name).map(String);
        const input: QuickInput = {
          qual: String(fd.get("qual") ?? me.qual),
          year: String(fd.get("year") ?? ""),
          school: String(fd.get("school") ?? ""),
          piece: vals("piece"),
          other: String(fd.get("other") ?? ""),
          vol: vals("vol"),
          soft: vals("soft"),
          licence: String(fd.get("licence") ?? ""),
          langs: vals("langs"),
          want: String(fd.get("want") ?? ""),
        };
        applyQuickCv(input);
        sheet.close();
        toast(t(lang, "cvReady"));
      }}
    >
      <CloseRow title={t(lang, "quick")} />
      <p className="text-sm text-muted">{t(lang, "quickIntro")}</p>
      <fieldset className="grid gap-3">
        <legend className="font-semibold">{t(lang, "qSchool")}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t(lang, "qualLabel")}>
            <select className={fieldClass} name="qual" defaultValue={me.qual}>{QUALS.map((q) => <option key={q}>{q}</option>)}</select>
          </Field>
          <Field label={t(lang, "qYear")}><input className={fieldClass} name="year" inputMode="numeric" maxLength={4} placeholder="2024" /></Field>
        </div>
        <Field label={t(lang, "qSchoolName")}><input className={fieldClass} name="school" placeholder={t(lang, "qSchoolPh")} /></Field>
      </fieldset>
      <fieldset className="grid gap-3">
        <legend className="font-semibold">{t(lang, "qWork")}</legend>
        <Picks name="piece" items={PIECE} />
        <Field label={t(lang, "qOther")}><input className={fieldClass} name="other" placeholder={t(lang, "qOtherPh")} /></Field>
      </fieldset>
      <fieldset className="grid gap-3">
        <legend className="font-semibold">{t(lang, "qCommunity")}</legend>
        <Picks name="vol" items={VOLUNTEER} />
      </fieldset>
      <fieldset className="grid gap-3">
        <legend className="font-semibold">{t(lang, "qGood")}</legend>
        <Picks name="soft" items={SOFT} />
        <Field label={t(lang, "qLicence")}><input className={fieldClass} name="licence" placeholder={t(lang, "qLicencePh")} /></Field>
      </fieldset>
      <fieldset className="grid gap-3">
        <legend className="font-semibold">{t(lang, "qLangs")}</legend>
        <Picks name="langs" items={LANGS} />
      </fieldset>
      <Field label={t(lang, "qWant")}><input className={fieldClass} name="want" placeholder={t(lang, "qWantPh")} /></Field>
      <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber">{t(lang, "replaces")}</p>
      <Button type="submit">{t(lang, "makeCv")}</Button>
    </form>
  );
}

function NotesSheet() {
  const data = useWorklink();
  const markInboxRead = useWorklink((s) => s.markInboxRead);
  const lang = data.prefs.lang;
  const list = inboxOf(data);
  useEffect(() => { markInboxRead(); }, [markInboxRead]);
  return (
    <div className="grid gap-4">
      <CloseRow title={t(lang, "notifications")} />
      <div className="grid gap-3">
        {list.length ? list.map((n) => (
          <div key={n.id} className="rounded-2xl bg-bg p-3">
            <p>{n.text}</p>
            <p className="text-xs text-muted">{when(n.at)}{data.role === "seeker" ? ` · ${t(lang, "alsoEmail")}` : ""}</p>
          </div>
        )) : <p className="py-6 text-center text-muted">{t(lang, "nothingYet")}</p>}
      </div>
    </div>
  );
}

const APP_OPTIONS: AppStatus[] = ["submitted", "viewed", "shortlisted", "interview", "unsuccessful", "hired"];

function ApplicantsSheet({ id }: { id: string }) {
  const data = useWorklink();
  const setAppStatus = useWorklink((s) => s.setAppStatus);
  const setAppNotes = useWorklink((s) => s.setAppNotes);
  const setInterview = useWorklink((s) => s.setInterview);
  const sheet = useSheet();
  const job = data.jobs.find((j) => j.id === id);
  const list = data.apps.filter((a) => a.jobId === id && a.status !== "withdrawn" && a.via !== "website");
  if (!job) return null;
  return (
    <div className="grid gap-4">
      <CloseRow title="Applicants" subtitle={job.title} />
      <p className="text-sm text-muted">You only see people who applied. Opening a CV is treated as viewed.</p>
      <div className="grid gap-3">
        {list.length ? list.map((app) => {
          const person = app.applicantId === "me"
            ? { name: data.me.name, town: data.me.town, qual: data.me.qual }
            : data.others.find((o) => o.id === app.applicantId);
          if (!person) return null;
          return (
            <div key={app.id} className="grid gap-2 rounded-2xl bg-bg p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold">{person.name}</h3>
                  <p className="text-sm text-muted">{person.town} · {person.qual}</p>
                </div>
                <Chip>{statusLabel("en", app.status)}</Chip>
              </div>
              {app.cover ? <p className="text-sm">"{app.cover}"</p> : null}
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="plain" size="sm" onClick={() => sheet.openCv(app.id)}>Open CV</Button>
                <select
                  className={`${fieldClass} w-auto`}
                  aria-label="Status"
                  value={app.status}
                  onChange={(e) => {
                    setAppStatus(app.id, e.target.value as AppStatus);
                    toast("Status updated. The candidate gets an email.");
                  }}
                >
                  {APP_OPTIONS.map((status) => (
                    <option key={status} value={status}>{status === "submitted" ? "New" : statusLabel("en", status)}</option>
                  ))}
                </select>
              </div>
              <Field label="Interview date (the candidate is told)">
                <input
                  className={fieldClass}
                  type="datetime-local"
                  defaultValue={app.interviewAt ?? ""}
                  onBlur={(e) => {
                    const value = e.target.value;
                    if (value === (app.interviewAt ?? "")) return;
                    setInterview(app.id, value);
                    if (value && app.status !== "interview" && app.status !== "hired" && app.status !== "unsuccessful") {
                      setAppStatus(app.id, "interview");
                    }
                    if (value) toast("Interview time saved.");
                  }}
                />
              </Field>
              <Field label="Private note (the candidate does not see this)">
                <textarea className={`${fieldClass} min-h-20`} defaultValue={app.notes} onBlur={(e) => setAppNotes(app.id, e.target.value)} />
              </Field>
            </div>
          );
        }) : <p className="py-6 text-center text-muted">No applicants yet.</p>}
      </div>
    </div>
  );
}

function CvSheet({ appId }: { appId: string }) {
  const data = useWorklink();
  const setAppStatus = useWorklink((s) => s.setAppStatus);
  const sheet = useSheet();
  const app = data.apps.find((a) => a.id === appId);
  useEffect(() => {
    if (app?.status === "submitted") setAppStatus(app.id, "viewed");
  }, [app, setAppStatus]);
  if (!app) return null;
  const certs = app.applicantId === "me" ? data.docs.filter((d) => d.kind !== "ID") : [];
  const other = data.others.find((o) => o.id === app.applicantId);
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-extrabold">CV</h2>
        <Button variant="plain" size="sm" onClick={() => sheet.openApplicants(app.jobId)}>Back</Button>
      </div>
      {app.applicantId === "me" ? (
        <>
          <CvPaper cv={data.cv} me={data.me} />
          {certs.length ? (
            <>
              <h3 className="font-display text-lg font-semibold">Certificates sent</h3>
              <DocGrid docs={certs} />
            </>
          ) : null}
          <Button variant="wa" onClick={() => {
            const result = openWhatsApp(cvPlain(data.me, data.cv));
            if (result === "long") void copyText(cvPlain(data.me, data.cv));
          }}>WhatsApp this CV</Button>
        </>
      ) : other ? (
        <article className="cv-paper">
          <div>
            <h2>{other.name}</h2>
            <p className="cv-meta">{other.town}, Mpumalanga · {other.phone}</p>
          </div>
          <div><h4>Profile</h4><p>{other.headline}</p></div>
          <div><h4>Education</h4><p>{other.qual}</p></div>
          <div><h4>Experience</h4><p>{other.exp}</p></div>
          <div><h4>Skills</h4><p>{other.skills.join(", ")}</p></div>
        </article>
      ) : null}
    </div>
  );
}

function RejectSheet({ id }: { id: string }) {
  const job = useWorklink((s) => s.jobs.find((j) => j.id === id));
  const rejectJob = useWorklink((s) => s.rejectJob);
  const sheet = useSheet();
  const [reason, setReason] = useState("");
  if (!job) return null;
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!reason.trim()) return;
        rejectJob(id, reason.trim());
        sheet.close();
        toast("Job rejected. The employer was told why.");
      }}
    >
      <CloseRow title="Reject job" subtitle={job.title} />
      <Field label="Reason the employer will see">
        <textarea className={`${fieldClass} min-h-24`} required placeholder="e.g. Asks applicants to pay for training" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="danger">Reject job</Button>
        <Button variant="plain" onClick={sheet.close}>Cancel</Button>
      </div>
    </form>
  );
}
