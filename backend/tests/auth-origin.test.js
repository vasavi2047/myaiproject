import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { requireTrustedOrigin } from "../src/middleware/trusted-origin.js";
import { refreshCookieOptions } from "../src/utils/security.js";

function invokeOrigin(origin) {
  let statusCode = 200;
  let body;
  let nextCalled = false;
  const req = { get: name => name.toLowerCase() === "origin" ? origin : undefined };
  const res = {
    status(code) { statusCode = code; return this; },
    json(value) { body = value; return this; }
  };
  requireTrustedOrigin(req, res, () => { nextCalled = true; });
  return { statusCode, body, nextCalled };
}

test("trusted browser origin is accepted", () => {
  const result = invokeOrigin("http://localhost:5173");
  assert.equal(result.nextCalled, true);
  assert.equal(result.statusCode, 200);
});

test("untrusted browser origin is rejected", () => {
  const result = invokeOrigin("https://attacker.example");
  assert.equal(result.nextCalled, false);
  assert.equal(result.statusCode, 403);
  assert.equal(result.body.error.code, "UNTRUSTED_ORIGIN");
});

test("opaque null origin is rejected", () => {
  const result = invokeOrigin("null");
  assert.equal(result.statusCode, 403);
});

test("requests without Origin remain supported for non-browser clients", () => {
  const result = invokeOrigin(undefined);
  assert.equal(result.nextCalled, true);
});

test("refresh cookie uses HttpOnly, scoped path and configured SameSite", () => {
  const options = refreshCookieOptions();
  assert.equal(options.httpOnly, true);
  assert.equal(options.path, "/api/auth");
  assert.ok(["lax", "strict", "none"].includes(options.sameSite));
});

test("refresh and logout reject an untrusted browser origin before database access", async () => {
  const app = createApp();
  for (const route of ["/api/auth/refresh", "/api/auth/logout"]) {
    const response = await request(app).post(route).set("Origin", "https://attacker.example");
    assert.equal(response.status, 403);
    assert.equal(response.body.error.code, "UNTRUSTED_ORIGIN");
  }
});
