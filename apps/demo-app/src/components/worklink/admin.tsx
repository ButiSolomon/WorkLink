import { lazy, Suspense } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PLANS, REPORT_REASONS, TOWNS, scamHits } from "@/lib/worklink/constants";
import { employerBy, isOpen, rand, when } from "@/lib/worklink/format";
import { useWorklink } from "@/lib/worklink/store";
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

const FLAG_ACTION = { trade: "Hide this tradesperson", need: "Remove this request", general: "Mark as handled" } as const;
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
                <p className="text-sm text-muted">{FLAG_KIND[f.kind]} · {when(f.at)}</p>
              </div>
              <Chip tone={f.reason === "deposit" ? "danger" : "amber"}>{f.reason === "deposit" ? "Money" : "Check"}</Chip>
            </div>
            <p className="text-sm"><strong>{FLAG_LABEL[f.reason]}</strong>{f.details ? <span className="block">"{f.details}"</span> : null}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" size="sm" onClick={() => { actOnFlag(f.id); toast("Done"); }}>{FLAG_ACTION[f.kind]}</Button>
              {f.kind !== "general" ? <Button variant="plain" size="sm" onClick={() => { dismissFlag(f.id); toast("Report dismissed"); }}>Dismiss</Button> : null}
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
  const trades = useWorklink((s) => s.trades);
  const verifyTrade = useWorklink((s) => s.verifyTrade);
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
      <h2 className="font-display text-2xl font-extrabold">Tradespeople</h2>
      <p className="text-muted">"ID checked" means you saw their ID in person or on a video call and phoned one past customer. Listing stays free.</p>
      <div className="grid gap-3">
        {trades.filter((tr) => !tr.hidden).map((tr) => (
          <Card key={tr.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold">{tr.name}</h3>
                <p className="text-sm text-muted">{tr.trade} · {tr.town} · {tr.reviews.length} review{tr.reviews.length === 1 ? "" : "s"}</p>
              </div>
              <Chip tone={tr.verified ? "teal" : "amber"}>{tr.verified ? "ID checked" : "Not checked"}</Chip>
            </div>
            {tr.verified ? null : (
              <div><Button size="sm" onClick={() => { verifyTrade(tr.id); toast(`${tr.name}: ID checked`); }}>Mark ID as checked</Button></div>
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
