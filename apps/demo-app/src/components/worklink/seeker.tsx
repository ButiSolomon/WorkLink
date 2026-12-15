import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CATS, JOB_TYPES, QUALS, TOWNS, FLOW } from "@/lib/worklink/constants";
import { readDocFile } from "@/lib/worklink/docs";
import {
  alertsActive,
  badStatus,
  cvPlain,
  daysLeft,
  employerBy,
  isOpen,
  matchesAlerts,
  matchScore,
  payValue,
  qualifies,
  reachedStep,
  salaryText,
  when,
  whenInterview,
} from "@/lib/worklink/format";
import { statusLabel, t, typeLabel } from "@/lib/worklink/i18n";
import { downloadCvPdf } from "@/lib/worklink/pdf";
import { useWorklink } from "@/lib/worklink/store";
import type { Application, Job, SortKey } from "@/lib/worklink/types";
import { AreaChips, Card, Chip, CvPaper, DocGrid, fieldClass, Field, JobCard, openWhatsApp, Page, ShieldNote, WhatsAppIcon, copyText } from "./bits";
import { useSheet } from "./sheet-context";
import { HireBoard } from "./trades";

const SORTS: SortKey[] = ["match", "closing", "new", "pay"];
const PAYS = [0, 3000, 5000, 8000] as const;
const payKey = { 0: "payAny", 3000: "pay3", 5000: "pay5", 8000: "pay8" } as const;
const sortKey = {
  match: "sortMatch",
  closing: "sortClosing",
  new: "sortNew",
  pay: "sortPay",
} as const;

export function JobsView() {
  const data = useWorklink();
  const setFilters = useWorklink((s) => s.setFilters);
  const lang = data.prefs.lang;
  const { filters, me, alerts } = data;
  const q = filters.q.trim().toLowerCase();

  let list = data.jobs.filter(isOpen);
  if (q) {
    list = list.filter((j) => {
      const employer = employerBy(data.employers, j.employerId).name;
      return `${j.title} ${j.category} ${employer}`.toLowerCase().includes(q);
    });
  }
  if (filters.town) list = list.filter((j) => j.town === filters.town);
  if (filters.type) list = list.filter((j) => j.type === filters.type);
  if (filters.cat) list = list.filter((j) => j.category === filters.cat);
  if (filters.qualify) list = list.filter((j) => qualifies(me.qual, j.qual));
  if (filters.alertsOnly) list = list.filter((j) => matchesAlerts(j, alerts));
  if (filters.pay) list = list.filter((j) => payValue(j) >= filters.pay);

  const sorters: Record<SortKey, (a: Job, b: Job) => number> = {
    match: (a, b) => matchScore(b, me, alerts) - matchScore(a, me, alerts) || a.closing.localeCompare(b.closing),
    closing: (a, b) => a.closing.localeCompare(b.closing),
    new: (a, b) => b.posted.localeCompare(a.posted),
    pay: (a, b) => payValue(b) - payValue(a),
  };
  list = [...list].sort(sorters[filters.sort]);
  const alertCount = data.jobs.filter((j) => isOpen(j) && matchesAlerts(j, alerts)).length;
  const openAll = data.jobs.filter(isOpen);
  const closingWeek = openAll.filter((j) => daysLeft(j.closing) <= 7).length;
  const mineCount = data.apps.filter((a) => a.applicantId === "me" && a.status !== "withdrawn").length;
  const first = me.name.split(" ")[0] ?? me.name;
  const [board, setBoard] = useState<"jobs" | "hire">("jobs");
  const sheet = useSheet();

  return (
    <>
      <section className="bg-navy text-on-navy">
        <div className="mx-auto grid max-w-3xl gap-2 px-4 pt-4 pb-14">
          <p className="text-xs font-bold tracking-widest text-teal-hi uppercase">Standerton · Lekwa · Mpumalanga</p>
          <h1 className="font-display text-3xl font-extrabold">{board === "hire" ? t(lang, "hireTitle") : t(lang, "hello", { n: first })}</h1>
          <p className="text-on-navy/80">{board === "hire" ? t(lang, "hireSub") : t(lang, "sub")}</p>
          {board === "jobs" ? (
            <div className="mt-2 grid grid-cols-3 gap-2">
              <HeroStat n={openAll.length} label={t(lang, "statOpen")} />
              <HeroStat n={closingWeek} label={t(lang, "statSoon")} />
              <HeroStat n={mineCount} label={t(lang, "statMine")} />
            </div>
          ) : null}
        </div>
      </section>
      <Page className="-mt-10">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-card p-2 shadow-card" role="tablist" aria-label={t(lang, "boardHire")}>
          <button type="button" aria-pressed={board === "jobs"} className={board === "jobs" ? "min-h-11 rounded-xl bg-teal font-semibold text-on-teal" : "min-h-11 rounded-xl font-semibold text-muted"} onClick={() => setBoard("jobs")}>{t(lang, "boardJobs")}</button>
          <button type="button" aria-pressed={board === "hire"} className={board === "hire" ? "min-h-11 rounded-xl bg-teal font-semibold text-on-teal" : "min-h-11 rounded-xl font-semibold text-muted"} onClick={() => setBoard("hire")}>{t(lang, "boardHire")}</button>
        </div>
        {board === "hire" ? <HireBoard /> : (
        <>
        <form
          className="grid gap-2 rounded-2xl bg-card p-2 shadow-card sm:grid-cols-[minmax(0,1fr)_12rem]"
          role="search"
          onSubmit={(e) => e.preventDefault()}
        >
          <input
            className={fieldClass}
            value={filters.q}
            aria-label={t(lang, "searchPh")}
            placeholder={t(lang, "searchPh")}
            onChange={(e) => setFilters({ q: e.target.value })}
          />
          <select className={fieldClass} aria-label={t(lang, "allTypes")} value={filters.type} onChange={(e) => setFilters({ type: e.target.value })}>
            <option value="">{t(lang, "allTypes")}</option>
            {JOB_TYPES.map((type) => (
              <option key={type} value={type}>{typeLabel(lang, type)}</option>
            ))}
          </select>
        </form>
        <AreaChips value={filters.town} onChange={(town) => setFilters({ town })} />
        <div className="scroll-x">
          <FilterChip pressed={!filters.cat} onClick={() => setFilters({ cat: "" })}>{t(lang, "allCats")}</FilterChip>
          {CATS.map((cat) => (
            <FilterChip key={cat} pressed={filters.cat === cat} onClick={() => setFilters({ cat: filters.cat === cat ? "" : cat })}>
              {cat}
            </FilterChip>
          ))}
        </div>
        <div className="scroll-x">
          <FilterChip pressed={filters.town === me.town} onClick={() => setFilters({ town: filters.town === me.town ? "" : me.town })}>
            {t(lang, "chipTown")}
          </FilterChip>
          <FilterChip pressed={filters.qualify} onClick={() => setFilters({ qualify: !filters.qualify })}>
            {t(lang, "chipQualify")}
          </FilterChip>
          <FilterChip pressed={filters.alertsOnly} onClick={() => {
              if (!alertsActive(alerts)) {
                toast(t(lang, "alertsEmpty"));
                return;
              }
              setFilters({ alertsOnly: !filters.alertsOnly });
            }}
          >
            {t(lang, "chipAlerts")}
          </FilterChip>
        </div>
        <div className="scroll-x" role="group" aria-label={t(lang, "sortPay")}>
          {PAYS.map((amount) => (
            <FilterChip key={amount} pressed={filters.pay === amount} onClick={() => setFilters({ pay: amount })}>
              {t(lang, payKey[amount])}
            </FilterChip>
          ))}
        </div>
        {filters.town && filters.town !== me.town ? (
          <p className="text-sm text-muted">{t(lang, "otherTown", { town: filters.town, mine: me.town })}</p>
        ) : null}
        <ShieldNote />
        {data.prefs.dataSaver ? <p className="text-sm text-muted">{t(lang, "dataSaverNote")}</p> : null}
        {alertCount > 0 && !filters.alertsOnly ? (
          <Card className="border border-teal">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">{t(lang, "forYou", { n: alertCount })}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setFilters({ alertsOnly: true, town: "", cat: "" })}>{t(lang, "showMatches")}</Button>
                <Button size="sm" variant="wa" onClick={() => sheet.openWa()}><WhatsAppIcon className="size-4" /> WhatsApp</Button>
              </div>
            </div>
          </Card>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">{t(lang, "openJobs", { n: list.length })}</p>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <span className="text-muted">{t(lang, "sort")}</span>
            <select className={`${fieldClass} w-auto`} value={filters.sort} aria-label={t(lang, "sort")} onChange={(e) => setFilters({ sort: e.target.value as SortKey })}>
              {SORTS.map((key) => (
                <option key={key} value={key}>{t(lang, sortKey[key])}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {list.length ? list.map((job) => <JobCard key={job.id} job={job} />) : (
            <Card><p className="py-6 text-center text-muted">{t(lang, "emptyJobs")}</p></Card>
          )}
        </div>
        </>
        )}
      </Page>
    </>
  );
}

function HeroStat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-xl bg-navy-2 px-2 py-2">
      <b className="block font-display text-2xl font-extrabold tabular-nums">{n}</b>
      <span className="block text-xs leading-snug text-on-navy/80">{label}</span>
    </div>
  );
}

function FilterChip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={pressed
        ? "min-h-11 shrink-0 rounded-full border border-teal bg-teal-soft px-3 text-sm font-semibold text-teal"
        : "min-h-11 shrink-0 rounded-full border border-line bg-card px-3 text-sm font-semibold text-fg"}
    >
      {children}
    </button>
  );
}

export function AppsView() {
  const data = useWorklink();
  const withdraw = useWorklink((s) => s.withdraw);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const mine = data.apps.filter((a) => a.applicantId === "me");
  if (!mine.length && !data.courseApps.length) {
    return (
      <Page>
        <h1 className="font-display text-3xl font-extrabold">{t(lang, "appsTitle")}</h1>
        <Card>
          <p className="text-muted">{t(lang, "appsEmpty")}</p>
          <div><Button onClick={() => sheet.go("jobs")}>{t(lang, "findJobs")}</Button></div>
        </Card>
      </Page>
    );
  }
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">{t(lang, "appsTitle")}</h1>
      {mine.map((app) => {
        const job = data.jobs.find((j) => j.id === app.jobId);
        if (!job) return null;
        const employer = employerBy(data.employers, job.employerId);
        const bad = badStatus(app.status);
        const step = reachedStep(app);
        if (app.via === "website") return <ExternalApp key={app.id} app={app} job={job} company={employer.name} />;
        return (
          <Card key={app.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold">{job.title}</h3>
                <p className="text-sm text-muted">{employer.name} · {when(app.history[0]?.at ?? job.posted)}</p>
              </div>
              <Chip tone={app.status === "hired" || app.status === "shortlisted" || app.status === "interview" ? "teal" : bad ? "danger" : "neutral"}>
                {statusLabel(lang, app.status)}
              </Chip>
            </div>
            <div className="flex gap-1" aria-hidden="true">
              {FLOW.map((name, i) => (
                <span key={name} className={`h-1.5 flex-1 rounded-full ${i < step ? (bad ? "bg-danger" : "bg-teal") : "bg-line"}`} />
              ))}
            </div>
            <p className="text-xs text-muted">{FLOW.map((s) => statusLabel(lang, s)).join(" → ")}</p>
            {job.status === "filled" || job.status === "deleted" || job.status === "removed" ? (
              <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm">{t(lang, job.status === "filled" ? "filled" : "removedByEmployer")}</p>
            ) : null}
            {app.interviewAt ? <p className="text-sm font-semibold">{t(lang, "interviewOn", { when: whenInterview(app.interviewAt) })}</p> : null}
            {app.cover ? <p className="text-sm"><span className="font-semibold">{t(lang, "yourMessage")}: </span>{app.cover}</p> : null}
            <details>
              <summary className="text-sm font-semibold text-teal">{t(lang, "history")}</summary>
              <ol className="mt-2 grid gap-1">
                {app.history.map((h, i) => (
                  <li key={`${h.s}-${i}`} className="flex justify-between gap-3 text-xs text-muted">
                    <span>{statusLabel(lang, h.s)}</span>
                    <span className="tabular-nums">{when(h.at)}</span>
                  </li>
                ))}
              </ol>
            </details>
            {["submitted", "viewed", "shortlisted", "interview"].includes(app.status) ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="plain" size="sm" onClick={() => sheet.openJob(job.id)}>{t(lang, "jobs")}</Button>
                <Withdraw id={app.id} onWithdraw={(id) => { withdraw(id); toast(t(lang, "withdrawnToast")); }} />
              </div>
            ) : null}
          </Card>
        );
      })}
      <CourseApps />
    </Page>
  );
}

// A job the seeker went to apply for on the employer's own website: help them follow up.
function ExternalApp({ app, job, company }: { app: Application; job: Job; company: string }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const markExtDone = useWorklink((s) => s.markExtDone);
  const openExternal = useWorklink((s) => s.openExternal);
  const hasCv = useWorklink((s) => s.apps.some((a) => a.jobId === job.id && a.applicantId === "me" && a.via !== "website" && a.status !== "withdrawn"));
  const sheet = useSheet();
  const started = app.history[0]?.at ?? new Date().toISOString();
  const by = new Date(started);
  by.setDate(by.getDate() + 3);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{job.title}</h3>
          <p className="text-sm text-muted">{company} · {when(started)}</p>
        </div>
        <Chip>{t(lang, "viaSite")}</Chip>
      </div>
      {app.finishedAt ? (
        <p className="text-sm">✓ {t(lang, "extDone")} · {t(lang, "extFollowBy", { d: by.toISOString().slice(0, 10) })}</p>
      ) : (
        <div className="grid gap-2 rounded-xl bg-amber-soft p-3 text-sm">
          <p className="font-semibold">{t(lang, "extFollow")}</p>
          <div><Button size="sm" className="min-h-11" onClick={() => { markExtDone(app.id); toast(t(lang, "extDoneToast")); }}>{t(lang, "extDone")}</Button></div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {job.applyUrl && isOpen(job) ? (
          <a className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold" href={job.applyUrl} target="_blank" rel="noopener noreferrer nofollow" onClick={() => openExternal(job.id)}>
            {t(lang, "extOpenAgain")}
          </a>
        ) : null}
        {!hasCv && isOpen(job) ? <Button size="sm" className="min-h-11" onClick={() => sheet.openApply(job.id)}>{t(lang, "extAlsoCv")}</Button> : null}
      </div>
      {!hasCv && isOpen(job) ? <p className="text-xs text-muted">{t(lang, "extTip")}</p> : null}
    </Card>
  );
}

function CourseApps() {
  const data = useWorklink();
  const withdrawCourse = useWorklink((s) => s.withdrawCourse);
  const lang = data.prefs.lang;
  if (!data.courseApps.length) return null;
  return (
    <>
      <h2 className="font-display text-2xl font-extrabold">{t(lang, "trainingApps")}</h2>
      {data.courseApps.map((app) => {
        const course = data.courses.find((c) => c.id === app.courseId);
        if (!course) return null;
        return (
          <Card key={app.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold">{course.title}</h3>
                <p className="text-sm text-muted">{course.provider} · {when(app.at)}</p>
              </div>
              <Chip tone={app.status === "accepted" ? "teal" : app.status === "withdrawn" || app.status === "unsuccessful" ? "danger" : "neutral"}>
                {t(lang, `courseStatus_${app.status}` as "courseStatus_submitted")}
              </Chip>
            </div>
            {app.motivation ? <p className="text-sm"><span className="font-semibold">{t(lang, "yourMessage")}: </span>{app.motivation}</p> : null}
            {app.status === "submitted" || app.status === "viewed" ? (
              <div><Withdraw id={app.id} onWithdraw={(id) => { withdrawCourse(id); toast(t(lang, "withdrawnToast")); }} /></div>
            ) : null}
          </Card>
        );
      })}
    </>
  );
}

function Withdraw({ id, onWithdraw }: { id: string; onWithdraw: (id: string) => void }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const [sure, setSure] = useState(false);
  if (!sure) return <Button variant="danger" size="sm" onClick={() => setSure(true)}>{t(lang, "withdraw")}</Button>;
  return <Button variant="danger" size="sm" onClick={() => onWithdraw(id)}>{t(lang, "withdrawSure")}</Button>;
}

export function SavedView() {
  const data = useWorklink();
  const lang = data.prefs.lang;
  const list = data.saved.map((id) => data.jobs.find((j) => j.id === id)).filter((j): j is Job => Boolean(j));
  const rows = list.map((job) => ({
    job,
    score: matchScore(job, data.me, data.alerts),
    pay: payValue(job),
  }));
  const bestPay = rows.reduce((max, row) => Math.max(max, row.pay), 0);
  const bestScore = rows.reduce((max, row) => Math.max(max, row.score), 0);
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">{t(lang, "savedTitle")}</h1>
      {rows.length >= 2 ? (
        <Card>
          <h2 className="font-display text-xl font-extrabold">{t(lang, "compareTitle")}</h2>
          <p className="text-sm text-muted">{t(lang, "compareHelp")}</p>
          <div className="grid gap-3">
            {rows.map(({ job, score, pay }) => {
              const employer = employerBy(data.employers, job.employerId);
              return (
                <div key={job.id} className="grid gap-2 rounded-xl border border-line p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display font-semibold">{job.title}</p>
                      <p className="text-sm text-muted">{employer.name}</p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {pay > 0 && pay === bestPay ? <Chip tone="teal">{t(lang, "bestPay")}</Chip> : null}
                      {score > 0 && score === bestScore ? <Chip tone="teal">{t(lang, "bestMatch")}</Chip> : null}
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                    <dt className="text-muted">{t(lang, "town")}</dt>
                    <dd>{job.town}</dd>
                    <dt className="text-muted">{t(lang, "sortPay")}</dt>
                    <dd className={pay > 0 && pay === bestPay ? "font-bold text-teal" : ""}>{salaryText(lang, job)}</dd>
                    <dt className="text-muted">{t(lang, "schooling")}</dt>
                    <dd>{job.qual}</dd>
                    <dt className="text-muted">{t(lang, "matchWord")}</dt>
                    <dd>{score}</dd>
                  </dl>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}
      <div className="grid gap-3">
        {list.length ? list.map((job) => <JobCard key={job.id} job={job} />) : <Card><p className="py-6 text-center text-muted">{t(lang, "savedEmpty")}</p></Card>}
      </div>
    </Page>
  );
}

export function CvView() {
  const data = useWorklink();
  const patchCv = useWorklink((s) => s.patchCv);
  const patchEdu = useWorklink((s) => s.patchEdu);
  const patchExp = useWorklink((s) => s.patchExp);
  const patchRef = useWorklink((s) => s.patchRef);
  const addEdu = useWorklink((s) => s.addEdu);
  const addExp = useWorklink((s) => s.addExp);
  const addRef = useWorklink((s) => s.addRef);
  const delEdu = useWorklink((s) => s.delEdu);
  const delExp = useWorklink((s) => s.delExp);
  const delRef = useWorklink((s) => s.delRef);
  const addDoc = useWorklink((s) => s.addDoc);
  const removeDoc = useWorklink((s) => s.removeDoc);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const cv = data.cv;
  const [busy, setBusy] = useState(false);

  async function onPdf() {
    setBusy(true);
    try {
      const certs = data.docs.filter((d) => d.kind !== "ID").length;
      await downloadCvPdf(data.me, cv, certs);
      toast(t(lang, "pdfDone"));
    } catch {
      toast(t(lang, "pdfFail"));
    } finally {
      setBusy(false);
    }
  }

  function onWa() {
    const text = cvPlain(data.me, cv);
    const result = openWhatsApp(text);
    if (result === "long") {
      void copyText(text).then((ok) => toast(ok ? t(lang, "waCvLong") : t(lang, "copyFail")));
    }
  }

  return (
    <Page>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold">{t(lang, "cvTitle")}</h1>
        <Chip tone="teal">{t(lang, "free")}</Chip>
      </div>
      <Card className="border border-teal">
        <h2 className="font-display text-xl font-extrabold">{t(lang, "quick")}</h2>
        <p className="text-sm text-muted">{t(lang, "quickBlurb")}</p>
        <div><Button onClick={() => sheet.openQuick()}>{t(lang, "startQuick")}</Button></div>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "template")}</h2>
        <div className="grid grid-cols-3 gap-2">
          {(["classic", "modern", "simple"] as const).map((tpl) => (
            <button
              key={tpl}
              type="button"
              aria-pressed={cv.template === tpl}
              onClick={() => patchCv({ template: tpl })}
              className={cv.template === tpl
                ? "min-h-11 rounded-xl border-2 border-teal font-bold text-teal"
                : "min-h-11 rounded-xl border border-line font-bold"}
            >
              {t(lang, tpl)}
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <Field label={t(lang, "objective")}>
          <textarea className={`${fieldClass} min-h-24`} value={cv.objective} onChange={(e) => patchCv({ objective: e.target.value })} />
        </Field>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "education")}</h2>
        {cv.education.map((item) => (
          <div key={item.id} className="grid gap-2 rounded-xl border border-dashed border-line p-3">
            <Field label={t(lang, "fieldWhat")}><input className={fieldClass} value={item.what} onChange={(e) => patchEdu(item.id, { what: e.target.value })} /></Field>
            <Field label={t(lang, "fieldWhere")}><input className={fieldClass} value={item.where} onChange={(e) => patchEdu(item.id, { where: e.target.value })} /></Field>
            <Field label={t(lang, "fieldYear")}><input className={fieldClass} value={item.year} onChange={(e) => patchEdu(item.id, { year: e.target.value })} /></Field>
            <Button variant="link" className="justify-start" onClick={() => delEdu(item.id)}>{t(lang, "remove")}</Button>
          </div>
        ))}
        <Button variant="plain" size="sm" onClick={addEdu}>+ {t(lang, "addEdu")}</Button>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "experience")}</h2>
        {cv.experience.map((item) => (
          <div key={item.id} className="grid gap-2 rounded-xl border border-dashed border-line p-3">
            <Field label={t(lang, "fieldRole")}><input className={fieldClass} value={item.role} onChange={(e) => patchExp(item.id, { role: e.target.value })} /></Field>
            <Field label={t(lang, "fieldOrg")}><input className={fieldClass} value={item.org} onChange={(e) => patchExp(item.id, { org: e.target.value })} /></Field>
            <Field label={t(lang, "fieldWhen")}><input className={fieldClass} value={item.years} onChange={(e) => patchExp(item.id, { years: e.target.value })} /></Field>
            <Field label={t(lang, "fieldDid")}><textarea className={`${fieldClass} min-h-20`} value={item.did} onChange={(e) => patchExp(item.id, { did: e.target.value })} /></Field>
            <Button variant="link" className="justify-start" onClick={() => delExp(item.id)}>{t(lang, "remove")}</Button>
          </div>
        ))}
        <Button variant="plain" size="sm" onClick={addExp}>+ {t(lang, "addExp")}</Button>
      </Card>
      <Card>
        <Field label={t(lang, "skillsTitle")}>
          <span className="font-normal text-muted">{t(lang, "skillsHint")}</span>
          <textarea className={`${fieldClass} min-h-20`} value={cv.skills} onChange={(e) => patchCv({ skills: e.target.value })} />
        </Field>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "references")}</h2>
        {cv.references.map((item) => (
          <div key={item.id} className="grid gap-2 rounded-xl border border-dashed border-line p-3">
            <Field label={t(lang, "fieldName")}><input className={fieldClass} value={item.name} onChange={(e) => patchRef(item.id, { name: e.target.value })} /></Field>
            <Field label={t(lang, "fieldRel")}><input className={fieldClass} value={item.rel} onChange={(e) => patchRef(item.id, { rel: e.target.value })} /></Field>
            <Field label={t(lang, "fieldPhone")}><input className={fieldClass} value={item.phone} onChange={(e) => patchRef(item.id, { phone: e.target.value })} /></Field>
            <Button variant="link" className="justify-start" onClick={() => delRef(item.id)}>{t(lang, "remove")}</Button>
          </div>
        ))}
        <Button variant="plain" size="sm" onClick={addRef}>+ {t(lang, "addRef")}</Button>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "docsTitle")}</h2>
        <p className="text-sm text-muted">{t(lang, "docsHelp")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t(lang, "docWhat")}>
            <select id="doc-kind" className={fieldClass} defaultValue="Certificate">
              <option>{t(lang, "kindCertificate")}</option>
              <option>{t(lang, "kindId")}</option>
              <option>{t(lang, "kindLicence")}</option>
              <option>{t(lang, "kindOther")}</option>
            </select>
          </Field>
          <Field label={t(lang, "docFile")}>
            <input
              className={fieldClass}
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                const kind = (document.getElementById("doc-kind") as HTMLSelectElement | null)?.value || "Certificate";
                void readDocFile(file, kind, data.prefs.dataSaver).then((result) => {
                  if (!result.ok) {
                    toast(t(lang, result.error));
                    return;
                  }
                  const saved = addDoc(result.doc);
                  toast(saved ? t(lang, "certAdded", { k: kind }) : t(lang, "storageFull"));
                });
              }}
            />
          </Field>
        </div>
        <DocGrid docs={data.docs} lockId onRemove={(id) => { removeDoc(id); toast(t(lang, "docRemoved")); }} />
      </Card>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold">{t(lang, "preview")}</h2>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="wa" onClick={onWa}><span>{t(lang, "waCv")}</span></Button>
            <Button size="sm" onClick={() => void onPdf()} disabled={busy}>{busy ? t(lang, "pdfBusy") : t(lang, "pdf")}</Button>
          </div>
        </div>
        <CvPaper cv={cv} me={data.me} />
      </Card>
    </Page>
  );
}

export function ProfileView() {
  const data = useWorklink();
  const updateMe = useWorklink((s) => s.updateMe);
  const setConsent = useWorklink((s) => s.setConsent);
  const setAlerts = useWorklink((s) => s.setAlerts);
  const requestDeletion = useWorklink((s) => s.requestDeletion);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const me = data.me;
  const alerts = data.alerts;

  function toggleTown(town: string) {
    const towns = alerts.towns.includes(town) ? alerts.towns.filter((t) => t !== town) : [...alerts.towns, town];
    setAlerts({ ...alerts, towns });
  }
  function toggleCat(cat: string) {
    const cats = alerts.cats.includes(cat) ? alerts.cats.filter((c) => c !== cat) : [...alerts.cats, cat];
    setAlerts({ ...alerts, cats });
  }

  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">{t(lang, "profileTitle")}</h1>
      <form
        className="grid gap-3 rounded-2xl bg-card p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          updateMe({
            name: String(fd.get("name") ?? "").trim(),
            phone: String(fd.get("phone") ?? "").trim(),
            email: String(fd.get("email") ?? "").trim(),
            town: String(fd.get("town") ?? me.town),
            qual: String(fd.get("qual") ?? me.qual),
          });
          toast(t(lang, "profileSaved"));
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t(lang, "fullName")}><input className={fieldClass} name="name" defaultValue={me.name} required /></Field>
          <Field label={t(lang, "phone")}><input className={fieldClass} name="phone" defaultValue={me.phone} inputMode="tel" /></Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t(lang, "email")}><input className={fieldClass} name="email" type="email" defaultValue={me.email} /></Field>
          <Field label={t(lang, "town")}>
            <select className={fieldClass} name="town" defaultValue={me.town}>
              {TOWNS.map((town) => <option key={town}>{town}</option>)}
            </select>
          </Field>
        </div>
        <Field label={t(lang, "qualLabel")}>
          <select className={fieldClass} name="qual" defaultValue={me.qual}>
            {QUALS.map((q) => <option key={q}>{q}</option>)}
          </select>
        </Field>
        <Button type="submit">{t(lang, "saveProfile")}</Button>
      </form>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "alertsTitle")}</h2>
        <p className="text-sm text-muted">{t(lang, "alertsHelp")}</p>
        <div className="flex flex-wrap gap-2">
          {TOWNS.map((town) => (
            <FilterChip key={town} pressed={alerts.towns.includes(town)} onClick={() => toggleTown(town)}>{town}</FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {CATS.map((cat) => (
            <FilterChip key={cat} pressed={alerts.cats.includes(cat)} onClick={() => toggleCat(cat)}>{cat}</FilterChip>
          ))}
        </div>
        <div className="grid gap-2 rounded-2xl border border-line p-3">
          <Check label={t(lang, "waAlertsOn")} checked={me.consents.whatsapp} onChange={(v) => { setConsent("whatsapp", v); toast(t(lang, v ? "choiceOn" : "choiceOff")); }} />
          <p className="text-sm text-muted">{t(lang, "waAlertsHelp")}</p>
          {me.consents.whatsapp ? (
            <Check label={t(lang, "waDaily")} checked={Boolean(alerts.waDaily)} onChange={(v) => setAlerts({ ...alerts, waDaily: v })} />
          ) : null}
          <div>
            <Button variant="wa" size="sm" className="min-h-11" onClick={() => sheet.openWa()}><WhatsAppIcon className="size-4" /> {t(lang, "waPreview")}</Button>
          </div>
        </div>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "privacy")}</h2>
        <Check label={t(lang, "consentEmail")} checked={me.consents.email} onChange={(v) => { setConsent("email", v); toast(t(lang, v ? "choiceOn" : "choiceOff")); }} />
        <Check label={t(lang, "consentWa")} checked={me.consents.whatsapp} onChange={(v) => { setConsent("whatsapp", v); toast(t(lang, v ? "choiceOn" : "choiceOff")); }} />
        <Check label={t(lang, "consentShare")} checked={me.consents.share} onChange={(v) => { setConsent("share", v); toast(t(lang, v ? "choiceOn" : "choiceOff")); }} />
        <p className="text-sm text-muted">{t(lang, "popia")}</p>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "deleteTitle")}</h2>
        <p className="text-sm text-muted">{t(lang, "deleteHelp")}</p>
        <div>
          <Button
            variant="danger"
            size="sm"
            disabled={me.deletionRequested}
            onClick={() => { requestDeletion(); toast(t(lang, "deleteDone")); }}
          >
            {me.deletionRequested ? t(lang, "deleteDone") : t(lang, "deleteBtn")}
          </Button>
        </div>
      </Card>
    </Page>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-start gap-3 text-sm font-normal">
      <input type="checkbox" className="mt-0.5 size-5 accent-teal" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
