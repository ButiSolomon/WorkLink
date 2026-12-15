import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TOWNS, TRADE_KINDS } from "@/lib/worklink/constants";
import { employerBy, closesText, isOpen, matchesAlerts, salaryText, when } from "@/lib/worklink/format";
import { t, type Key } from "@/lib/worklink/i18n";
import { waLink } from "@/lib/worklink/local";
import { hiredBy, useWorklink } from "@/lib/worklink/store";
import type { FlagKind, FlagReason, Job, NeedWhen, TradeKind } from "@/lib/worklink/types";
import { Chip, fieldClass, Field, WhatsAppIcon } from "./bits";
import { PhotoGrid, StarPicker, StarRow, VoicePlayer } from "./media";
import { useSheet } from "./sheet-context";
import { BadgeChips, SafetyTips } from "./badges";
import { myTradeRow, tradeName, workName } from "./trades";

function Head({ title, subtitle }: { title: string; subtitle?: string }) {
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

export function TradeSheet({ id }: { id: string }) {
  const data = useWorklink();
  const addReview = useWorklink((s) => s.addReview);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const row = id === "me" ? myTradeRow(data.myTrade) : data.trades.find((tr) => tr.id === id);
  const [starsN, setStars] = useState(0);
  const [text, setText] = useState("");
  if (!row) return null;
  const mine = id === "me";
  const hello = `Hi ${row.name}, I found you on Lekwa WorkLink. I need a ${workName(lang, row).toLowerCase()} in ${row.town}.`;
  return (
    <div className="grid gap-4">
      <Head title={row.name} subtitle={`${workName(lang, row)} · ${row.town} · ${t(lang, "yearsN", { n: row.years })}`} />
      {row.hidden ? <p className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">{t(lang, "hiddenReported")}</p> : null}
      <BadgeChips badges={row.badges} full />
      <StarRow reviews={row.reviews} />
      <p>{row.about}</p>
      <div className="grid gap-2">
        <h3 className="font-display text-lg font-semibold">{t(lang, "voiceTitle")}</h3>
        <VoicePlayer src={mine ? data.myTrade.voice || undefined : undefined} text={row.voiceText} length={mine ? data.myTrade.voiceSecs : undefined} />
        {row.voiceText ? <p className="text-sm text-muted italic">"{row.voiceText}"</p> : null}
      </div>
      {row.photos.length ? (
        <div className="grid gap-2">
          <h3 className="font-display text-lg font-semibold">{t(lang, "photosTitle")}</h3>
          <PhotoGrid photos={row.photos} kind={row.trade} />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <a className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wa px-4 font-semibold text-on-wa" href={waLink(row.phone, hello)} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon /> {t(lang, "waAsk")}
        </a>
        <a className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 font-semibold" href={`tel:${row.phone.replace(/\s/g, "")}`}>{t(lang, "call")}</a>
        <Button variant="ghost" onClick={() => sheet.openNeed(row.trade)}>{t(lang, "needPost")}</Button>
      </div>
      <a
        className="inline-flex min-h-11 items-center gap-2 justify-self-start rounded-xl border border-wa px-4 text-sm font-semibold text-wa"
        href={`https://wa.me/?text=${encodeURIComponent(`I'm hiring ${row.name} (${workName(lang, row)}, ${row.town}, phone ${row.phone}) through Lekwa WorkLink.`)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsAppIcon className="size-4" /> {t(lang, "shareFamily")}
      </a>
      <SafetyTips />
      <section className="grid gap-3">
        <h3 className="font-display text-lg font-semibold">{t(lang, "reviews")} ({row.reviews.length})</h3>
        {row.reviews.map((r) => (
          <div key={r.id} className="grid gap-1 rounded-xl border border-line p-3">
            <p className="text-sm"><span aria-label={`${r.stars} / 5`}>{"★".repeat(r.stars)}<span className="text-line">{"★".repeat(5 - r.stars)}</span></span> <b>{r.by}</b> <span className="text-muted">· {when(r.at)}</span></p>
            {r.text ? <p className="text-sm">{r.text}</p> : null}
          </div>
        ))}
        {!row.reviews.length ? <p className="text-sm text-muted">{t(lang, "noReviews")}</p> : null}
      </section>
      {!mine && data.role !== "worker" && !hiredBy(data.needs, row.id) ? (
        <p className="rounded-xl bg-bg px-3 py-2 text-sm text-muted">{t(lang, "reviewHiredOnly", { n: row.name.split(" ")[0] ?? row.name })}</p>
      ) : null}
      {!mine && data.role !== "worker" && hiredBy(data.needs, row.id) ? (
        <form
          className="grid gap-3 rounded-2xl bg-bg p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!starsN) return;
            addReview(row.id, starsN, text);
            setStars(0);
            setText("");
            toast(t(lang, "reviewThanks"));
          }}
        >
          <h3 className="font-display text-lg font-semibold">{t(lang, "writeReview")}</h3>
          <p className="text-xs text-muted">{t(lang, "reviewRule")}</p>
          <div className="grid gap-1 text-sm font-semibold">
            <span>{t(lang, "reviewStars")}</span>
            <StarPicker value={starsN} onChange={setStars} />
          </div>
          <Field label={t(lang, "reviewText")}>
            <textarea className={`${fieldClass} min-h-20`} maxLength={300} placeholder={t(lang, "reviewPh")} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <div><Button type="submit" disabled={!starsN}>{t(lang, "reviewSend")}</Button></div>
        </form>
      ) : null}
      {!mine ? (
        <div>
          <Button variant="danger" size="sm" onClick={() => sheet.openFlag("trade", row.id, `${row.name}, ${workName(lang, row)}, ${row.town}`)}>
            {t(lang, "reportScam")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

const WHENS: NeedWhen[] = ["today", "week", "flexible"];

export function NeedSheet({ trade }: { trade?: TradeKind }) {
  const [kind, setKind] = useState<TradeKind>(trade ?? "plumber");
  const me = useWorklink((s) => s.me);
  const lang = useWorklink((s) => s.prefs.lang);
  const postNeed = useWorklink((s) => s.postNeed);
  const sheet = useSheet();
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const id = postNeed({
          kind,
          custom: String(fd.get("custom") ?? ""),
          town: String(fd.get("town")),
          when: String(fd.get("when") ?? "week") as NeedWhen,
          details: String(fd.get("details") ?? ""),
          name: String(fd.get("name") ?? ""),
          phone: String(fd.get("phone") ?? ""),
        });
        sheet.close();
        toast(t(lang, "needSent"));
        // Demo only: pretend nearby tradespeople reply a few seconds later.
        window.setTimeout(() => {
          const n = useWorklink.getState().addDemoQuotes(id);
          if (n) toast(t(lang, "quotesIn", { n }));
        }, 3500);
      }}
    >
      <Head title={t(lang, "needTitle")} />
      <p className="text-sm text-muted">{t(lang, "needHelp")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t(lang, "needKind")}>
          <select className={fieldClass} name="kind" value={kind} onChange={(e) => setKind(e.target.value as TradeKind)}>
            {TRADE_KINDS.map((k) => <option key={k} value={k}>{tradeName(lang, k)}</option>)}
          </select>
        </Field>
        <Field label={t(lang, "areas")}>
          <select className={fieldClass} name="town" defaultValue={me.town}>
            {TOWNS.map((town) => <option key={town}>{town}</option>)}
          </select>
        </Field>
      </div>
      {kind === "other" ? (
        <Field label={t(lang, "needKind")}><input className={fieldClass} name="custom" required maxLength={40} placeholder={t(lang, "otherNeedPh")} /></Field>
      ) : null}
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">{t(lang, "needWhen")}</legend>
        <div className="flex flex-wrap gap-2">
          {WHENS.map((w, i) => (
            <label key={w} className="pick inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-3 text-sm">
              <input type="radio" name="when" value={w} defaultChecked={i === 0} className="size-4 accent-teal" />
              {t(lang, `when_${w}` as Key)}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label={t(lang, "needDetails")}>
        <textarea className={`${fieldClass} min-h-24`} name="details" required maxLength={400} placeholder={t(lang, "needDetailsPh")} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t(lang, "needName")}><input className={fieldClass} name="name" defaultValue={me.name} required /></Field>
        <Field label={t(lang, "needPhone")}><input className={fieldClass} name="phone" inputMode="tel" defaultValue={me.phone} required /></Field>
      </div>
      <label className="flex min-h-11 items-start gap-3 text-sm font-normal">
        <input type="checkbox" className="mt-0.5 size-5 accent-teal" required defaultChecked />
        <span>{t(lang, "needShare")}</span>
      </label>
      <p className="text-sm text-muted">{t(lang, "payDirect")}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{t(lang, "needPost")}</Button>
        <Button variant="plain" onClick={sheet.close}>{t(lang, "cancel")}</Button>
      </div>
    </form>
  );
}

const FLAG_REASONS: FlagReason[] = ["deposit", "fake", "unsafe", "other"];

export function FlagSheet({ target, refId, label }: { target: FlagKind; refId: string; label: string }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const flag = useWorklink((s) => s.flag);
  const sheet = useSheet();
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const who = target === "general" ? String(fd.get("who") ?? "").trim() || "Not given" : label;
        flag(target, refId, who, String(fd.get("reason") ?? "other") as FlagReason, String(fd.get("details") ?? ""));
        sheet.close();
        toast(t(lang, "flagThanks"));
      }}
    >
      <Head title={t(lang, "flagTitle")} subtitle={target === "general" ? undefined : label} />
      <p className="text-sm text-muted">{t(lang, "reportScamHelp")}</p>
      {target === "general" ? (
        <Field label={t(lang, "flagWho")}><input className={fieldClass} name="who" placeholder={t(lang, "flagWhoPh")} /></Field>
      ) : null}
      <fieldset className="grid gap-2">
        <legend className="mb-1 font-semibold">{t(lang, "reportWhat")}</legend>
        {FLAG_REASONS.map((key, i) => (
          <label key={key} className="flex min-h-11 items-start gap-3 text-sm font-normal">
            <input type="radio" name="reason" value={key} defaultChecked={i === 0} className="mt-0.5 size-5 accent-teal" />
            <span>{t(lang, `flag_${key}` as Key)}</span>
          </label>
        ))}
      </fieldset>
      <Field label={t(lang, "reportMore")}>
        <textarea className={`${fieldClass} min-h-24`} name="details" placeholder={t(lang, "reportPh")} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="danger">{t(lang, "reportSend")}</Button>
        <Button variant="plain" onClick={sheet.close}>{t(lang, "cancel")}</Button>
      </div>
    </form>
  );
}

type Bubble = { me: boolean; text: string; at: string };

function clock() {
  return new Date().toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
}

// A pretend WhatsApp chat showing how alerts and "reply APPLY" would work.
export function WaSheet({ jobId }: { jobId?: string }) {
  const data = useWorklink();
  const apply = useWorklink((s) => s.apply);
  const setConsent = useWorklink((s) => s.setConsent);
  const lang = data.prefs.lang;
  const on = data.me.consents.whatsapp;
  const end = useRef<HTMLDivElement>(null);

  const appliedTo = (id: string) => data.apps.some((a) => a.jobId === id && a.applicantId === "me" && a.status !== "withdrawn" && a.via !== "website");
  const [jobs] = useState<Job[]>(() => {
    if (jobId) return data.jobs.filter((j) => j.id === jobId);
    return data.jobs.filter((j) => isOpen(j) && matchesAlerts(j, data.alerts) && !appliedTo(j.id)).slice(0, 4);
  });
  const first = data.me.name.split(" ")[0] ?? data.me.name;

  const opening = (): Bubble[] => {
    if (jobId && jobs[0]) {
      const job = jobs[0];
      const company = employerBy(data.employers, job.employerId).name;
      return [{
        me: false,
        at: clock(),
        text: `${t(lang, "waJobIntro", { title: job.title, company, town: job.town, pay: salaryText(lang, job), close: closesText(lang, job.closing) })}\n\n${t(lang, "neverTitle")}\n${t(lang, "waJobFoot")}`,
      }];
    }
    if (!jobs.length) return [{ me: false, at: clock(), text: t(lang, "waNoJobs") }];
    const lines = jobs.map((j, i) => `${i + 1}. ${j.title}, ${j.town} (${salaryText(lang, j)})`).join("\n");
    return [{ me: false, at: clock(), text: `${t(lang, "waAlertIntro", { n: first, count: jobs.length })}\n\n${lines}\n\n${t(lang, "waAlertFoot")}` }];
  };
  const [chat, setChat] = useState<Bubble[]>(opening);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [chat]);

  function reply(word: string, job?: Job) {
    const mine: Bubble = { me: true, text: word, at: clock() };
    if (word === "STOP") {
      setConsent("whatsapp", false);
      setStopped(true);
      setChat((c) => [...c, mine, { me: false, text: t(lang, "waStopped"), at: clock() }]);
      return;
    }
    if (!job) return;
    const company = employerBy(data.employers, job.employerId).name;
    const already = appliedTo(job.id);
    if (!already) apply(job.id, "Applied by replying on WhatsApp.");
    setChat((c) => [
      ...c,
      mine,
      { me: false, text: already ? t(lang, "waAlready", { title: job.title }) : t(lang, "waApplied", { company, title: job.title }), at: clock() },
    ]);
  }

  return (
    <div className="grid gap-4">
      <Head title={t(lang, "waChatTitle")} />
      {!on && !stopped ? (
        <div className="grid gap-2 rounded-2xl bg-amber-soft p-3 text-sm">
          <p>{t(lang, "waAlertsHelp")}</p>
          <div>
            <Button variant="wa" onClick={() => { setConsent("whatsapp", true); toast(t(lang, "choiceOn")); }}>
              <WhatsAppIcon /> {t(lang, "waTurnOn")}
            </Button>
          </div>
        </div>
      ) : null}
      <div className="wa-chat" aria-live="polite">
        {chat.map((b, i) => (
          <div key={i} className={b.me ? "wa-bubble me" : "wa-bubble"}>
            {!b.me ? <b className="block text-xs text-teal">Lekwa WorkLink</b> : null}
            {b.text}
            <small>{b.at}</small>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t(lang, "waYou")}>
        {jobId && jobs[0] ? (
          <Button variant="wa" size="sm" className="min-h-11" disabled={!on || stopped} onClick={() => reply("APPLY", jobs[0])}>APPLY</Button>
        ) : jobs.map((job, i) => (
          <Button key={job.id} variant="wa" size="sm" className="min-h-11" disabled={!on || stopped} onClick={() => reply(`APPLY ${i + 1}`, job)}>APPLY {i + 1}</Button>
        ))}
        <Button variant="plain" size="sm" className="min-h-11" disabled={!on || stopped} onClick={() => reply("STOP")}>STOP</Button>
      </div>
      <p className="text-xs text-muted">{t(lang, "waChatNote")}</p>
      {jobId ? null : <Chip tone="teal">{t(lang, "alertsTitle")}: {[...data.alerts.towns, ...data.alerts.cats].join(", ") || "—"}</Chip>}
    </div>
  );
}

export function CourseSheet({ id }: { id: string }) {
  const data = useWorklink();
  const applyCourse = useWorklink((s) => s.applyCourse);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const course = data.courses.find((c) => c.id === id);
  const [text, setText] = useState("");
  const [share, setShare] = useState(data.me.consents.share);
  if (!course) return null;
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!share) return;
        applyCourse(id, text);
        sheet.close();
        toast(t(lang, "courseApplied"));
      }}
    >
      <Head title={t(lang, "applyCourseTitle", { t: course.title })} subtitle={`${course.provider} · ${course.town}`} />
      <p className="text-sm text-muted">{t(lang, "applyCourseHelp", { p: course.provider })}</p>
      <p className="rounded-xl bg-bg p-3 text-sm"><b>{t(lang, "needs")}:</b> {course.reqs}</p>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-bg p-3">
        <div>
          <h3 className="font-display text-lg font-semibold">{t(lang, "yourCv")}</h3>
          <p className="text-sm text-muted">{data.me.name} · {data.me.qual}</p>
        </div>
        <Button variant="link" onClick={() => sheet.go("cv")}>{t(lang, "editCv")}</Button>
      </div>
      <Field label={t(lang, "motivation")}>
        <textarea className={`${fieldClass} min-h-24`} maxLength={500} placeholder={t(lang, "motivationPh")} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <label className="flex min-h-11 items-start gap-3 text-sm font-normal">
        <input type="checkbox" className="mt-0.5 size-5 accent-teal" checked={share} onChange={(e) => setShare(e.target.checked)} required />
        <span>{t(lang, "shareOk")}</span>
      </label>
      <p className="rounded-xl bg-amber-soft px-3 py-2 text-sm">{t(lang, "learnNever")}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{t(lang, "send")}</Button>
        <Button variant="plain" onClick={sheet.close}>{t(lang, "cancel")}</Button>
      </div>
    </form>
  );
}
