import assert from "node:assert/strict";
import { test } from "node:test";
import { idInfo, canShow, demoQuotes, needsFor, sortTrades, stars, trustLevel, validSaId, waLink } from "./local.ts";
import type { Need, Trade } from "./types.ts";

const trade = (id: string, town: string, verified: boolean, ratings: number[], kind: Trade["trade"] = "plumber"): Trade => ({
  id, name: id, trade: kind, town, phone: "082 000 0000", about: "", years: 1, plan: "listed",
  badges: { basic: "ok", id: verified ? "ok" : "none", police: "none", papers: "none" },
  photos: [], voiceText: "", reviews: ratings.map((s, i) => ({ id: `${id}${i}`, by: "x", stars: s, text: "", at: "" })),
});

const need = (patch: Partial<Need> = {}): Need => ({
  id: "n1", mine: true, name: "A", phone: "", kind: "plumber", town: "Sakhile", when: "today",
  details: "", at: "2026-12-15T10:00:00Z", status: "open", quotes: [], ...patch,
});

test("wa.me links use the South African country code", () => {
  assert.equal(waLink("082 000 0142", "Hi"), "https://wa.me/27820000142?text=Hi");
});

test("star average rounds to one decimal", () => {
  assert.deepEqual(stars([]), { avg: 0, n: 0 });
  const r = (s: number) => ({ id: String(s), by: "", stars: s, text: "", at: "" });
  assert.deepEqual(stars([r(5), r(4), r(4)]), { avg: 4.3, n: 3 });
});

test("trades sort near first, then checked, then rating", () => {
  const rows = [trade("far", "Morgenzon", true, [5]), trade("near-low", "Sakhile", true, [3]), trade("near-new", "Sakhile", false, []), trade("near-top", "Sakhile", true, [5])];
  assert.deepEqual(sortTrades(rows, "Sakhile").map((r) => r.id), ["near-top", "near-low", "near-new", "far"]);
});

test("demo quotes come from the right trade, skip hidden and repeat quoters", () => {
  const trades = [trade("p1", "Sakhile", true, [5]), trade("p2", "Standerton", true, []), trade("e1", "Sakhile", true, [], "electrician"), { ...trade("p3", "Sakhile", true, []), hidden: true }];
  const quotes = demoQuotes(need(), trades, "now");
  assert.deepEqual(quotes.map((q) => q.tradeId), ["p1", "p2"]);
  assert.ok(quotes.every((q) => q.amount >= 450 && q.amount <= 950));
  assert.deepEqual(demoQuotes(need({ quotes: quotes }), trades, "now"), []);
});

test("tradespeople see open requests for their trade, own area first", () => {
  const list = [need({ id: "a", town: "Morgenzon" }), need({ id: "b" }), need({ id: "c", kind: "cleaner" }), need({ id: "d", status: "done" })];
  assert.deepEqual(needsFor(list, "plumber", "Sakhile", false).map((n) => n.id), ["b", "a"]);
  assert.deepEqual(needsFor(list, "plumber", "Sakhile", true).map((n) => n.id).sort(), ["a", "b", "c"]);
});

test("home jobs need a police clearance before they show", () => {
  const cleaner = trade("c", "Sakhile", true, [], "cleaner");
  assert.equal(canShow(cleaner), false);
  assert.equal(canShow({ ...cleaner, badges: { ...cleaner.badges, police: "ok" } }), true);
  assert.equal(canShow(trade("p", "Sakhile", false, [])), true);
  assert.equal(canShow({ ...trade("p", "Sakhile", true, []), badges: { basic: "pending", id: "none", police: "none", papers: "none" } }), false);
  assert.equal(canShow({ ...trade("p", "Sakhile", true, []), hidden: true }), false);
});

test("trust levels go basic, ID checked, police cleared", () => {
  assert.equal(trustLevel({ basic: "pending", id: "ok", police: "ok", papers: "none" }), 0);
  assert.equal(trustLevel({ basic: "ok", id: "pending", police: "none", papers: "none" }), 1);
  assert.equal(trustLevel({ basic: "ok", id: "ok", police: "pending", papers: "none" }), 2);
  assert.equal(trustLevel({ basic: "ok", id: "ok", police: "ok", papers: "none" }), 3);
});

test("South African ID numbers are checked", () => {
  assert.equal(validSaId("8001015009087"), true);
  assert.equal(validSaId("8001015009088"), false);
  assert.equal(validSaId("8013015009087"), false);
  assert.equal(validSaId("12345"), false);
});

test("ID number gives birth date, age, sex and citizenship", () => {
  const info = idInfo("8001015009087", new Date("2026-12-15T12:00:00"));
  assert.deepEqual(info, { dob: "1980-01-01", age: 46, sex: "Male", citizen: true, last4: "9087" });
  assert.equal(idInfo("8001015009088"), null);
});
