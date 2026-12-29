import axios from "axios";
import request from "supertest";
import app from "../app";
import { toRating } from "../services/games.service";

const DAY = 24 * 60 * 60;
const now = Math.floor(Date.now() / 1000);

const item = (appid: number, name: string, extra: object = {}) => ({
  appid,
  name,
  release: { steam_release_date: now - 10 * DAY },
  reviews: {
    summary_filtered: { percent_positive: 90, review_count: 500 },
  },
  best_purchase_option: {
    final_price_in_cents: "500",
    original_price_in_cents: "1000",
    discount_pct: 50,
  },
  ...extra,
});

let storeItems: object[] = [];

const get = jest.spyOn(axios, "get").mockImplementation((async (url: string) => {
  if (url.includes("GetGamesByConcurrentPlayers")) {
    return {
      data: {
        response: {
          last_update: now,
          ranks: [
            { rank: 1, appid: 1, concurrent_in_game: 50, peak_in_game: 60 },
          ],
        },
      },
    };
  }

  if (url.includes("GetMostPlayedGames")) {
    return { data: { response: { ranks: [] } } };
  }

  if (url.includes("GetItems")) {
    return { data: { response: { store_items: [item(1, "Top")] } } };
  }

  return { data: { response: { store_items: storeItems } } };
}) as any);

const queries = () =>
  get.mock.calls.filter(([url]) => url.includes("IStoreQueryService")).length;

const names = async (path: string) => {
  const res = await request(app).get(path);
  return res.body.data?.map((game: any) => game.name);
};

describe("Discover Routes", () => {
  it("pulls ratings with few reviews towards 50", () => {
    expect(toRating(100, 0)).toBe(0);
    expect(toRating(95, 20)).toBeLessThan(toRating(90, 20_000));
    expect(toRating(20, 5)).toBeGreaterThan(20);
  });

  it("lists deals, without adult games, with live players if known", async () => {
    storeItems = [
      item(1, "Top"),
      item(2, "Other", { tagids: [9130] }),
      item(3, "Adult", { content_descriptorids: [3] }),
      item(9, "Unflagged adult", { tagids: [9130, 12095] }),
      item(4, "Full price", { best_purchase_option: { final_price_in_cents: "500" } }),
    ];

    const res = await request(app).get("/api/deals");

    expect(res.body.data).toMatchObject([
      { name: "Top", ccu: 50, price: 500, originalPrice: 1000 },
      { name: "Other", ccu: 0, discount: 50 },
    ]);
  });

  it("caches a list and keeps it when Steam fails", async () => {
    const before = queries();
    await names("/api/deals");
    expect(queries()).toBe(before);

    const later = jest.spyOn(Date, "now").mockReturnValue(Date.now() + 16 * 60_000);
    get.mockRejectedValueOnce(new Error("down"));
    expect(await names("/api/deals")).toEqual(["Top", "Other"]);
    later.mockRestore();
  });

  it("lists only recent releases with enough reviews", async () => {
    storeItems = [
      item(5, "Recent"),
      item(6, "Old", { release: { steam_release_date: now - 200 * DAY } }),
      item(7, "Unproven", {
        reviews: { summary_filtered: { percent_positive: 100, review_count: 3 } },
      }),
    ];

    expect(await names("/api/new")).toEqual(["Recent"]);
  });

  it("searches Steam, but not for a single letter", async () => {
    storeItems = [item(8, "Portal")];
    const before = queries();

    expect(await names("/api/search?q=p")).toEqual([]);
    expect(await names("/api/search?q=a&q=b")).toEqual([]);
    expect(queries()).toBe(before);
    expect(await names("/api/search?q=portal")).toEqual(["Portal"]);
  });
});
