import { Bookmark, GraduationCap, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { closesText, daysLeft, isOpen } from "@/lib/worklink/format";
import { t } from "@/lib/worklink/i18n";
import { useWorklink } from "@/lib/worklink/store";
import type { Course } from "@/lib/worklink/types";
import { AreaChips, Card, Chip, copyText, JobCard, Page, WhatsAppIcon } from "./bits";
import { useSheet } from "./sheet-context";

type Filter = "all" | "learnership" | "internship" | "skills" | "short";
const FILTERS: [Filter, "learnAll" | "learnLearnerships" | "learnIntern" | "learnSkills" | "learnShort"][] = [
  ["all", "learnAll"],
  ["learnership", "learnLearnerships"],
  ["internship", "learnIntern"],
  ["skills", "learnSkills"],
  ["short", "learnShort"],
];

// Learnerships, internships and free courses for young people, in one place.
export function LearnView() {
  const data = useWorklink();
  const lang = data.prefs.lang;
  const [town, setTown] = useState("");
  const [kind, setKind] = useState<Filter>("all");

  const jobs = data.jobs
    .filter((j) => isOpen(j) && (j.type === "learnership" || j.type === "internship"))
    .filter((j) => (kind === "all" ? true : kind === j.type))
    .filter((j) => !town || j.town === town);
  const courses = data.courses
    .filter((c) => daysLeft(c.closing) >= 0)
    .filter((c) => (kind === "all" ? true : kind === c.kind))
    .filter((c) => !town || c.town === town)
    .sort((a, b) => a.closing.localeCompare(b.closing));
  const mine = data.courses.filter((c) => data.interested.includes(c.id));

  return (
    <>
      <section className="bg-navy text-on-navy">
        <div className="mx-auto grid max-w-3xl gap-2 px-4 pt-4 pb-6">
          <p className="text-xs font-bold tracking-widest text-teal-hi uppercase">Standerton · Lekwa · Mpumalanga</p>
          <h1 className="font-display text-3xl font-extrabold">{t(lang, "learnTitle")}</h1>
          <p className="text-on-navy/80">{t(lang, "learnSub")}</p>
        </div>
      </section>
      <Page>
        <details className="rounded-2xl bg-card p-4 shadow-card">
          <summary className="flex min-h-11 items-center gap-2 font-display text-lg font-semibold">
            <GraduationCap className="size-5 text-teal" aria-hidden="true" /> {t(lang, "learnWhat")}
          </summary>
          <p className="mt-2 text-sm">{t(lang, "learnWhatBody")}</p>
        </details>
        <p className="rounded-2xl bg-amber-soft p-3 text-sm text-fg" role="note">
          <strong className="text-amber">{t(lang, "neverTitle")}</strong> {t(lang, "learnNever")}
        </p>
        <AreaChips value={town} onChange={setTown} />
        <div className="scroll-x" role="group">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={kind === key}
              onClick={() => setKind(key)}
              className={kind === key
                ? "min-h-11 shrink-0 rounded-full border border-teal bg-teal-soft px-3 text-sm font-semibold text-teal"
                : "min-h-11 shrink-0 rounded-full border border-line bg-card px-3 text-sm font-semibold text-fg"}
            >
              {t(lang, label)}
            </button>
          ))}
        </div>
        {mine.length ? (
          <Card className="border border-teal">
            <h2 className="font-display text-lg font-semibold">{t(lang, "savedCourse")} ({mine.length})</h2>
            <ul className="grid gap-1 text-sm">
              {mine.map((c) => <li key={c.id}>{c.title} · <span className="text-muted">{closesText(lang, c.closing)}</span></li>)}
            </ul>
          </Card>
        ) : null}
        <div className="grid gap-3 md:grid-cols-2">
          {courses.map((c) => <CourseCard key={c.id} course={c} />)}
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
        {!courses.length && !jobs.length ? <Card><p className="py-6 text-center text-muted">{t(lang, "learnEmpty")}</p></Card> : null}
      </Page>
    </>
  );
}

function CourseCard({ course }: { course: Course }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const saved = useWorklink((s) => s.interested.includes(course.id));
  const applied = useWorklink((s) => s.courseApps.some((a) => a.courseId === course.id && a.status !== "withdrawn"));
  const toggleInterest = useWorklink((s) => s.toggleInterest);
  const sheet = useSheet();
  const [sharing, setSharing] = useState(false);
  const soon = daysLeft(course.closing) <= 7;
  const share = `${course.title} (${course.provider}), ${course.town}. ${course.stipend ? `R${course.stipend} stipend a month. ` : ""}Free to apply. ${closesText("en", course.closing)}. Who can apply: ${course.reqs} Apply free on Lekwa WorkLink.`;
  return (
    <Card className={course.kind === "learnership" ? "border-l-4 border-l-teal" : ""}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{course.title}</h3>
          <p className="text-sm text-muted">{course.provider} · {course.town}</p>
        </div>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? t(lang, "savedCourse") : t(lang, "saveCourse")}
          className={saved ? "grid size-11 shrink-0 place-items-center rounded-xl bg-teal-soft text-teal" : "grid size-11 shrink-0 place-items-center rounded-xl border border-line text-muted"}
          onClick={() => toast(t(lang, toggleInterest(course.id) ? "interestToast" : "interestOff"))}
        >
          <Bookmark className={saved ? "size-5 fill-current" : "size-5"} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip tone="teal">{t(lang, "free")}</Chip>
        {course.stipend ? <Chip tone="teal">{t(lang, "stipend", { n: course.stipend.toLocaleString("en-ZA") })}</Chip> : null}
        <Chip>{course.months > 1 ? t(lang, "months", { n: course.months }) : t(lang, "oneMonth")}</Chip>
        {course.accredited ? <Chip>{t(lang, "accredited", { nqf: course.nqf })}</Chip> : null}
        <Chip tone={soon ? "amber" : "neutral"}>{closesText(lang, course.closing)}</Chip>
        {applied ? <Chip tone="navy">✓ {t(lang, "appliedCourse")}</Chip> : null}
      </div>
      <p className="text-sm">{course.about}</p>
      <p className="text-sm"><b>{t(lang, "needs")}:</b> {course.reqs}</p>
      <div className="flex flex-wrap gap-2">
        {applied ? (
          <Button variant="ghost" onClick={() => sheet.go("apps")}>✓ {t(lang, "appliedCourse")}</Button>
        ) : (
          <Button onClick={() => sheet.openCourse(course.id)}>{t(lang, "applyCourse")}</Button>
        )}
        <Button variant="plain" aria-expanded={sharing} onClick={() => setSharing(!sharing)}>
          <Share2 className="size-4" aria-hidden="true" /> {t(lang, "shareCourse")}
        </Button>
      </div>
      {sharing ? (
        <div className="grid gap-2 rounded-xl bg-bg p-3">
          <p className="text-sm text-muted">{t(lang, "shareCourseHelp")}</p>
          <div className="flex flex-wrap gap-2">
            <a className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wa px-4 font-semibold text-on-wa" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> WhatsApp
            </a>
            <Button variant="plain" onClick={() => void copyText(share).then((ok) => toast(t(lang, ok ? "copied" : "copyFail")))}>{t(lang, "copyLink")}</Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
