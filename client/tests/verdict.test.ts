import assert from "node:assert/strict";
import { test } from "node:test";
import { formatSaleEnd } from "../src/lib/format.ts";
import { getVerdict } from "../src/lib/verdict.ts";

const game = {
  isFree: false,
  price: 2000,
  originalPrice: 2000,
  discount: 0,
  saleEnds: null,
  releasedAt: null,
  reviewScore: 92,
  reviewCount: 5000,
  rating: 87,
};
const onSale = { ...game, price: 1000, discount: 50 };
const label = (...args: Parameters<typeof getVerdict>) =>
  getVerdict(...args).label;

test("judges price only for games people like", () => {
  assert.equal(label(onSale, { lowest: 950 }), "Buy now");
  assert.equal(label(onSale, { lowest: 500 }), "Good deal");
  assert.equal(label(game, { lowest: 500 }), "Wait for a sale");
  assert.equal(label(game), "Worth buying");
  assert.equal(label({ ...onSale, rating: 40 }, { lowest: 1000 }), "Not worth it");
  assert.equal(label({ ...game, rating: 70 }), "Wait for a sale");
  assert.equal(label({ ...onSale, rating: 70 }), "Wait for a bigger sale");
});

test("uses a cheaper price from another store", () => {
  assert.equal(
    label(game, { bestPrice: 900, lowest: 880, onSale: true }),
    "Buy now"
  );
});

test("never compares a local price with a dollar price", () => {
  const rupees = { ...onSale, price: 94_400, originalPrice: 188_800 };

  assert.equal(label(rupees), "Good deal");
  assert.equal(
    label(rupees, { bestPrice: 1999, lowest: 1999, onSale: true }),
    "Buy now"
  );
});

test("handles free, unreviewed and unavailable games", () => {
  assert.equal(label({ ...game, isFree: true, price: 0 }), "Worth playing");
  assert.equal(label({ ...game, reviewCount: 3 }), "Too early to tell");
  assert.equal(label({ ...game, price: null }), "Not for sale");
});

test("describes when a sale ends", () => {
  const now = Date.parse("2026-12-29T00:00:00Z");
  assert.equal(formatSaleEnd("2027-01-04T18:00:00Z", now), "Ends in 6d");
  assert.equal(formatSaleEnd("2026-12-29T05:30:00Z", now), "Ends in 5h");
  assert.equal(formatSaleEnd("2026-12-28T05:30:00Z", now), "");
  assert.equal(formatSaleEnd(null, now), "");
});
