import request from "supertest";
import app from "../app";

let token = "";

beforeEach(async () => {
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      username: "User",
      email: "rate@mail.com",
      password: "123456"
    });

  token = res.body.token;
});

describe("Rating Routes", () => {
  it("creates rating", async () => {
    const res = await request(app)
      .post("/api/ratings")
      .set(
        "Authorization",
        `Bearer ${token}`
      )
      .send({
        appId: 730,
        rating: 5,
        recommended: true
      });

    expect(res.statusCode).toBe(200);
  });

  it("gets game ratings", async () => {
    await request(app)
      .post("/api/ratings")
      .set(
        "Authorization",
        `Bearer ${token}`
      )
      .send({
        appId: 730,
        rating: 5,
        recommended: true
      });

    const res = await request(app)
      .get("/api/ratings/730");

    expect(res.statusCode).toBe(200);
    expect(res.body.avgRating)
      .toBe(5);
  });

  it("counts votes and returns the user's own rating", async () => {
    const auth = { Authorization: `Bearer ${token}` };

    await request(app)
      .post("/api/ratings")
      .set(auth)
      .send({ appId: 730, rating: 0, recommended: false });

    const res = await request(app)
      .get("/api/ratings/730")
      .set(auth);

    expect(res.body).toEqual({
      avgRating: 0,
      total: 0,
      positive: 0,
      negative: 1,
      recommendPercent: 0,
      userRating: null,
      userRecommended: false,
    });
  });

  it.each([
    { appId: 730, rating: 1000 },
    { appId: "abc", rating: 5 },
    { appId: 730 },
  ])("rejects invalid rating %j", async (body) => {
    const res = await request(app)
      .post("/api/ratings")
      .set("Authorization", `Bearer ${token}`)
      .send(body);

    expect(res.statusCode).toBe(400);
  });

  it("rejects a non-numeric game id and a bad token", async () => {
    const badId = await request(app).get("/api/ratings/abc");
    expect(badId.statusCode).toBe(400);

    const badToken = await request(app)
      .get("/api/ratings/730")
      .set("Authorization", "Bearer garbage");
    expect(badToken.statusCode).toBe(401);
  });
});