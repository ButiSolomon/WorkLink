import { MessageCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TOWNS, TRADE_KINDS } from "@/lib/worklink/constants";
import { when } from "@/lib/worklink/format";
import { t, type Key } from "@/lib/worklink/i18n";
import { canShow, needsFor, needsPolice, papersFor, sortTrades, waLink } from "@/lib/worklink/local";
import { useWorklink } from "@/lib/worklink/store";
import type { Lang, MyTrade, Need, Trade, TradeKind } from "@/lib/worklink/types";
import { AreaChips, Card, Chip, fieldClass, Field, Page, WhatsAppIcon } from "./bits";
import { BADGE_KEYS, BadgeChips, BadgeGuide, badgeLabel, SafetyTips } from "./badges";
import { PhotoGrid, PhotoUploader, StarRow, VoicePlayer, VoiceRecorder } from "./media";
import { readProof, UploadButton } from "./signup";
import { useSheet } from "./sheet-context";

export function tradeName(lang: Lang, kind: TradeKind) {
  return t(lang, `trade_${kind}` as Key);
}

// The work a person or request is about, using their own words for "Other".
export function workName(lang: Lang, item: { trade?: TradeKind; kind?: TradeKind; custom?: string }) {
  const kind = (item.trade ?? item.kind)!;
  return kind === "other" && item.custom ? item.custom : tradeName(lang, kind);
}

// The tradesperson using this phone, shaped like a list entry.
export function myTradeRow(mine: MyTrade): Trade {
  return {
    id: "me",
    name: mine.name,
    trade: mine.trade,
    town: mine.town,
    phone: mine.phone,
    about: mine.about,
    years: mine.years,
    plan: "listed",
    badges: mine.badges,
    custom: mine.custom,
    photos: mine.photos,
    voiceText: "",
    reviews: [],
  };
}

export function HireBoard() {
  const data = useWorklink();
  const setRole = useWorklink((s) => s.setRole);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const [q, setQ] = useState("");
  const [town, setTown] = useState("");
  const [kind, setKind] = useState<"" | TradeKind>("");

  const list = useMemo(() => {
    const mine = data.myTrade.plan === "none" ? null : myTradeRow(data.myTrade);
    // Only people whose checks allow it: basic badge done, not reported, police cleared for home work.
    let rows = (mine ? [mine, ...data.trades] : [...data.trades]).filter(canShow);
    const query = q.trim().toLowerCase();
    if (query) {
      rows = rows.filter((row) => `${row.name} ${row.trade} ${workName(lang, row)} ${row.about}`.toLowerCase().includes(query));
    }
    if (town) rows = rows.filter((row) => row.town === town);
    if (kind) rows = rows.filter((row) => row.trade === kind);
    return sortTrades(rows, data.me.town);
  }, [data.me.town, data.myTrade, data.trades, kind, lang, q, town]);

  return (
    <>
      <Card className="border border-teal">
        <h2 className="font-display text-xl font-extrabold">{t(lang, "needTitle")}</h2>
        <p className="text-sm text-muted">{t(lang, "needHelp")}</p>
        <div>
          <Button onClick={() => sheet.openNeed(kind || undefined)}>{t(lang, "needPost")}</Button>
        </div>
      </Card>
      <MyNeeds />
      <input className={fieldClass} value={q} placeholder={t(lang, "hireSearch")} aria-label={t(lang, "hireSearch")} onChange={(e) => setQ(e.target.value)} />
      <AreaChips value={town} onChange={setTown} />
      <div className="scroll-x">
        <TradeChip pressed={kind === ""} onClick={() => setKind("")}>{t(lang, "allTrades")}</TradeChip>
        {TRADE_KINDS.map((item) => (
          <TradeChip key={item} pressed={kind === item} onClick={() => setKind(kind === item ? "" : item)}>
            {tradeName(lang, item)}
          </TradeChip>
        ))}
      </div>
      <BadgeGuide />
      <p className="text-sm text-muted">{t(lang, "hireCount", { n: list.length })}</p>
      <div className="grid gap-3">
        {list.length ? list.map((row) => <TradeCard key={row.id} row={row} />) : (
          <Card><p className="py-6 text-center text-muted">{t(lang, "hireEmpty")}</p></Card>
        )}
      </div>
      <SafetyTips />
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "hireCta")}</h2>
        <p className="text-sm text-muted">{t(lang, "hireCtaHelp")} {t(lang, "noCv")}</p>
        <div>
          <Button onClick={() => { setRole("worker"); window.scrollTo({ top: 0 }); }}>{t(lang, "roleWorker")}</Button>
        </div>
      </Card>
    </>
  );
}

function TradeCard({ row }: { row: Trade }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const sheet = useSheet();
  const myVoice = useWorklink((s) => s.myTrade.voice);
  const voice = row.id === "me" ? myVoice : "";
  const text = `Hi ${row.name}, I found you on Lekwa WorkLink. I need a ${workName(lang, row).toLowerCase()} in ${row.town}.`;
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{row.name}</h3>
          <p className="text-sm text-muted">{workName(lang, row)} · {row.town} · {t(lang, "yearsN", { n: row.years })}</p>
        </div>
      </div>
      <BadgeChips badges={row.badges} />
      <StarRow reviews={row.reviews} />
      <p className="text-sm">{row.about}</p>
      <PhotoGrid photos={row.photos} kind={row.trade} max={3} />
      <VoicePlayer src={voice || undefined} text={row.voiceText} />
      <div className="flex flex-wrap gap-2">
        <a className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wa px-4 font-semibold text-on-wa" href={waLink(row.phone, text)} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon /> {t(lang, "waAsk")}
        </a>
        <a className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 font-semibold" href={`tel:${row.phone.replace(/\s/g, "")}`}>{t(lang, "call")}</a>
        <Button variant="ghost" onClick={() => sheet.openTrade(row.id)}>{t(lang, "viewProfile")}</Button>
      </div>
    </Card>
  );
}

function TradeChip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={pressed ? "min-h-11 shrink-0 rounded-full border border-teal bg-teal-soft px-3 text-sm font-semibold text-teal" : "min-h-11 shrink-0 rounded-full border border-line bg-card px-3 text-sm font-semibold text-fg"}>
      {children}
    </button>
  );
}

// The customer's own "I need someone" requests, with the quotes that came in.
function MyNeeds() {
  const needs = useWorklink((s) => s.needs);
  const lang = useWorklink((s) => s.prefs.lang);
  const mine = needs.filter((n) => n.mine && n.status !== "removed");
  if (!mine.length) return null;
  return (
    <section className="grid gap-3" aria-label={t(lang, "myNeeds")}>
      <h2 className="font-display text-xl font-extrabold">{t(lang, "myNeeds")}</h2>
      {mine.map((need) => <MyNeedCard key={need.id} need={need} />)}
    </section>
  );
}

function MyNeedCard({ need }: { need: Need }) {
  const data = useWorklink();
  const pickQuote = useWorklink((s) => s.pickQuote);
  const closeNeed = useWorklink((s) => s.closeNeed);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const rows = [...need.quotes].sort((a, b) => a.amount - b.amount);
  const chosen = need.quotes.find((q) => q.id === need.picked);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{workName(lang, need)} · {need.town}</h3>
          <p className="text-sm text-muted">{t(lang, `when_${need.when}` as Key)} · {t(lang, "postedAgo", { t: when(need.at) })}</p>
        </div>
        <Chip tone={need.status === "open" ? "teal" : "neutral"}>
          {need.status === "open" ? t(lang, "quotesIn", { n: need.quotes.length }) : t(lang, "closedNeed")}
        </Chip>
      </div>
      <p className="text-sm">{need.details}</p>
      {rows.length ? (
        <ul className="grid gap-2">
          {rows.map((quote) => {
            const trade = quote.tradeId === "me" ? myTradeRow(data.myTrade) : data.trades.find((tr) => tr.id === quote.tradeId);
            const phone = trade?.phone ?? "";
            const isPicked = need.picked === quote.id;
            return (
              <li key={quote.id} className={isPicked ? "grid gap-2 rounded-xl border-2 border-teal p-3" : "grid gap-2 rounded-xl border border-line p-3"}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="font-display text-lg tabular-nums">R{quote.amount}</b>
                  {trade ? <BadgeChips badges={trade.badges} /> : null}
                </div>
                <p className="text-sm font-semibold">{quote.name} {trade ? <StarRow reviews={trade.reviews} className="ml-1" /> : null}</p>
                {quote.note ? <p className="text-sm text-muted">{quote.note}</p> : null}
                <div className="flex flex-wrap gap-2">
                  <a
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wa px-3 text-sm font-semibold text-on-wa"
                    href={waLink(phone, t(lang, "waAccept", { name: quote.name.split(" ")[0] ?? quote.name, amount: quote.amount, details: need.details }))}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <WhatsAppIcon className="size-4" /> {t(lang, "waAsk")}
                  </a>
                  {trade && quote.tradeId !== "me" ? <Button variant="plain" size="sm" className="min-h-11" onClick={() => sheet.openTrade(trade.id)}>{t(lang, "viewProfile")}</Button> : null}
                  {need.status === "open" ? (
                    <Button
                      variant={isPicked ? "ghost" : "primary"}
                      size="sm"
                      className="min-h-11"
                      disabled={isPicked}
                      onClick={() => { pickQuote(need.id, quote.id); toast(t(lang, "pickedToast")); }}
                    >
                      {isPicked ? `✓ ${t(lang, "picked")}` : t(lang, "pick")}
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-muted">{t(lang, "noQuotes")}</p>}
      <p className="rounded-xl bg-teal-soft px-3 py-2 text-sm">{t(lang, "payDirect")}</p>
      <div className="flex flex-wrap gap-2">
        {chosen && chosen.tradeId !== "me" ? (
          <Button variant="ghost" size="sm" onClick={() => sheet.openTrade(chosen.tradeId)}>{t(lang, "rateAfter", { name: chosen.name.split(" ")[0] ?? chosen.name })}</Button>
        ) : null}
        {need.status === "open" ? <Button variant="plain" size="sm" onClick={() => closeNeed(need.id)}>{t(lang, "closeNeed")}</Button> : null}
      </div>
    </Card>
  );
}

export function ListingView() {
  const data = useWorklink();
  const updateMyTrade = useWorklink((s) => s.updateMyTrade);
  const setListed = useWorklink((s) => s.setListed);
  const lang = data.prefs.lang;
  const mine = data.myTrade;
  const live = mine.plan !== "none" && canShow(myTradeRow(mine));
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">{t(lang, "listingTitle")}</h1>
      <p className="text-muted">{t(lang, "listingHelp")} {t(lang, "noCv")}</p>
      <Card className={live ? "border border-teal" : "border border-amber"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">
            {mine.plan === "none" ? t(lang, "notOnList") : live ? t(lang, "liveNow") : mine.badges.basic !== "ok" ? t(lang, "notLiveYet") : t(lang, "notLivePolice")}
          </p>
          {mine.plan === "none" ? (
            <Button onClick={() => { setListed(true); toast(t(lang, "subOn")); }}>{t(lang, "goLive")}</Button>
          ) : (
            <Button variant="danger" onClick={() => { setListed(false); toast(t(lang, "subOff")); }}>{t(lang, "planStop")}</Button>
          )}
        </div>
        <p className="text-sm text-muted">{t(lang, "freeListing")}</p>
      </Card>
      <MyBadges />
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "photosTitle")}</h2>
        <PhotoUploader />
      </Card>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "voiceTitle")}</h2>
        <VoiceRecorder />
      </Card>
      <form
        className="grid gap-3 rounded-2xl bg-card p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          updateMyTrade({
            name: String(fd.get("name") ?? "").trim(),
            trade: String(fd.get("trade") ?? mine.trade) as TradeKind,
            custom: String(fd.get("custom") ?? "").trim(),
            town: String(fd.get("town") ?? mine.town),
            phone: String(fd.get("phone") ?? "").trim(),
            about: String(fd.get("about") ?? "").trim(),
            years: Math.max(0, Number(fd.get("years") ?? 0) || 0),
          });
          toast(t(lang, "listingSaved"));
        }}
      >
        <Field label={t(lang, "fullName")}><input className={fieldClass} name="name" required defaultValue={mine.name} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t(lang, "tradeLabel")}>
            <select className={fieldClass} name="trade" defaultValue={mine.trade}>
              {TRADE_KINDS.map((item) => <option key={item} value={item}>{tradeName(lang, item)}</option>)}
            </select>
          </Field>
          <Field label={t(lang, "town")}>
            <select className={fieldClass} name="town" defaultValue={mine.town}>
              {TOWNS.map((name) => <option key={name}>{name}</option>)}
            </select>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t(lang, "phone")}><input className={fieldClass} name="phone" required inputMode="tel" defaultValue={mine.phone} /></Field>
          <Field label={t(lang, "yearsLabel")}><input className={fieldClass} name="years" type="number" min={0} max={60} inputMode="numeric" defaultValue={mine.years} /></Field>
        </div>
        <Field label={`${t(lang, "otherWhat")} (${t(lang, "trade_other")})`}><input className={fieldClass} name="custom" maxLength={40} placeholder={t(lang, "otherWhatPh")} defaultValue={mine.custom} /></Field>
        <Field label={t(lang, "aboutWork")}><textarea className={`${fieldClass} min-h-24`} name="about" required defaultValue={mine.about} /></Field>
        <Button type="submit">{t(lang, "saveListing")}</Button>
      </form>
    </Page>
  );
}

// Tradesperson side of "I need someone": open requests nearby, reply with a price.
export function RequestsView() {
  const data = useWorklink();
  const setWaRequests = useWorklink((s) => s.setWaRequests);
  const sheet = useSheet();
  const lang = data.prefs.lang;
  const mine = data.myTrade;
  const [all, setAll] = useState(false);
  const [town, setTown] = useState("");
  const live = mine.plan !== "none" && canShow(myTradeRow(mine));
  let list = needsFor(data.needs, mine.trade, mine.town, all);
  if (town) list = list.filter((n) => n.town === town);
  return (
    <Page>
      <h1 className="font-display text-3xl font-extrabold">{t(lang, "reqTitle")}</h1>
      <p className="text-muted">{t(lang, "reqHelp")}</p>
      {!live ? (
        <Card className="border border-amber">
          <p className="font-semibold">{t(lang, "reqWaitBadge")}</p>
          <div><Button onClick={() => sheet.go("listing")}>{t(lang, "navListing")}</Button></div>
        </Card>
      ) : null}
      <label className="flex min-h-11 items-start gap-3 rounded-2xl bg-card p-3 text-sm shadow-card">
        <input type="checkbox" className="mt-0.5 size-5 accent-teal" checked={mine.waRequests} onChange={(e) => { setWaRequests(e.target.checked); toast(t(lang, e.target.checked ? "choiceOn" : "choiceOff")); }} />
        <span>
          <b className="flex items-center gap-1"><MessageCircle className="size-4 text-wa" aria-hidden="true" /> {t(lang, "reqWa")}</b>
          <span className="text-muted">{t(lang, "reqWaHelp")}</span>
        </span>
      </label>
      <AreaChips value={town} onChange={setTown} />
      <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="size-5 accent-teal" checked={all} onChange={(e) => setAll(e.target.checked)} />
        {t(lang, "reqAll")}
      </label>
      <div className="grid gap-3">
        {list.length ? list.map((need) => <RequestCard key={need.id} need={need} canQuote={live} />) : (
          <Card><p className="py-6 text-center text-muted">{t(lang, "reqEmpty")}</p></Card>
        )}
      </div>
    </Page>
  );
}

function RequestCard({ need, canQuote }: { need: Need; canQuote: boolean }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const quoteNeed = useWorklink((s) => s.quoteNeed);
  const sheet = useSheet();
  const myQuote = need.quotes.find((q) => q.tradeId === "me");
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{workName(lang, need)} · {need.town}</h3>
          <p className="text-sm text-muted">{need.name} · {t(lang, `when_${need.when}` as Key)} · {t(lang, "postedAgo", { t: when(need.at) })}</p>
        </div>
        <Chip>{t(lang, "quotesIn", { n: need.quotes.length })}</Chip>
      </div>
      <p className="text-sm">{need.details}</p>
      {myQuote ? (
        <p className="rounded-xl bg-teal-soft px-3 py-2 text-sm font-semibold text-teal">{t(lang, "reqYours", { amount: myQuote.amount })}</p>
      ) : null}
      {open ? (
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const amount = Math.max(0, Math.round(Number(fd.get("amount") ?? 0)));
            if (!amount) return;
            quoteNeed(need.id, amount, String(fd.get("note") ?? ""));
            setOpen(false);
            toast(t(lang, "reqSent"));
          }}
        >
          <Field label={t(lang, "reqAmount")}><input className={fieldClass} name="amount" type="number" min={1} max={200000} inputMode="numeric" required defaultValue={myQuote?.amount} /></Field>
          <Field label={t(lang, "reqNote")}><textarea className={`${fieldClass} min-h-20`} name="note" maxLength={300} placeholder={t(lang, "reqNotePh")} defaultValue={myQuote?.note} /></Field>
          <p className="text-xs text-muted">{t(lang, "payDirect")}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">{t(lang, "reqQuote")}</Button>
            <Button variant="plain" onClick={() => setOpen(false)}>{t(lang, "cancel")}</Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button disabled={!canQuote} onClick={() => setOpen(true)}>{myQuote ? t(lang, "reqEdit") : t(lang, "reqQuote")}</Button>
          {myQuote ? (
            <a className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wa px-4 font-semibold text-on-wa" href={waLink(need.phone, `Hi ${need.name}, I sent you a quote of R${myQuote.amount} on Lekwa WorkLink for: ${need.details}`)} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon /> {t(lang, "waAsk")}
            </a>
          ) : null}
          <Button variant="link" className="text-danger" onClick={() => sheet.openFlag("need", need.id, `${workName(lang, need)} request by ${need.name}, ${need.town}`)}>{t(lang, "reportWorker")}</Button>
        </div>
      )}
    </Card>
  );
}

// The tradesperson's own badges, with a way to send papers for the ones not done yet.
function MyBadges() {
  const mine = useWorklink((s) => s.myTrade);
  const lang = useWorklink((s) => s.prefs.lang);
  const sendBadgeDoc = useWorklink((s) => s.sendBadgeDoc);
  const sendRefs = useWorklink((s) => s.sendRefs);
  const resendBasic = useWorklink((s) => s.resendBasic);
  const [newSelfie, setNewSelfie] = useState("");
  const [newIdPhoto, setNewIdPhoto] = useState("");
  const [refs, setRefs] = useState([{ name: "", phone: "" }, { name: "", phone: "" }]);
  const [policeOk, setPoliceOk] = useState(false);
  const home = needsPolice(mine.trade);

  async function upload(key: "police" | "papers", file: File) {
    const data = await readProof(file, true);
    if (!data) return toast(t(lang, "typeFail"));
    toast(t(lang, sendBadgeDoc(key, data, key === "police") === "ok" ? "sentForCheck" : "mediaBig"));
  }

  return (
    <Card>
      <h2 className="font-display text-xl font-extrabold">{t(lang, "myBadges")}</h2>
      <p className="text-sm text-muted">{t(lang, "myBadgesHelp")}</p>
      <ul className="grid gap-3">
        {BADGE_KEYS.map((k) => {
          const state = mine.badges[k];
          return (
            <li key={k} className="grid gap-2 rounded-xl border border-line p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b>{badgeLabel(lang, k)}</b>
                <Chip tone={state === "ok" ? "teal" : state === "pending" ? "neutral" : "amber"}>
                  {t(lang, state === "ok" ? "stateOk" : state === "pending" ? "statePending" : "stateNone")}
                </Chip>
              </div>
              <p className="text-sm text-muted">{t(lang, `badgeHelp_${k}` as Key)}</p>
              {mine.badgeNotes[k]?.result === "rejected" && state === "none" ? (
                <p className="rounded-lg bg-danger-soft px-2 py-1 text-sm text-danger">{t(lang, "badgeRejected", { r: mine.badgeNotes[k]!.reason })}</p>
              ) : null}
              {mine.badgeNotes[k]?.result === "ok" && state === "ok" ? (
                <p className="text-xs text-muted">{t(lang, "badgeCheckedBy", { by: mine.badgeNotes[k]!.by, at: when(mine.badgeNotes[k]!.at) })}</p>
              ) : null}
              {state === "none" && k === "basic" ? (
                <div className="grid gap-2">
                  <div className="flex flex-wrap gap-2">
                    <UploadButton label={t(lang, "suIdPhoto")} done={Boolean(newIdPhoto)} accept="image/*" capture="environment" onFile={(f) => void readProof(f, false).then((d) => d && setNewIdPhoto(d))} />
                    <UploadButton label={t(lang, "suTakeSelfie")} done={Boolean(newSelfie)} accept="image/*" capture="user" onFile={(f) => void readProof(f, false).then((d) => d && setNewSelfie(d))} />
                  </div>
                  <div><Button size="sm" className="min-h-11" disabled={!newSelfie && !newIdPhoto} onClick={() => { resendBasic(newSelfie, newIdPhoto); toast(t(lang, "sentForCheck")); }}>{t(lang, "sendAgain")}</Button></div>
                </div>
              ) : null}
              {k === "police" && home && state !== "ok" ? <p className="text-sm font-semibold text-amber">{t(lang, "suPoliceNeeded")}</p> : null}
              {state === "none" && k === "id" ? (
                <form
                  className="grid gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const good = refs.filter((r) => r.name.trim() && r.phone.replace(/\D/g, "").length >= 9);
                    if (good.length < 2) return;
                    sendRefs(good);
                    toast(t(lang, "sentForCheck"));
                  }}
                >
                  <p className="text-sm">{t(lang, "suRefs")}</p>
                  {refs.map((r, i) => (
                    <div key={i} className="grid grid-cols-2 gap-2">
                      <input className={fieldClass} placeholder={t(lang, "suRefName")} aria-label={`${t(lang, "suRefName")} ${i + 1}`} value={r.name} onChange={(e) => setRefs(refs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                      <input className={fieldClass} placeholder={t(lang, "suRefPhone")} aria-label={`${t(lang, "suRefPhone")} ${i + 1}`} inputMode="tel" value={r.phone} onChange={(e) => setRefs(refs.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))} />
                    </div>
                  ))}
                  <p className="text-xs text-muted">{t(lang, "suConsentId")}</p>
                  <div><Button type="submit" size="sm" className="min-h-11">{t(lang, "sendForCheck")}</Button></div>
                </form>
              ) : null}
              {state === "none" && k === "police" ? (
                <div className="grid gap-2">
                  <p className="text-sm text-muted">{t(lang, "suPoliceHelp")}</p>
                  <label className="flex items-start gap-3 text-sm">
                    <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-teal" checked={policeOk} onChange={(e) => setPoliceOk(e.target.checked)} />
                    <span>{t(lang, "suConsentPolice")}</span>
                  </label>
                  {policeOk ? <div><UploadButton label={t(lang, "suUpload")} done={false} accept="image/*,application/pdf" onFile={(f) => void upload("police", f)} /></div> : null}
                </div>
              ) : null}
              {state === "none" && k === "papers" ? (
                <div className="grid gap-2">
                  <p className="text-sm text-muted">{papersFor(mine.trade)}</p>
                  <div><UploadButton label={t(lang, "suUpload")} done={false} accept="image/*,application/pdf" onFile={(f) => void upload("papers", f)} /></div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
