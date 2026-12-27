import request from "supertest";
import app from "../app";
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

  it("rejects a forged refresh cookie", async () => {
    const res = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", "refreshToken=garbage");

    expect(res.statusCode).toBe(401);
  });
});