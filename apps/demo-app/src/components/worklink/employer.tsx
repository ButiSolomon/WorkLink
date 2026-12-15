import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CATS, JOB_TYPES, PLANS, QUALS, TOWNS, scamHits } from "@/lib/worklink/constants";
import { day, employerBy, isOpen } from "@/lib/worklink/format";
import { useWorklink, type JobInput } from "@/lib/worklink/store";
import type { JobType, Plan } from "@/lib/worklink/types";
import { Card, Chip, fieldClass, Field, Page, Stat } from "./bits";
import { useSheet } from "./sheet-context";

export function EmployerDash() {
  const data = useWorklink();
  const setMyEmployer = useWorklink((s) => s.setMyEmployer);
  const closeJob = useWorklink((s) => s.closeJob);
  const fillJob = useWorklink((s) => s.fillJob);
  const deleteJob = useWorklink((s) => s.deleteJob);
  const extendJob = useWorklink((s) => s.extendJob);
  const [armed, setArmed] = useState("");
  const sheet = useSheet();
  const employer = employerBy(data.employers, data.myEmployer);
  const mine = data.jobs.filter((j) => j.employerId === employer.id && j.status !== "deleted");
  const apps = data.apps.filter((a) => mine.some((j) => j.id === a.jobId) && a.status !== "withdrawn" && a.via !== "website");

  return (
    <>
      <section className="bg-navy text-on-navy">
        <div className="mx-auto grid max-w-3xl gap-3 px-4 py-5">
          <p className="text-xs font-bold tracking-widest text-teal-hi uppercase">Employer</p>
          <h1 className="font-display text-3xl font-extrabold">{employer.name}</h1>
          <div className="flex flex-wrap gap-2">
            <Chip tone={employer.verified ? "teal" : "amber"}>{employer.verified ? "Verified employer" : "Verification pending"}</Chip>
            <Chip tone="navy">{PLANS[employer.plan][0]}</Chip>
          </div>
          <label className="grid max-w-xs gap-1 text-sm font-semibold">
            <span>Demo company</span>
            <select className={fieldClass} value={data.myEmployer} onChange={(e) => setMyEmployer(e.target.value)}>
              {data.employers.map((item) => (
                <option key={item.id} value={item.id}>{item.name.replace(" (demo)", "")}</option>
              ))}
            </select>
          </label>
          <p className="text-sm text-on-navy/75">Switch company to see a dairy, a retailer, a skills centre, or a transporter that is not verified yet.</p>
        </div>
      </section>
      <Page>
        {!employer.verified ? (
          <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber">Seekers see a warning on your live jobs until an admin verifies the company.</p>
        ) : null}
        <div className="grid grid-cols-3 gap-2">
          <Stat n={mine.filter(isOpen).length} label="Live jobs" />
          <Stat n={apps.length} label="Applicants" />
          <Stat n={apps.filter((a) => a.status === "submitted").length} label="New" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-extrabold">Your jobs</h2>
          <Button size="sm" onClick={() => sheet.go("post")}>Post a job</Button>
        </div>
        <div className="grid gap-3">
          {mine.length ? mine.map((job) => {
            const count = data.apps.filter((a) => a.jobId === job.id && a.status !== "withdrawn" && a.via !== "website").length;
            const label = job.status === "published"
              ? (isOpen(job) ? ["Live", "teal"] as const : ["Closed", "neutral"] as const)
              : job.status === "pending_review" ? ["Waiting for approval", "amber"] as const
              : job.status === "rejected" ? ["Not approved", "danger"] as const
              : job.status === "removed" ? ["Removed by Lekwa WorkLink", "danger"] as const
              : job.status === "filled" ? ["Filled", "teal"] as const
              : ["Closed", "neutral"] as const;
            const expired = job.status === "published" && !isOpen(job);
            return (
              <Card key={job.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold">{job.title}</h3>
                    <p className="text-sm text-muted">{job.town} · closes {job.closing}</p>
                  </div>
                  <Chip tone={label[1]}>{label[0]}</Chip>
                </div>
                {job.applyUrl ? (
                  <p className="rounded-xl bg-bg px-3 py-2 text-sm">
                    <b>{count}</b> applied with a WorkLink CV (you can shortlist them here) · <b>{job.extClicks ?? 0}</b> went to your website
                  </p>
                ) : null}
                {expired ? <p className="text-sm text-muted">The closing date has passed, so job seekers no longer see it.</p> : null}
                {job.rejectReason ? <p className="text-sm text-danger">Reason: {job.rejectReason}</p> : null}
                {scamHits(`${job.title} ${job.desc} ${job.reqs}`).length ? (
                  <p className="text-sm text-amber">Scam-like wording: {scamHits(`${job.title} ${job.desc} ${job.reqs}`).join(", ")}</p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={!count} onClick={() => sheet.openApplicants(job.id)}>
                    {count} applicant{count === 1 ? "" : "s"}
                  </Button>
                  {job.status === "published" && isOpen(job) ? (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => { fillJob(job.id); toast("Marked as filled. It no longer shows to job seekers."); }}>Mark as filled</Button>
                      <Button variant="plain" size="sm" onClick={() => { closeJob(job.id); toast("Job closed. No new applications."); }}>Close early</Button>
                    </>
                  ) : null}
                  {expired || job.status === "closed" ? (
                    <Button variant="plain" size="sm" onClick={() => { extendJob(job.id, 14); toast("Open again for 14 more days."); }}>Reopen for 14 days</Button>
                  ) : null}
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      if (armed !== job.id) {
                        setArmed(job.id);
                        window.setTimeout(() => setArmed(""), 4000);
                        return;
                      }
                      deleteJob(job.id);
                      setArmed("");
                      toast("Job deleted.");
                    }}
                  >
                    {armed === job.id ? "Tap again to delete" : "Delete"}
                  </Button>
                </div>
              </Card>
            );
          }) : <Card><p className="py-6 text-center text-muted">No jobs yet. Post your first job.</p></Card>}
        </div>
      </Page>
    </>
  );
}

export function PostJob() {
  const postJob = useWorklink((s) => s.postJob);
  const sheet = useSheet();
  const [text, setText] = useState({ title: "", desc: "", reqs: "" });
  const [how, setHow] = useState<"worklink" | "site">("worklink");
  const [url, setUrl] = useState("");
  const hits = scamHits(`${text.title} ${text.desc} ${text.reqs}`);

  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">Post a job</h1>
      <p className="text-muted">Our team checks every job before it goes live, usually within a day. Seekers are never charged.</p>
      <form
        className="grid gap-3 rounded-2xl bg-card p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const input: JobInput = {
            title: String(fd.get("title") ?? ""),
            town: String(fd.get("town") ?? TOWNS[0]),
            type: String(fd.get("type") ?? "full_time") as JobType,
            category: String(fd.get("cat") ?? CATS[0]),
            qual: String(fd.get("qual") ?? QUALS[0]),
            salaryMin: Number(fd.get("min") ?? 0) || 0,
            salaryMax: Number(fd.get("max") ?? 0) || 0,
            closing: String(fd.get("close") ?? ""),
            desc: String(fd.get("desc") ?? ""),
            reqs: String(fd.get("reqs") ?? ""),
            applyUrl: how === "site" ? url.trim() : "",
            tier: (fd.get("tier") === "featured" ? "featured" : "starter"),
          };
          const result = postJob(input);
          if (result === "salary") {
            toast("Salary 'to' must be more than 'from'.");
            return;
          }
          toast("Submitted. Switch to Admin to approve it.");
          sheet.go("dash");
        }}
      >
        <Field label="Job title">
          <input className={fieldClass} name="title" required minLength={3} maxLength={120} placeholder="e.g. Forklift Operator" value={text.title} onChange={(e) => setText({ ...text, title: e.target.value })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Town">
            <select className={fieldClass} name="town">{TOWNS.map((town) => <option key={town}>{town}</option>)}</select>
          </Field>
          <Field label="Job type">
            <select className={fieldClass} name="type">
              {JOB_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll("_", " ")}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category">
            <select className={fieldClass} name="cat">{CATS.map((cat) => <option key={cat}>{cat}</option>)}</select>
          </Field>
          <Field label="Minimum qualification">
            <select className={fieldClass} name="qual">{QUALS.map((q) => <option key={q}>{q}</option>)}</select>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Salary from (R per month)"><input className={fieldClass} name="min" type="number" min={0} inputMode="numeric" placeholder="4500" /></Field>
          <Field label="Salary to (R per month)"><input className={fieldClass} name="max" type="number" min={0} inputMode="numeric" placeholder="5500" /></Field>
        </div>
        <Field label="Closing date"><input className={fieldClass} name="close" type="date" min={day(1)} defaultValue={day(14)} required /></Field>
        <Field label="Job description">
          <textarea className={`${fieldClass} min-h-24`} name="desc" required placeholder="What will the person do? Where and when?" value={text.desc} onChange={(e) => setText({ ...text, desc: e.target.value })} />
        </Field>
        <Field label="Requirements">
          <textarea className={`${fieldClass} min-h-20`} name="reqs" placeholder="Licence, experience, languages…" value={text.reqs} onChange={(e) => setText({ ...text, reqs: e.target.value })} />
        </Field>
        <fieldset className="grid gap-2 rounded-xl border border-line p-3">
          <legend className="px-1 text-sm font-semibold">How should people apply?</legend>
          <label className="flex min-h-11 items-start gap-3 text-sm font-normal">
            <input type="radio" name="how" checked={how === "worklink"} onChange={() => setHow("worklink")} className="mt-0.5 size-5 accent-teal" />
            <span><b>On Lekwa WorkLink</b> (recommended). Applicants arrive with a CV you can shortlist, message and track here.</span>
          </label>
          <label className="flex min-h-11 items-start gap-3 text-sm font-normal">
            <input type="radio" name="how" checked={how === "site"} onChange={() => setHow("site")} className="mt-0.5 size-5 accent-teal" />
            <span><b>Also on our own website.</b> Seekers can still send their WorkLink CV, and we count how many go to your website.</span>
          </label>
          {how === "site" ? (
            <Field label="Link to the job on your website">
              <input className={fieldClass} name="url" type="url" required inputMode="url" pattern="https://.*" placeholder="https://yourcompany.co.za/careers" value={url} onChange={(e) => setUrl(e.target.value)} />
            </Field>
          ) : null}
        </fieldset>
        {hits.length ? (
          <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber">
            These words often appear in scams: {hits.join(", ")}. If the job is honest you can still submit. Admin will read it. Never ask seekers for money.
          </p>
        ) : null}
        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm font-semibold">Ad type</legend>
          <label className="flex min-h-11 items-center gap-3 text-sm font-normal"><input type="radio" name="tier" value="starter" defaultChecked className="size-5 accent-teal" /> Starter ad · R149</label>
          <label className="flex min-h-11 items-center gap-3 text-sm font-normal"><input type="radio" name="tier" value="featured" className="size-5 accent-teal" /> Featured ad · R249 (top of search, in job alerts)</label>
        </fieldset>
        <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber">Demo: no payment is taken.</p>
        <Button type="submit">Submit for approval</Button>
      </form>
    </Page>
  );
}

export function CompanyView() {
  const data = useWorklink();
  const updateCompany = useWorklink((s) => s.updateCompany);
  const setPlan = useWorklink((s) => s.setPlan);
  const employer = employerBy(data.employers, data.myEmployer);
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">Company profile</h1>
      <form
        className="grid gap-3 rounded-2xl bg-card p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          updateCompany({
            name: String(fd.get("name") ?? "").trim(),
            industry: String(fd.get("industry") ?? "").trim(),
            town: String(fd.get("town") ?? employer.town),
          });
          toast("Company saved");
        }}
      >
        <Field label="Company name"><input className={fieldClass} name="name" defaultValue={employer.name} required /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Industry"><input className={fieldClass} name="industry" defaultValue={employer.industry} /></Field>
          <Field label="Town">
            <select className={fieldClass} name="town" defaultValue={employer.town}>
              {TOWNS.map((town) => <option key={town}>{town}</option>)}
            </select>
          </Field>
        </div>
        <Button type="submit">Save</Button>
      </form>
      <Card>
        <h2 className="font-display text-xl font-extrabold">Plan</h2>
        {(Object.keys(PLANS) as Plan[]).map((plan) => (
          <label key={plan} className="flex min-h-11 items-center gap-3 text-sm font-normal">
            <input type="radio" name="plan" className="size-5 accent-teal" checked={employer.plan === plan} onChange={() => { setPlan(plan); toast(`Plan changed to ${PLANS[plan][0]}`); }} />
            <span><strong>{PLANS[plan][0]}</strong> · {PLANS[plan][1]}</span>
          </label>
        ))}
        <p className="text-sm text-muted">Card and EFT payments will be added before launch. Job seekers pay nothing.</p>
      </Card>
    </Page>
  );
}
