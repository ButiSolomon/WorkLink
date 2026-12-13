import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TOWNS, TRADE_KINDS } from "@/lib/worklink/constants";
import { t, type Key } from "@/lib/worklink/i18n";
import { useWorklink } from "@/lib/worklink/store";
import type { Lang, Trade, TradeKind } from "@/lib/worklink/types";
import { Card, Chip, fieldClass, Field, WhatsAppIcon } from "./bits";

export function tradeName(lang: Lang, kind: TradeKind) {
  return t(lang, `trade_${kind}` as Key);
}

function waLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  const n = digits.startsWith("0") ? `27${digits.slice(1)}` : digits;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

export function HireBoard() {
  const data = useWorklink();
  const setRole = useWorklink((s) => s.setRole);
  const lang = data.prefs.lang;
  const [q, setQ] = useState("");
  const [town, setTown] = useState("");
  const [kind, setKind] = useState<"" | TradeKind>("");

  const list = useMemo(() => {
    const mine: Trade | null = data.myTrade.plan === "none" ? null : {
      id: "me",
      name: data.myTrade.name,
      trade: data.myTrade.trade,
      town: data.myTrade.town,
      phone: data.myTrade.phone,
      about: data.myTrade.about,
      years: data.myTrade.years,
      plan: data.myTrade.plan,
      verified: false,
    };
    let rows = mine ? [mine, ...data.trades] : [...data.trades];
    const query = q.trim().toLowerCase();
    if (query) {
      rows = rows.filter((row) => `${row.name} ${row.trade} ${row.about}`.toLowerCase().includes(query));
    }
    if (town) rows = rows.filter((row) => row.town === town);
    if (kind) rows = rows.filter((row) => row.trade === kind);
    rows.sort((a, b) => {
      const near = Number(b.town === data.me.town) - Number(a.town === data.me.town);
      if (near) return near;
      const checked = Number(b.verified) - Number(a.verified);
      if (checked) return checked;
      return a.name.localeCompare(b.name);
    });
    return rows;
  }, [data.me.town, data.myTrade, data.trades, kind, q, town]);

  return (
    <>
      <form className="search-grid" role="search" onSubmit={(e) => e.preventDefault()}>
        <input className={fieldClass} value={q} placeholder={t(lang, "hireSearch")} aria-label={t(lang, "hireSearch")} onChange={(e) => setQ(e.target.value)} />
        <select className={fieldClass} aria-label={t(lang, "town")} value={town} onChange={(e) => setTown(e.target.value)}>
          <option value="">{t(lang, "allTowns")}</option>
          {TOWNS.map((name) => <option key={name}>{name}</option>)}
        </select>
      </form>
      <div className="scroll-x">
        <TradeChip pressed={kind === ""} onClick={() => setKind("")}>{t(lang, "allTrades")}</TradeChip>
        {TRADE_KINDS.map((item) => (
          <TradeChip key={item} pressed={kind === item} onClick={() => setKind(kind === item ? "" : item)}>
            {tradeName(lang, item)}
          </TradeChip>
        ))}
      </div>
      <p className="text-sm text-muted">{t(lang, "hireCount", { n: list.length })}</p>
      <div className="grid gap-3">
        {list.length ? list.map((row) => <TradeCard key={row.id} row={row} />) : (
          <Card><p className="py-6 text-center text-muted">{t(lang, "hireEmpty")}</p></Card>
        )}
      </div>
      <Card>
        <h2 className="font-display text-xl font-extrabold">{t(lang, "hireCta")}</h2>
        <p className="text-sm text-muted">{t(lang, "hireCtaHelp")}</p>
        <div>
          <Button onClick={() => { setRole("worker"); window.scrollTo({ top: 0 }); }}>{t(lang, "roleWorker")}</Button>
        </div>
      </Card>
    </>
  );
}

function TradeCard({ row }: { row: Trade }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const text = `Hi ${row.name}, I found you on Lekwa WorkLink. I need a ${tradeName(lang, row.trade).toLowerCase()} in ${row.town}.`;
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold">{row.name}</h3>
          <p className="text-sm text-muted">{row.town} · {t(lang, "yearsN", { n: row.years })}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip tone="teal">{tradeName(lang, row.trade)}</Chip>
        {row.verified ? <Chip tone="teal">✓ {t(lang, "idChecked")}</Chip> : <Chip tone="amber">{t(lang, "notVerifiedShort")}</Chip>}
      </div>
      <p className="text-sm">{row.about}</p>
      <div className="flex flex-wrap gap-2">
        <a className="inline-flex min-h-11 items-center rounded-xl bg-teal px-4 font-semibold text-on-teal" href={`tel:${row.phone.replace(/\s/g, "")}`}>{t(lang, "call")}</a>
        <a className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-wa px-4 font-semibold text-on-wa" href={waLink(row.phone, text)} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon /> {t(lang, "waAsk")}
        </a>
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

export function ListingView() {
  const data = useWorklink();
  const updateMyTrade = useWorklink((s) => s.updateMyTrade);
  const setListed = useWorklink((s) => s.setListed);
  const lang = data.prefs.lang;
  const mine = data.myTrade;
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-5">
      <h1 className="font-display text-3xl font-extrabold">{t(lang, "listingTitle")}</h1>
      <p className="text-muted">{t(lang, "listingHelp")}</p>
      <Card className={mine.plan === "none" ? "" : "border border-teal"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">{mine.plan === "none" ? t(lang, "notOnList") : t(lang, "onList")}</p>
          {mine.plan === "none" ? (
            <Button onClick={() => { setListed(true); toast(t(lang, "subOn")); }}>{t(lang, "goLive")}</Button>
          ) : (
            <Button variant="danger" onClick={() => { setListed(false); toast(t(lang, "subOff")); }}>{t(lang, "planStop")}</Button>
          )}
        </div>
        <p className="text-sm text-muted">{t(lang, "freeListing")}</p>
      </Card>
      <form
        className="grid gap-3 rounded-2xl bg-card p-4 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          updateMyTrade({
            name: String(fd.get("name") ?? "").trim(),
            trade: String(fd.get("trade") ?? mine.trade) as TradeKind,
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
        <Field label={t(lang, "aboutWork")}><textarea className={`${fieldClass} min-h-24`} name="about" required defaultValue={mine.about} /></Field>
        <Button type="submit">{t(lang, "saveListing")}</Button>
      </form>
    </div>
  );
}
