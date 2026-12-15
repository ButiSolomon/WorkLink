import { lazy, Suspense } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PLANS, REPORT_REASONS, TOWNS, scamHits } from "@/lib/worklink/constants";
import { employerBy, isOpen, rand, when } from "@/lib/worklink/format";
import { papersFor } from "@/lib/worklink/local";
import { useWorklink } from "@/lib/worklink/store";
import type { Badges, TradeKind } from "@/lib/worklink/types";
import { Card, Chip, Page, Stat } from "./bits";
import { useSheet } from "./sheet-context";

const TownChart = lazy(() => import("./town-chart").then((m) => ({ default: m.TownChart })));

export function ReviewView() {
  const data = useWorklink();
  const approveJob = useWorklink((s) => s.approveJob);
  const sheet = useSheet();
  const pending = data.jobs.filter((j) => j.status === "pending_review");
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">Jobs waiting for approval</h1>
      <p className="text-muted">Check each job is real, legal, and asks job seekers for nothing in money.</p>
      <div className="grid gap-3">
        {pending.length ? pending.map((job) => {
          const employer = employerBy(data.employers, job.employerId);
          const hits = scamHits(`${job.title} ${job.desc} ${job.reqs}`);
          return (
            <Card key={job.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-semibold">{job.title}</h3>
                  <p className="text-sm text-muted">{employer.name} · {job.town} · {job.salaryMin ? `R${job.salaryMin}` : "Salary not stated"}</p>
                </div>
                <Chip tone={employer.verified ? "teal" : "amber"}>{employer.verified ? "Verified" : "Not verified"}</Chip>
              </div>
              <p className="text-sm">{job.desc}</p>
              <p className="text-sm text-muted">{job.reqs}</p>
              {hits.length ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">Possible scam wording: {hits.join(", ")}</p> : null}
              {!employer.verified ? <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber">Verify this employer first. Unverified employers cannot go live.</p> : null}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={!employer.verified} onClick={() => { if (approveJob(job.id)) toast("Published. It now shows in job search."); }}>
                  Approve and publish
                </Button>
                <Button variant="danger" size="sm" onClick={() => sheet.openReject(job.id)}>Reject</Button>
              </div>
            </Card>
          );
        }) : <Card><p className="py-6 text-center text-muted">All caught up. No jobs waiting.</p></Card>}
      </div>
    </Page>
  );
}

const FLAG_LABEL = {
  deposit: "Asked for money before work or to get a job",
  fake: "Fake person, photos or business",
  unsafe: "Rude, unsafe or did not show up",
  other: "Something else",
} as const;

const FLAG_ACTION = { trade: "Confirmed: ban and block their ID", need: "Remove this request", general: "Mark as handled" } as const;
const FLAG_KIND = { trade: "Tradesperson", need: "Request", general: "Phone call, message or other" } as const;

function FlagReports() {
  const flags = useWorklink((s) => s.flags);
  const dismissFlag = useWorklink((s) => s.dismissFlag);
  const actOnFlag = useWorklink((s) => s.actOnFlag);
  const open = flags.filter((f) => f.status === "open");
  return (
    <>
      <h2 className="font-display text-2xl font-extrabold">Other scam reports</h2>
      <p className="text-muted">About tradespeople, "I need someone" requests, or calls and messages outside the app. Warn the community about repeat numbers.</p>
      <div className="grid gap-3">
        {open.length ? open.map((f) => (
          <Card key={f.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold">{f.label}</h3>
                <p className="text-sm text-muted">{FLAG_KIND[f.kind]} · {when(f.at)}{f.kind === "trade" ? " · hidden from customers until you decide" : ""}</p>
              </div>
              <Chip tone={f.reason === "deposit" ? "danger" : "amber"}>{f.reason === "deposit" ? "Money" : "Check"}</Chip>
            </div>
            <p className="text-sm"><strong>{FLAG_LABEL[f.reason]}</strong>{f.details ? <span className="block">"{f.details}"</span> : null}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" size="sm" onClick={() => { actOnFlag(f.id); toast("Done"); }}>{FLAG_ACTION[f.kind]}</Button>
              {f.kind !== "general" ? (
                <Button variant="plain" size="sm" onClick={() => { dismissFlag(f.id); toast(f.kind === "trade" ? "Report dismissed. Profile shows again." : "Report dismissed"); }}>
                  {f.kind === "trade" ? "Report was wrong: show again" : "Dismiss"}
                </Button>
              ) : null}
            </div>
          </Card>
        )) : <Card><p className="py-6 text-center text-muted">No open reports.</p></Card>}
      </div>
    </>
  );
}

export function ReportsView() {
  const data = useWorklink();
  const removeReported = useWorklink((s) => s.removeReported);
  const dismissReports = useWorklink((s) => s.dismissReports);
  const open = data.reports.filter((r) => r.status === "open");
  const jobIds = [...new Set(open.map((r) => r.jobId))];
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">Scam reports</h1>
      <h2 className="font-display text-2xl font-extrabold">Jobs</h2>
      <p className="text-muted">Job seekers flag jobs that look like scams. Remove anything that asks for money.</p>
      <div className="grid gap-3">
        {jobIds.length ? jobIds.map((id) => {
          const job = data.jobs.find((j) => j.id === id);
          if (!job) return null;
          const employer = employerBy(data.employers, job.employerId);
          const rows = open.filter((r) => r.jobId === id);
          const money = rows.some((r) => r.reason === "money");
          return (
            <Card key={id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold">{job.title}</h3>
                  <p className="text-sm text-muted">{employer.name} · {job.town}</p>
                </div>
                <Chip tone={money ? "danger" : "amber"}>{rows.length} report{rows.length === 1 ? "" : "s"}</Chip>
              </div>
              {rows.map((r) => (
                <p key={r.id} className="text-sm">
                  <strong>{REPORT_REASONS[r.reason]}</strong> <span className="text-muted">· {when(r.at)}</span>
                  {r.details ? <span className="block">"{r.details}"</span> : null}
                </p>
              ))}
              <div className="flex flex-wrap gap-2">
                <Button variant="danger" size="sm" onClick={() => { removeReported(rows[0]!.id); toast("Job removed from Lekwa WorkLink"); }}>Remove job</Button>
                <Button variant="plain" size="sm" onClick={() => { dismissReports(id); toast("Reports dismissed. Job stays live."); }}>Keep job, dismiss</Button>
              </div>
            </Card>
          );
        }) : <Card><p className="py-6 text-center text-muted">No open reports.</p></Card>}
      </div>
      <FlagReports />
    </Page>
  );
}

export function VerifyView() {
  const employers = useWorklink((s) => s.employers);
  const verifyEmployer = useWorklink((s) => s.verifyEmployer);
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">Employers</h1>
      <div className="grid gap-3">
        {employers.map((employer) => (
          <Card key={employer.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold">{employer.name}</h3>
                <p className="text-sm text-muted">{employer.industry} · {employer.town} · {PLANS[employer.plan][0]}</p>
              </div>
              <Chip tone={employer.verified ? "teal" : "amber"}>{employer.verified ? "Verified" : "Pending"}</Chip>
            </div>
            {employer.verified ? null : (
              <>
                <p className="text-sm text-muted">Check CIPC registration and phone the contact person before verifying.</p>
                <div><Button size="sm" onClick={() => { verifyEmployer(employer.id); toast(`${employer.name} verified`); }}>Mark as verified</Button></div>
              </>
            )}
          </Card>
        ))}
      </div>
    </Page>
  );
}

export function OverviewView() {
  const data = useWorklink();
  const live = data.jobs.filter(isOpen);
  const apps = data.apps.filter((a) => a.status !== "withdrawn");
  const risky = data.jobs.filter((j) => j.status === "published" && !employerBy(data.employers, j.employerId).verified);
  const lines = [
    ...data.employers.filter((e) => e.plan === "pro").map((e) => ({ label: `${e.name} · Business Pro`, amount: 499 })),
    ...data.jobs
      .filter((j) => j.status === "published" && employerBy(data.employers, j.employerId).plan !== "pro")
      .map((j) => ({ label: `${j.title} · ${j.featured ? "Featured ad" : "Starter ad"}`, amount: j.featured ? 249 : 149 })),
  ];
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  const byTown = TOWNS.map((town) => ({ town, jobs: live.filter((j) => j.town === town).length }));

  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">Overview</h1>
      {risky.length ? (
        <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
          {risky.length} live job{risky.length === 1 ? "" : "s"} from an employer who is not verified: {risky.map((j) => j.title).join(", ")}.
        </p>
      ) : null}
      <div className="grid grid-cols-3 gap-2">
        <Stat n={live.length} label="Live jobs" />
        <Stat n={apps.length} label="Applications" />
        <Stat n={data.employers.filter((e) => e.verified).length} label="Verified" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stat n={data.reports.length} label="Scam reports" />
        <Stat n={data.reports.filter((r) => r.status === "removed").length} label="Jobs removed" />
        <Stat n={data.reports.filter((r) => r.status === "open").length + data.flags.filter((f) => f.status === "open").length} label="Open reports" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stat n={data.trades.filter((tr) => !tr.hidden).length} label="Tradespeople listed (free)" />
        <Stat n={data.needs.filter((n) => n.status === "open").length} label="Open requests" />
        <Stat n={data.needs.reduce((sum, n) => sum + n.quotes.length, 0)} label="Quotes sent" />
      </div>
      <Card>
        <h2 className="font-display text-xl font-extrabold">Live jobs by town</h2>
        <Suspense fallback={<p className="text-sm text-muted">Loading chart…</p>}>
          <TownChart data={byTown} />
        </Suspense>
        <ul className="grid grid-cols-2 gap-2 text-sm">
          {byTown.map((row) => (
            <li key={row.town} className="flex justify-between gap-2">
              <span>{row.town}</span>
              <b className="tabular-nums">{row.jobs}</b>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">Illustrative ad value</h2>
        <p className="font-display text-3xl font-extrabold tabular-nums">{rand(total)}</p>
        <p className="text-sm text-muted">From employer ads and plans only. Job seekers pay nothing. No money moves in this demo.</p>
        <ul className="grid gap-1 text-sm">
          {lines.map((line) => (
            <li key={line.label} className="flex justify-between gap-3">
              <span className="min-w-0">{line.label}</span>
              <span className="tabular-nums">{rand(line.amount)}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">Recent activity</h2>
        {data.notes.slice(0, 8).map((n) => (
          <p key={n.id} className="text-sm"><span className="text-muted">{when(n.at)}</span> · {n.text}</p>
        ))}
      </Card>
    </Page>
  );
}

const BADGE_TITLE = {
  basic: "Basic: phone and selfie with ID",
  id: "ID checked: Home Affairs and 2 references",
  police: "Police cleared: SAPS certificate",
  papers: "Qualified: trade papers",
} as const;

const BADGE_STEPS = {
  basic: "Check the face in the selfie matches the ID photo, and the ID is not blocked. At launch you can do this on a WhatsApp video call.",
  id: "Run the ID number through the verification company (only with their consent), then phone both references.",
  police: "Check the certificate is real, recent (under 6 months) and in their name. This is special personal information under POPIA: never share it.",
  papers: "Check the papers are in their name and still valid.",
} as const;

type Row = { id: string; name: string; trade: TradeKind; town: string; badges: Badges; refs?: { name: string; phone: string }[]; selfie?: string; idLast4?: string; police?: string; papers?: string };

function Proof({ src, label }: { src?: string; label: string }) {
  if (!src) return <p className="text-xs text-muted">Demo: no {label} stored for this sample person.</p>;
  if (src.startsWith("data:application/pdf")) return <p className="text-sm font-semibold">PDF {label} received</p>;
  return <img src={src} alt={label} className="max-h-48 w-auto rounded-xl border border-line object-contain" />;
}

// Admin screen to check and approve tradespeople's badges.
export function BadgesView() {
  const data = useWorklink();
  const setBadge = useWorklink((s) => s.setBadge);
  const mt = data.myTrade;
  const rows: Row[] = [
    ...(mt.signedUp ? [{ id: "me", name: mt.name, trade: mt.trade, town: mt.town, badges: mt.badges, refs: mt.refs, selfie: mt.selfie, idLast4: mt.idLast4, police: mt.policeDoc, papers: mt.papersDoc }] : []),
    ...data.trades.filter((tr) => !tr.banned).map((tr) => ({ id: tr.id, name: tr.name, trade: tr.trade, town: tr.town, badges: tr.badges })),
  ];
  const keys = ["basic", "id", "police", "papers"] as const;
  const pending = rows.flatMap((r) => keys.filter((k) => r.badges[k] === "pending").map((k) => ({ r, k })));
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">Badges to check</h1>
      <p className="text-muted">Tradespeople go live once Basic is approved. Cleaners, gardeners and childminders also need Police cleared. Badges are free.</p>
      <div className="grid gap-3">
        {pending.length ? pending.map(({ r, k }) => (
          <Card key={`${r.id}-${k}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold">{r.name}</h3>
                <p className="text-sm text-muted">{r.trade} · {r.town}</p>
              </div>
              <Chip tone={k === "police" ? "navy" : "teal"}>{BADGE_TITLE[k].split(":")[0]}</Chip>
            </div>
            <p className="text-sm font-semibold">{BADGE_TITLE[k]}</p>
            <p className="text-sm text-muted">{BADGE_STEPS[k]}</p>
            {k === "basic" ? (
              <>
                <p className="text-sm">Phone confirmed by code{r.idLast4 ? ` · ID number ending ${r.idLast4}` : ""}</p>
                <Proof src={r.selfie} label="selfie with ID" />
              </>
            ) : null}
            {k === "id" && r.refs?.length ? (
              <ul className="text-sm">{r.refs.map((x) => <li key={x.phone}>{x.name} · {x.phone}</li>)}</ul>
            ) : null}
            {k === "police" ? <Proof src={r.police} label="police clearance" /> : null}
            {k === "papers" ? <><p className="text-sm">Expect: {papersFor(r.trade)}</p><Proof src={r.papers} label="trade papers" /></> : null}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => { setBadge(r.id, k, "ok"); toast(`${r.name}: ${BADGE_TITLE[k].split(":")[0]} approved`); }}>Approve</Button>
              <Button variant="danger" size="sm" onClick={() => { setBadge(r.id, k, "none"); toast("Sent back. They were told to try again."); }}>Not clear, ask again</Button>
            </div>
          </Card>
        )) : <Card><p className="py-6 text-center text-muted">All caught up. No badges waiting.</p></Card>}
      </div>
      <h2 className="font-display text-2xl font-extrabold">Everyone on the list</h2>
      <div className="grid gap-2">
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-card p-3 text-sm shadow-card">
            <span><b>{r.name}</b> <span className="text-muted">· {r.trade} · {r.town}</span></span>
            <span className="flex flex-wrap gap-1">
              {keys.map((k) => (
                <Chip key={k} tone={r.badges[k] === "ok" ? "teal" : r.badges[k] === "pending" ? "amber" : "neutral"}>
                  {r.badges[k] === "ok" ? "✓" : r.badges[k] === "pending" ? "…" : "–"} {BADGE_TITLE[k].split(":")[0]}
                </Chip>
              ))}
            </span>
          </div>
        ))}
      </div>
    </Page>
  );
}
