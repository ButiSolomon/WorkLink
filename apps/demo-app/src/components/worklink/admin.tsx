import { lazy, Suspense, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PLANS, REPORT_REASONS, TOWNS, scamHits } from "@/lib/worklink/constants";
import { employerBy, isOpen, rand, when } from "@/lib/worklink/format";
import { papersFor } from "@/lib/worklink/local";
import { useWorklink } from "@/lib/worklink/store";
import type { BadgeKey, BadgeNote, Badges, IdInfo, TradeKind } from "@/lib/worklink/types";
import { Card, Chip, fieldClass, Page, Stat } from "./bits";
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
              {job.applyUrl ? <p className="rounded-xl bg-bg px-3 py-2 text-sm">Also takes applications at <b className="break-all">{job.applyUrl}</b>. Open it and check it is the company's real website and asks for no money.</p> : null}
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
      <LiveJobs />
    </Page>
  );
}

const REMOVE_REASONS = ["The job is already filled", "The job is no longer available", "Fake or misleading job", "Asks job seekers for money", "Breaks the posting rules"];

// Admin can take down any live job, with a reason the employer sees.
function LiveJobs() {
  const jobs = useWorklink((s) => s.jobs);
  const employers = useWorklink((s) => s.employers);
  const adminRemoveJob = useWorklink((s) => s.adminRemoveJob);
  const [picking, setPicking] = useState("");
  const [reason, setReason] = useState(REMOVE_REASONS[0]!);
  const live = jobs.filter(isOpen);
  return (
    <>
      <h2 className="font-display text-2xl font-extrabold">Live jobs ({live.length})</h2>
      <p className="text-muted">Jobs leave the list by themselves when the closing date passes, or when the employer marks them filled. Remove one here if it should go now.</p>
      <div className="grid gap-2">
        {live.map((job) => (
          <div key={job.id} className="grid gap-2 rounded-xl bg-card p-3 text-sm shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span><b>{job.title}</b> <span className="text-muted">· {employerBy(employers, job.employerId).name} · closes {job.closing}</span></span>
              {picking !== job.id ? <Button variant="danger" size="sm" onClick={() => { setPicking(job.id); setReason(REMOVE_REASONS[0]!); }}>Remove</Button> : null}
            </div>
            {picking === job.id ? (
              <div className="flex flex-wrap items-end gap-2">
                <select className={`${fieldClass} w-auto`} aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
                  {REMOVE_REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
                <Button variant="danger" size="sm" className="min-h-11" onClick={() => { adminRemoveJob(job.id, reason); setPicking(""); toast("Job removed. The employer was told why."); }}>Remove now</Button>
                <Button variant="plain" size="sm" className="min-h-11" onClick={() => setPicking("")}>Cancel</Button>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </>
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

const short = (k: BadgeKey) => BADGE_TITLE[k].split(":")[0]!;

// What the checker must confirm before the Approve button works.
const CHECKLIST: Record<BadgeKey, string[]> = {
  basic: ["The face in the selfie matches the ID photo", "The ID photo shows the same ID number, name and birth date", "The person looks 18 or older and the ID is not blocked"],
  id: ["Home Affairs check: name and ID number match", "Reference 1 phoned: confirms they know the person's work", "Reference 2 phoned: confirms they know the person's work"],
  police: ["Certificate is in this person's name and ID number", "Issued in the last 6 months", "No record that affects work in people's homes"],
  papers: ["Papers are in this person's name", "Papers are still valid (not expired)", "Number checked with whoever issued it (e.g. PIRB or Dept of Labour)"],
};

const REJECT_REASONS: Record<BadgeKey, string[]> = {
  basic: ["Selfie is not clear", "Face does not match the ID photo", "ID photo is not clear or is cut off", "Under 18"],
  id: ["Home Affairs details do not match", "Could not reach the references", "References did not confirm"],
  police: ["Certificate is not clear", "Certificate is older than 6 months", "Name or ID does not match", "Has a record that affects home work"],
  papers: ["Papers are not clear", "Papers expired", "Could not confirm the number", "Name does not match"],
};

type Row = {
  id: string; name: string; trade: TradeKind; custom?: string; town: string; phone: string; badges: Badges; notes: Partial<Record<BadgeKey, BadgeNote>>;
  refs?: { name: string; phone: string }[]; selfie?: string; idPhoto?: string; info?: IdInfo | null; police?: string; papers?: string; phoneOk?: boolean; phoneVia?: string;
};

function Proof({ src, label }: { src?: string; label: string }) {
  if (!src) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-xl border border-dashed border-line bg-bg p-2 text-center text-xs text-muted">
        {label}<br />Sample person: no photo in the demo
      </div>
    );
  }
  if (src.startsWith("data:application/pdf")) {
    return <div className="grid aspect-[4/3] place-items-center rounded-xl border border-line bg-bg text-sm font-bold">PDF: {label}</div>;
  }
  return (
    <figure className="m-0 grid gap-1">
      <img src={src} alt={label} className="aspect-[4/3] w-full rounded-xl border border-line bg-bg object-contain" />
      <figcaption className="text-xs text-muted">{label}</figcaption>
    </figure>
  );
}

function BadgeReview({ row, k }: { row: Row; k: BadgeKey }) {
  const setBadge = useWorklink((s) => s.setBadge);
  const adminName = useWorklink((s) => s.adminName);
  const [ticks, setTicks] = useState<boolean[]>(CHECKLIST[k].map(() => false));
  const [reason, setReason] = useState("");
  const [other, setOther] = useState("");
  const [ha, setHa] = useState<"" | "running" | "match">("");
  const allTicked = ticks.every(Boolean);
  const named = adminName.trim().length > 1;
  const why = reason === "other" ? other.trim() : reason;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{row.name}</h3>
          <p className="text-sm text-muted">{row.trade === "other" && row.custom ? row.custom : row.trade} · {row.town} · {row.phone}</p>
        </div>
        <Chip tone={k === "police" ? "navy" : "teal"}>{short(k)}</Chip>
      </div>

      {k === "basic" ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Proof src={row.idPhoto} label="ID photo" />
            <Proof src={row.selfie} label="Selfie with ID" />
          </div>
          <ul className="grid gap-1 rounded-xl bg-bg p-3 text-sm">
            <li>{row.phoneOk === false ? "✗ Phone not confirmed"
              : row.phoneVia === "whatsapp" ? "✓ Phone confirmed: they sent the code from this number on WhatsApp"
              : row.phoneVia === "email" ? "✓ Email confirmed by code. Phone not proven yet: check it on the video call"
              : "✓ Phone confirmed"}</li>
            {row.info ? (
              <>
                <li>✓ ID number ending {row.info.last4} is a valid SA ID number</li>
                <li>Born {row.info.dob} (age {row.info.age}) · {row.info.sex} · {row.info.citizen ? "SA citizen" : "Permanent resident"}</li>
                <li>{row.info.age >= 18 ? "✓ 18 or older" : "✗ Under 18"} · ✓ Not on the blocked ID list</li>
              </>
            ) : <li className="text-muted">Sample person: ID details not stored in the demo</li>}
          </ul>
        </>
      ) : null}

      {k === "id" ? (
        <div className="grid gap-2 rounded-xl bg-bg p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="plain" className="min-h-11" disabled={ha !== ""} onClick={() => { setHa("running"); window.setTimeout(() => setHa("match"), 1200); }}>
              {ha === "running" ? "Checking…" : "Run Home Affairs check"}
            </Button>
            {ha === "match" ? <b className="text-teal">✓ Match: name, ID number and birth date agree (simulated)</b> : null}
          </div>
          <p className="text-xs text-muted">In the real app this goes through a paid verification company, only with the person's written consent.</p>
          {row.refs?.length ? (
            <ul className="grid gap-1">{row.refs.map((r) => <li key={r.phone}>Reference: <b>{r.name}</b> · <a className="text-teal underline" href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a></li>)}</ul>
          ) : <p className="text-muted">Sample person: references not stored in the demo</p>}
        </div>
      ) : null}

      {k === "police" ? (
        <>
          <Proof src={row.police} label="Police clearance certificate" />
          <p className="rounded-xl bg-amber-soft px-3 py-2 text-xs">Special personal information under POPIA. Look at it here only. Never download, forward or share it.</p>
        </>
      ) : null}

      {k === "papers" ? (
        <>
          <p className="text-sm">Expect: <b>{papersFor(row.trade)}</b></p>
          <Proof src={row.papers} label="Trade papers" />
        </>
      ) : null}

      <fieldset className="grid gap-1">
        <legend className="mb-1 text-sm font-semibold">Before you approve, confirm:</legend>
        {CHECKLIST[k].map((item, i) => (
          <label key={item} className="flex min-h-11 items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-5 shrink-0 accent-teal"
              checked={ticks[i]}
              disabled={k === "id" && i === 0 && ha !== "match"}
              onChange={(e) => setTicks(ticks.map((v, j) => (j === i ? e.target.checked : v)))}
            />
            <span>{item}</span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-2 rounded-xl border border-line p-3">
        <label className="grid gap-1 text-sm font-semibold">
          <span>If not approved, why? (the person sees this)</span>
          <select className={fieldClass} value={reason} onChange={(e) => setReason(e.target.value)}>
            <option value="">Choose a reason</option>
            {REJECT_REASONS[k].map((r) => <option key={r}>{r}</option>)}
            <option value="other">Something else…</option>
          </select>
        </label>
        {reason === "other" ? <input className={fieldClass} value={other} maxLength={140} placeholder="Explain briefly" aria-label="Reason" onChange={(e) => setOther(e.target.value)} /> : null}
      </div>

      {!named ? <p className="text-sm text-amber">Type your name at the top first, so the record shows who checked.</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button disabled={!allTicked || !named} onClick={() => { setBadge(row.id, k, "ok", ""); toast(`${row.name}: ${short(k)} approved`); }}>Approve</Button>
        <Button variant="danger" disabled={!why || !named} onClick={() => { setBadge(row.id, k, "rejected", why); toast(`Sent back to ${row.name}: ${why}`); }}>Reject with reason</Button>
      </div>
    </Card>
  );
}

// Admin screen to check and approve tradespeople's badges, one item at a time.
export function BadgesView() {
  const data = useWorklink();
  const setAdminName = useWorklink((s) => s.setAdminName);
  const mt = data.myTrade;
  const rows: Row[] = [
    ...(mt.signedUp ? [{
      id: "me", name: mt.name, trade: mt.trade, custom: mt.custom, town: mt.town, phone: mt.phone, badges: mt.badges, notes: mt.badgeNotes,
      refs: mt.refs, selfie: mt.selfie, idPhoto: mt.idPhoto, info: mt.idInfo, police: mt.policeDoc, papers: mt.papersDoc, phoneOk: mt.phoneOk, phoneVia: mt.phoneVia,
    }] : []),
    ...data.trades.filter((tr) => !tr.banned).map((tr) => ({
      id: tr.id, name: tr.name, trade: tr.trade, custom: tr.custom, town: tr.town, phone: tr.phone, badges: tr.badges, notes: tr.badgeNotes ?? {},
    })),
  ];
  const keys = ["basic", "id", "police", "papers"] as const;
  const pending = rows.flatMap((r) => keys.filter((k) => r.badges[k] === "pending").map((k) => ({ r, k })));
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">Badges to check</h1>
      <p className="text-muted">Nothing is approved automatically. Look at each item, tick what you confirmed, then approve or send it back with a reason. Badges are free.</p>
      <Card>
        <label className="grid gap-1 text-sm font-semibold">
          <span>Your name (saved as "Checked by")</span>
          <input className={fieldClass} value={data.adminName} placeholder="e.g. Buti" onChange={(e) => setAdminName(e.target.value)} />
        </label>
      </Card>
      <p className="text-sm font-semibold">{pending.length} waiting</p>
      <div className="grid gap-3">
        {pending.length ? pending.map(({ r, k }) => <BadgeReview key={`${r.id}-${k}`} row={r} k={k} />)
          : <Card><p className="py-6 text-center text-muted">All caught up. No badges waiting.</p></Card>}
      </div>
      <h2 className="font-display text-2xl font-extrabold">Everyone on the list</h2>
      <div className="grid gap-2">
        {rows.map((r) => (
          <div key={r.id} className="grid gap-2 rounded-xl bg-card p-3 text-sm shadow-card">
            <span><b>{r.name}</b> <span className="text-muted">· {r.trade === "other" && r.custom ? r.custom : r.trade} · {r.town}</span></span>
            <span className="flex flex-wrap gap-1">
              {keys.map((k) => (
                <Chip key={k} tone={r.badges[k] === "ok" ? "teal" : r.badges[k] === "pending" ? "amber" : "neutral"}>
                  {r.badges[k] === "ok" ? "✓" : r.badges[k] === "pending" ? "…" : "–"} {short(k)}
                </Chip>
              ))}
            </span>
            {keys.filter((k) => r.notes[k]).map((k) => {
              const n = r.notes[k]!;
              return (
                <span key={k} className="text-xs text-muted">
                  {short(k)}: {n.result === "ok" ? "approved" : `sent back (${n.reason})`} by {n.by}, {when(n.at)}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </Page>
  );
}
