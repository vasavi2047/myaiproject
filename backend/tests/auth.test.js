import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { signAccessToken, verifyAccessToken, refreshCookieOptions, sha256, randomToken } from "../src/utils/security.js";

test("access JWT is signed and verified with access token type", () => {
  const token = signAccessToken("507f1f77bcf86cd799439011");
  const payload = verifyAccessToken(token);
  assert.equal(payload.sub, "507f1f77bcf86cd799439011");
  assert.equal(payload.tokenType, "access");
});

test("refresh token helpers produce high-entropy values and one-way hashes", () => {
  const token = randomToken();
  assert.ok(token.length >= 60);
  assert.equal(sha256(token).length, 64);
  assert.notEqual(sha256(token), token);
});

test("refresh cookie is HttpOnly and scoped to authentication endpoints", () => {
  const options = refreshCookieOptions();
  assert.equal(options.httpOnly, true);
  assert.equal(options.path, "/api/auth");
  assert.equal(options.maxAge, 7 * 24 * 60 * 60 * 1000);
});

test("public registration rejects client-supplied role escalation", async () => {
  const app = createApp();
  const response = await request(app).post("/api/auth/register-organization").send({
    organizationName: "Example", name: "Test User", email: "test@example.com",
    password: "long-enough-password", role: "ADMIN"
  });
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, "PRIVILEGED_FIELDS_NOT_ALLOWED");
});

test("tenant endpoints require authentication", async () => {
  const app = createApp();
  const response = await request(app).get("/api/v1/tenant/context").set("X-Organization-Id", "507f1f77bcf86cd799439011");
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, "AUTH_REQUIRED");
});

test("invitation acceptance cannot choose an arbitrary user identity", async () => {
  const app = createApp();
  const response = await request(app).post("/api/organizations/invitations/accept").send({ token: "anything", userId: "507f1f77bcf86cd799439011" });
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, "AUTH_REQUIRED");
});
