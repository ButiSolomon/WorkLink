import type { Badges, IdInfo, Need, Quote, Review, Trade, TradeKind } from "./types.ts";

// Work done inside people's homes or with children: a police clearance is required before listing.
export const HOME_KINDS: TradeKind[] = ["cleaner", "gardener", "childminder"];

export function needsPolice(kind: TradeKind) {
  return HOME_KINDS.includes(kind);
}

// Trade papers to ask for. Electricians and plumbers have legal papers; others a trade certificate.
export function papersFor(kind: TradeKind): string {
  if (kind === "electrician") return "Wireman's licence (to issue a Certificate of Compliance)";
  if (kind === "plumber") return "PIRB plumber registration card";
  if (kind === "childminder") return "First aid or ECD certificate";
  if (kind === "other") return "Any certificate for your work (optional)";
  return "Trade certificate or trade test";
}

// 0 = nothing checked, 1 = basic, 2 = ID checked, 3 = police cleared too.
export function trustLevel(b: Badges) {
  if (b.basic !== "ok") return 0;
  if (b.id !== "ok") return 1;
  return b.police === "ok" ? 3 : 2;
}

// Can customers see this person on the list (and get quotes from them)?
export function canShow(tr: Pick<Trade, "badges" | "trade" | "hidden" | "banned">) {
  if (tr.hidden || tr.banned) return false;
  if (tr.badges.basic !== "ok") return false;
  return !needsPolice(tr.trade) || tr.badges.police === "ok";
}

// What an ID number says about its holder: birth date, age, sex, citizen. Null if not valid.
export function idInfo(raw: string, today = new Date()): IdInfo | null {
  const id = raw.replace(/\s/g, "");
  if (!validSaId(id)) return null;
  const yy = Number(id.slice(0, 2));
  const century = yy > today.getFullYear() % 100 ? 1900 : 2000;
  const year = century + yy;
  const mm = Number(id.slice(2, 4));
  const dd = Number(id.slice(4, 6));
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < mm || (today.getMonth() + 1 === mm && today.getDate() < dd)) age -= 1;
  return {
    dob: `${year}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`,
    age,
    sex: Number(id.slice(6, 10)) >= 5000 ? "Male" : "Female",
    citizen: id[10] === "0",
    last4: id.slice(-4),
  };
}

// South African ID number: 13 digits, valid birth date, Luhn check digit.
export function validSaId(raw: string) {
  const id = raw.replace(/\s/g, "");
  if (!/^\d{13}$/.test(id)) return false;
  const mm = Number(id.slice(2, 4));
  const dd = Number(id.slice(4, 6));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return false;
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let d = Number(id[12 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

// Plain helpers for the trades, requests and learn features. No React here, so they can be unit tested.

export function waLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  const n = digits.startsWith("0") ? `27${digits.slice(1)}` : digits;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

export function stars(reviews: Review[]) {
  if (!reviews.length) return { avg: 0, n: 0 };
  const total = reviews.reduce((sum, r) => sum + r.stars, 0);
  return { avg: Math.round((total / reviews.length) * 10) / 10, n: reviews.length };
}

// Near first, then most checked, then best rated, then by name.
export function sortTrades<T extends Pick<Trade, "town" | "badges" | "reviews" | "name">>(rows: T[], myTown: string) {
  return [...rows].sort((a, b) => {
    const near = Number(b.town === myTown) - Number(a.town === myTown);
    if (near) return near;
    const checked = trustLevel(b.badges) - trustLevel(a.badges);
    if (checked) return checked;
    const rated = stars(b.reviews).avg - stars(a.reviews).avg;
    if (rated) return rated;
    return a.name.localeCompare(b.name);
  });
}

// Typical call-out or small-job prices in rand, used only to make demo quotes look real.
const PRICE: Record<TradeKind, [number, number]> = {
  plumber: [450, 950],
  electrician: [500, 1200],
  builder: [1500, 6000],
  cleaner: [250, 450],
  gardener: [200, 400],
  childminder: [150, 350],
  other: [200, 1500],
  painter: [1200, 4000],
  welder: [800, 3000],
  mechanic: [400, 1500],
};

const NOTES = [
  "I can come {when}. Price includes parts I already carry. You pay me after the work is done.",
  "Free check first, then we agree on the final price. Pay me directly when you are happy.",
];

// Up to two quotes from listed tradespeople of the right kind, nearest first.
export function demoQuotes(need: Need, trades: Trade[], now: string): Quote[] {
  const already = new Set(need.quotes.map((q) => q.tradeId));
  const fits = sortTrades(
    trades.filter((tr) => tr.trade === need.kind && canShow(tr) && !already.has(tr.id)),
    need.town,
  ).slice(0, 2);
  const [lo, hi] = PRICE[need.kind];
  const whenText = need.when === "today" ? "today" : need.when === "week" ? "this week" : "when it suits you";
  return fits.map((tr, i) => ({
    id: `q-${need.id}-${tr.id}`,
    tradeId: tr.id,
    name: tr.name,
    amount: Math.round((lo + ((hi - lo) * (i + 1)) / 3) / 10) * 10,
    note: NOTES[i % NOTES.length]!.replace("{when}", whenText),
    at: now,
  }));
}

// Requests a tradesperson should see: open, not removed, their trade unless `all`, their area first.
export function needsFor(needs: Need[], kind: TradeKind, town: string, all: boolean) {
  return needs
    .filter((n) => n.status === "open" && (all || n.kind === kind))
    .sort((a, b) => Number(b.town === town) - Number(a.town === town) || b.at.localeCompare(a.at));
}
