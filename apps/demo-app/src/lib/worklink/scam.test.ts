import assert from "node:assert/strict";
import { test } from "node:test";
import { scamHits } from "./constants.ts";

test("flags requests for money from job seekers", () => {
  assert.deepEqual(scamHits("Pay R350 for uniform before you start"), ["r350 for uniform"]);
  assert.ok(scamHits("There is a registration fee").includes("registration fee"));
  assert.ok(scamHits("Send airtime to confirm").includes("airtime"));
  assert.ok(scamHits("Pay via eWallet").length > 0);
});

test("leaves normal job adverts alone", () => {
  assert.deepEqual(scamHits("Shelf packer, R3 000 per month, Standerton. Matric preferred."), []);
});
