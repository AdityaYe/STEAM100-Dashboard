import axios from "axios";
import request from "supertest";
import app from "../app";
import { GameHistory } from "../models/GameHistory.models";
import { saveTodayHistory } from "../services/history.service";

const ranks = [
  { rank: 1, appid: 20, concurrent_in_game: 50, peak_in_game: 60 },
  { rank: 2, appid: 10, concurrent_in_game: 5, peak_in_game: 90 },
  { rank: 3, appid: 30, concurrent_in_game: 1, peak_in_game: 2 },
];

const item = (
  appid: number,
  name: string,
  percent_positive: number,
  tagids: number[]
) => ({
  appid,
  name,
  tagids,
  basic_info: {
    short_description: "About",
    publishers: [{ name: "Pub" }],
    developers: [{ name: "Dev" }],
  },
  release: { steam_release_date: 1373389200 },
  platforms: { windows: true, steamos_linux: true },
  best_purchase_option: {
    discount_pct: 50,
    final_price_in_cents: "199",
    original_price_in_cents: "398",
    active_discounts: [{ discount_end_date: 1799085600 }],
  },
  reviews: { summary_filtered: { percent_positive, review_count: 1000 } },
  assets: {
    asset_url_format: `steam/apps/${appid}/\${FILENAME}?t=1`,
    header: "abc/header.jpg",
  },
});

const get = jest.spyOn(axios, "get").mockImplementation((async (url: string) => {
  if (url.includes("GetGamesByConcurrentPlayers")) {
    return { data: { response: { last_update: 1798405315, ranks } } };
  }

  if (url.includes("GetMostPlayedGames")) {
    return {
      data: {
        response: {
          ranks: [
            { rank: 1, appid: 10, last_week_rank: -1 },
            { rank: 2, appid: 20, last_week_rank: 5 },
          ],
        },
      },
    };
  }

  if (url.includes("GetItems")) {
    // app 30 is delisted: Steam returns no name for it
    return {
      data: {
        response: {
          store_items: [
            // Action is only a weak tag, but the only genre
            item(10, "Alpha", 95, [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 19, 9]),
            // Strategy is weak and loses to the strong RPG tag
            item(20, "Beta", 80, [122, 2, 3, 4, 5, 6, 7, 8, 10, 11, 9]),
            { appid: 30 },
            // not in the chart, only looked up as a favorite
            item(40, "Dropped", 70, [19]),
          ],
        },
      },
    };
  }

  if (url.includes("GetNumberOfCurrentPlayers")) {
    return { data: { response: { player_count: 7, result: 1 } } };
  }

  throw new Error(`unexpected request: ${url}`);
}) as any);

const names = async (query: string) => {
  const res = await request(app).get(`/api/games?${query}`);
  return res.body.data.map((game: any) => game.name);
};

describe("Games Routes", () => {
  it("shares one Steam refresh between concurrent requests", async () => {
    await Promise.all([names(""), names(""), names("")]);

    // live chart + weekly chart + one call for all game info
    expect(get).toHaveBeenCalledTimes(3);
  });

  it("returns live players, peak and store info", async () => {
    const res = await request(app).get("/api/games");

    expect(res.body.updatedAt).toBe("2026-12-27T21:01:55.000Z");
    expect(res.body.data[0]).toEqual({
      appId: 20,
      name: "Beta",
      publisher: "Pub",
      image:
        "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/20/abc/header.jpg?t=1",
      genres: ["RPG"],
      ccu: 50,
      peak: 60,
      isFree: false,
      price: 199,
      originalPrice: 398,
      discount: 50,
      saleEnds: "2027-01-04T18:00:00.000Z",
      releasedAt: "2013-07-09T17:00:00.000Z",
      reviewScore: 80,
      reviewCount: 1000,
      rating: 76,
      weekly: { rank: 2, lastRank: 5 },
    });
    expect(res.body.data[1].weekly).toEqual({ rank: 1, lastRank: null });
    expect(res.body.data[2].weekly).toBeNull();
  });

  it("filters, sorts and survives odd query params", async () => {
    expect(await names("")).toEqual(["Beta", "Alpha", "App 30"]);
    expect(await names("sortBy=peak")).toEqual(["Alpha", "Beta", "App 30"]);
    expect(await names("sortBy=rating")).toEqual([
      "Alpha",
      "Beta",
      "App 30",
    ]);
    expect(await names("genres=RPG")).toEqual(["Beta"]);
    expect(await names("genres=Action")).toEqual(["Alpha"]);
    expect(await names("genres=Strategy")).toEqual([]);
    expect(await names("genres=")).toHaveLength(3);
    expect(await names("page=-1")).toHaveLength(3);
    expect(await names("search=a&search=b")).toHaveLength(3);
  });

  it("records the daily peak as history", async () => {
    await saveTodayHistory();

    expect((await GameHistory.findOne({ appId: 10 }))?.ccu).toBe(90);
  });

  it("serves details without another Steam call", async () => {
    const calls = get.mock.calls.length;
    const res = await request(app).get("/api/game/10");

    expect(get).toHaveBeenCalledTimes(calls);
    expect(res.body).toMatchObject({
      name: "Alpha",
      description: "About",
      developers: ["Dev"],
      publishers: ["Pub"],
      genres: ["Action"],
      releasedAt: "2013-07-09T17:00:00.000Z",
      platforms: { windows: true, mac: false, linux: true },
      price: 199,
      discount: 50,
    });
  });

  it("sends live players for a game outside the chart", async () => {
    const res = await request(app).get("/api/game/40");

    expect(res.body.live).toMatchObject({ name: "Dropped", ccu: 7 });
  });

  it("asks Steam for the visitor's country, but only for known ones", async () => {
    const countries = () =>
      get.mock.calls
        .filter(([url]) => url.includes("GetItems"))
        .map(
          ([, options]) =>
            JSON.parse(options!.params.input_json).context.country_code
        );

    await request(app).get("/api/games?cc=IN");
    expect(countries()).toContain("IN");

    const calls = countries().length;
    await request(app).get("/api/games?cc=IN");
    await request(app).get("/api/games?cc=XX");
    expect(countries()).toHaveLength(calls);
  });

  it("falls back when Steam has no details", async () => {
    const res = await request(app).get("/api/game/30");

    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe("Game Details Unavailable");
  });

  it("keeps favorites that left the top 100", async () => {
    const { body } = await request(app)
      .post("/api/auth/register")
      .send({
        username: "User",
        email: "fav@mail.com",
        password: "123456",
      });
    const auth = `Bearer ${body.token}`;

    for (const appId of [10, 40]) {
      await request(app)
        .post("/api/favorites")
        .set("Authorization", auth)
        .send({ appId });
    }

    const res = await request(app)
      .get("/api/favorites/games")
      .set("Authorization", auth);

    expect(res.body.data).toMatchObject([
      { appId: 10, name: "Alpha", ccu: 5, peak: 90 },
      { appId: 40, name: "Dropped", ccu: 7, peak: 0 },
    ]);
    expect((await request(app).get("/api/favorites/games")).statusCode).toBe(401);
  });

  it("still lists games when the weekly chart fails", async () => {
    // past the weekly chart's one hour cache
    const now = jest.spyOn(Date, "now").mockReturnValue(Date.now() + 3_700_000);
    get.mockResolvedValueOnce({
      data: { response: { last_update: 1798405315, ranks } },
    });
    get.mockRejectedValueOnce(new Error("down"));

    const res = await request(app).get("/api/games");
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data[0].weekly).toBeNull();
    now.mockRestore();
  });

  it("refreshes after a minute and keeps the last data if Steam fails", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(Date.now() + 3_800_000);
    const calls = get.mock.calls.length;
    get.mockRejectedValueOnce(new Error("down"));

    expect(await names("")).toHaveLength(3);
    expect(get).toHaveBeenCalledTimes(calls + 1);
    now.mockRestore();
  });
});
