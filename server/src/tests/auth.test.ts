import request from "supertest";
import app from "../app";
import { Favorite } from "../models/Favorite.models";
import { Rating } from "../models/Rating.models";
import { findOrCreateGoogleUser } from "../config/passport";
import { signAccessToken } from "../utils/token";

describe("Auth Routes", () => {
  it("registers a user", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        username: "Aditya",
        email: "test@mail.com",
        password: "123456"
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.token)
      .toBeDefined();

    expect(res.body.user.email)
      .toBe("test@mail.com");

    expect(res.body.user.password)
      .toBeUndefined();
  });

  it("logs in user", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        username: "Aditya",
        email: "login@mail.com",
        password: "123456"
      });

    const res = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@mail.com",
        password: "123456"
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.token)
      .toBeDefined();
  });

  it("treats emails as case-insensitive", async () => {
    const user = {
      username: "Aditya",
      email: "Case@Mail.com",
      password: "123456"
    };
    await request(app).post("/api/auth/register").send(user);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ ...user, email: "case@mail.com" });
    expect(login.statusCode).toBe(200);

    const again = await request(app)
      .post("/api/auth/register")
      .send({ ...user, email: "CASE@mail.com" });
    expect(again.statusCode).toBe(400);
  });

  it("blocks invalid login", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({
        email: "wrong@mail.com",
        password: "123456"
      });

    expect(res.statusCode).toBe(400);
  });

  it("reports validation errors under message", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nope", password: "x" });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Invalid email");
  });

  it("refreshes from the cookie until logout", async () => {
    const agent = request.agent(app);

    await agent.post("/api/auth/register").send({
      username: "Aditya",
      email: "refresh@mail.com",
      password: "123456",
    });

    const refreshed = await agent.post("/api/auth/refresh");
    expect(refreshed.statusCode).toBe(200);

    const me = await agent
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${refreshed.body.token}`);
    expect(me.body.email).toBe("refresh@mail.com");

    await agent.post("/api/auth/logout");
    const after = await agent.post("/api/auth/refresh");
    expect(after.statusCode).toBe(401);
  });

  it("locks out a pre-registered password when Google links", async () => {
    const credentials = {
      email: "victim@mail.com",
      password: "attacker1",
    };
    const profile = {
      id: "google-1",
      displayName: "Victim",
      emails: [{ value: credentials.email }],
    } as any;

    const attacker = request.agent(app);
    const { body } = await attacker
      .post("/api/auth/register")
      .send({ username: "Attacker", ...credentials });

    // tokens have one-second precision
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const user = await findOrCreateGoogleUser(profile);

    const login = await attacker
      .post("/api/auth/login")
      .send(credentials);
    const refresh = await attacker.post("/api/auth/refresh");
    const oldToken = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${body.token}`);

    expect(login.statusCode).toBe(400);
    expect(refresh.statusCode).toBe(401);
    expect(oldToken.statusCode).toBe(401);

    // the Google user gets in, and signing in again changes nothing
    const token = signAccessToken(user!._id.toString());
    await findOrCreateGoogleUser(profile);
    const me = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(me.statusCode).toBe(200);
    expect(me.body._id).toBe(body.user._id);
  });

  it("deletes an account with its data, and nobody else's", async () => {
    const signUp = async (email: string) => {
      const { body } = await request(app)
        .post("/api/auth/register")
        .send({ username: "User", email, password: "123456" });

      await Favorite.create({ userId: body.user._id, appId: 730 });
      await Rating.create({ userId: body.user._id, appId: 730, rating: 5 });

      return body;
    };
    const leaver = await signUp("leaver@mail.com");
    const other = await signUp("other@mail.com");

    const remove = (password?: unknown) =>
      request(app)
        .delete("/api/auth/me")
        .set("Authorization", `Bearer ${leaver.token}`)
        .send({ password });

    expect((await request(app).delete("/api/auth/me")).statusCode).toBe(401);
    expect((await remove()).statusCode).toBe(400);
    expect((await remove("wrong")).statusCode).toBe(400);
    expect((await remove({ $ne: null })).statusCode).toBe(400);
    expect(await Favorite.countDocuments()).toBe(2);

    expect((await remove("123456")).statusCode).toBe(200);
    // the old login no longer works
    expect((await remove("123456")).statusCode).toBe(401);

    for (const left of [await Favorite.find(), await Rating.find()]) {
      expect(left.map((item) => item.userId.toString())).toEqual([
        other.user._id,
      ]);
    }
  });

  it("deletes a Google account without a password", async () => {
    const user = await findOrCreateGoogleUser({
      id: "g-1",
      displayName: "Google User",
      emails: [{ value: "google@mail.com", verified: true }],
    } as any);

    const res = await request(app)
      .delete("/api/auth/me")
      .set("Authorization", `Bearer ${signAccessToken(user!._id.toString())}`);

    expect(res.statusCode).toBe(200);
  });

  it("rejects a forged refresh cookie", async () => {
    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", "refreshToken=garbage");

    expect(res.statusCode).toBe(401);
  });
});