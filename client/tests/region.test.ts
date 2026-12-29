import assert from "node:assert/strict";
import { test } from "node:test";
import { REGIONS, regionForTimeZone } from "../src/lib/region.ts";

test("finds the country from the time zone", () => {
  const code = (zone: string) => regionForTimeZone(zone).code;

  assert.equal(code("Asia/Calcutta"), "IN");
  assert.equal(code("Europe/Oslo"), "NO");
  assert.equal(code("Europe/Berlin"), "DE");
  assert.equal(code("America/Toronto"), "CA");
  assert.equal(code("America/New_York"), "US");
  assert.equal(code("Africa/Nairobi"), "US");
});

test("uses currencies the browser knows, and unique codes", () => {
  for (const { currency } of REGIONS) {
    new Intl.NumberFormat("en", { style: "currency", currency });
  }

  assert.equal(new Set(REGIONS.map((r) => r.code)).size, REGIONS.length);
});
