import { BadgeCheck, Clock, ShieldCheck } from "lucide-react";
import { t, type Key } from "@/lib/worklink/i18n";
import { useWorklink } from "@/lib/worklink/store";
import type { Badges } from "@/lib/worklink/types";
import { Card, Chip } from "./bits";

export const BADGE_KEYS = ["basic", "id", "police", "papers"] as const;
export type BadgeName = (typeof BADGE_KEYS)[number];

export function badgeLabel(lang: Parameters<typeof t>[0], key: BadgeName) {
  return t(lang, `badge_${key}` as Key);
}

// Checked badges as chips. With `full`, also shows what is waiting for a check.
export function BadgeChips({ badges, full }: { badges: Badges; full?: boolean }) {
  const lang = useWorklink((s) => s.prefs.lang);
  const done = BADGE_KEYS.filter((k) => badges[k] === "ok");
  const waiting = BADGE_KEYS.filter((k) => badges[k] === "pending");
  return (
    <div className="flex flex-wrap gap-1.5">
      {done.map((k) => (
        <Chip key={k} tone={k === "police" ? "navy" : "teal"}>
          {k === "police" ? <ShieldCheck className="size-3.5" aria-hidden="true" /> : <BadgeCheck className="size-3.5" aria-hidden="true" />}
          {badgeLabel(lang, k)}
        </Chip>
      ))}
      {full ? waiting.map((k) => (
        <Chip key={k}><Clock className="size-3.5" aria-hidden="true" /> {t(lang, "badgePending", { b: badgeLabel(lang, k) })}</Chip>
      )) : null}
      {!done.length && !full ? <Chip tone="amber">{t(lang, "notVerifiedShort")}</Chip> : null}
    </div>
  );
}

export function BadgeGuide() {
  const lang = useWorklink((s) => s.prefs.lang);
  return (
    <details className="rounded-2xl bg-card p-4 shadow-card">
      <summary className="flex min-h-11 items-center gap-2 font-display text-lg font-semibold">
        <ShieldCheck className="size-5 text-teal" aria-hidden="true" /> {t(lang, "badgesTitle")}
      </summary>
      <ul className="mt-2 grid gap-2 text-sm">
        {BADGE_KEYS.map((k) => (
          <li key={k} className="grid gap-0.5">
            <b>{badgeLabel(lang, k)}</b>
            <span className="text-muted">{t(lang, `badgeHelp_${k}` as Key)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm font-semibold">{t(lang, "homeRule")}</p>
    </details>
  );
}

export function SafetyTips() {
  const lang = useWorklink((s) => s.prefs.lang);
  return (
    <Card className="bg-amber-soft shadow-none">
      <h3 className="font-display text-lg font-semibold">{t(lang, "safetyTitle")}</h3>
      <ol className="grid list-decimal gap-1 pl-5 text-sm">
        <li>{t(lang, "safety1")}</li>
        <li>{t(lang, "safety2")}</li>
        <li>{t(lang, "safety3")}</li>
        <li>{t(lang, "safety4")}</li>
      </ol>
    </Card>
  );
}
