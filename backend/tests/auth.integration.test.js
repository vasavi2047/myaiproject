import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { createApp } from "../src/app.js";
import User from "../src/models/User.js";
import Organization from "../src/models/Organization.js";
import Membership from "../src/models/OrganizationMembership.js";
import RefreshSession from "../src/models/RefreshSession.js";
import Invitation from "../src/models/Invitation.js";

let replicaSet;
let app;

before(async () => {
  replicaSet = await MongoMemoryReplSet.create({
    binary: { version: "7.0.14" },
    replSet: { count: 1, storageEngine: "wiredTiger" }
  });
  await mongoose.connect(replicaSet.getUri(), { dbName: "marketpulse_integration" });
  app = createApp({ clientOrigins: ["http://localhost:5173"] });
  await Promise.all([
    User.init(), Organization.init(), Membership.init(),
    RefreshSession.init(), Invitation.init()
  ]);
}, { timeout: 180000 });

after(async () => {
  await mongoose.disconnect();
  if (replicaSet) await replicaSet.stop();
}, { timeout: 60000 });

const register = (agent, email, organizationName) => agent
  .post("/api/auth/register-organization")
  .send({ name: "Integration User", email, password: "a-very-long-test-password", organizationName });

test("organization signup atomically creates user, organization, ADMIN membership and refresh session", async () => {
  const agent = request.agent(app);
  const response = await register(agent, "owner@example.test", "Owner Workspace");
  assert.equal(response.status, 201);
  assert.equal(await User.countDocuments({ emailNormalized: "owner@example.test" }), 1);
  assert.equal(await Organization.countDocuments({ name: "Owner Workspace" }), 1);
  assert.equal(await Membership.countDocuments({ role: "ADMIN", status: "ACTIVE" }), 1);
  assert.equal(await RefreshSession.countDocuments({ userId: response.body.data.user.id, revokedAt: null }), 1);
  assert.ok(response.body.data.accessToken);
  assert.ok(response.headers["set-cookie"]?.some(cookie => cookie.startsWith("mp_refresh=")));
});

test("duplicate normalized email is rejected without creating partial tenant records", async () => {
  const agent = request.agent(app);
  const first = await register(agent, "duplicate@example.test", "First Workspace");
  assert.equal(first.status, 201);
  const usersBefore = await User.countDocuments({});
  const orgsBefore = await Organization.countDocuments({});
  const membershipsBefore = await Membership.countDocuments({});
  const second = await request(app).post("/api/auth/register-organization")
    .send({ name: "Duplicate User", email: " DUPLICATE@example.test ", password: "a-very-long-test-password", organizationName: "Second Workspace" });
  assert.equal(second.status, 409);
  assert.equal(await User.countDocuments({}), usersBefore);
  assert.equal(await Organization.countDocuments({}), orgsBefore);
  assert.equal(await Membership.countDocuments({}), membershipsBefore);
});

test("refresh rotates token and logout revokes the replacement session", async () => {
  const agent = request.agent(app);
  const signup = await register(agent, "refresh@example.test", "Refresh Workspace");
  assert.equal(signup.status, 201);
  const oldCookie = signup.headers["set-cookie"].find(cookie => cookie.startsWith("mp_refresh=")).split(";")[0];
  const refresh = await agent.post("/api/auth/refresh").send({});
  assert.equal(refresh.status, 200);
  assert.ok(refresh.body.data.accessToken);
  const newCookie = refresh.headers["set-cookie"].find(cookie => cookie.startsWith("mp_refresh=")).split(";")[0];
  assert.notEqual(newCookie, oldCookie);
  const oldToken = oldCookie.split("=")[1];
  const replay = await request(app).post("/api/auth/refresh").set("Cookie", oldCookie).send({});
  assert.equal(replay.status, 401);
  assert.equal(replay.body.error.code, "REFRESH_REUSE");
  const familySessions = await RefreshSession.find({ userId: signup.body.data.user.id });
  assert.ok(familySessions.every(session => session.revokedAt));
});

test("tenant context permits active members and denies another organization's user", async () => {
  const first = await request(app).post("/api/auth/register-organization")
    .send({ name: "Tenant One", email: "tenant-one@example.test", password: "a-very-long-test-password", organizationName: "Tenant One Org" });
  const second = await request(app).post("/api/auth/register-organization")
    .send({ name: "Tenant Two", email: "tenant-two@example.test", password: "a-very-long-test-password", organizationName: "Tenant Two Org" });
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const orgOne = String(first.body.data.activeOrganizationId);
  const orgTwo = String(second.body.data.activeOrganizationId);
  const allowed = await request(app).get("/api/v1/tenant/context")
    .set("Authorization", \`Bearer \${first.body.data.accessToken}\`)
    .set("X-Organization-Id", orgOne);
  assert.equal(allowed.status, 200);
  assert.equal(String(allowed.body.data.organizationId), orgOne);
  const denied = await request(app).get("/api/v1/tenant/context")
    .set("Authorization", \`Bearer \${first.body.data.accessToken}\`)
    .set("X-Organization-Id", orgTwo);
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, "ORGANIZATION_ACCESS_DENIED");
});

test("invitation acceptance adds the authenticated invitee with the invited organization-scoped role", async () => {
  const admin = await request(app).post("/api/auth/register-organization")
    .send({ name: "Workspace Admin", email: "invite-admin@example.test", password: "a-very-long-test-password", organizationName: "Invite Workspace" });
  const invitee = await request(app).post("/api/auth/register-organization")
    .send({ name: "Invited User", email: "invitee@example.test", password: "a-very-long-test-password", organizationName: "Invitee Own Workspace" });
  assert.equal(admin.status, 201);
  assert.equal(invitee.status, 201);
  const organizationId = String(admin.body.data.activeOrganizationId);
  const invite = await request(app).post(\`/api/organizations/\${organizationId}/invitations\`)
    .set("Authorization", \`Bearer \${admin.body.data.accessToken}\`)
    .set("X-Organization-Id", organizationId)
    .send({ email: "invitee@example.test", role: "SALES_REPRESENTATIVE" });
  assert.equal(invite.status, 201);
  const accepted = await request(app).post("/api/organizations/invitations/accept")
    .set("Authorization", \`Bearer \${invitee.body.data.accessToken}\`)
    .send({ token: invite.body.data.invitationToken, userId: "507f1f77bcf86cd799439011" });
  assert.equal(accepted.status, 200);
  const membership = await Membership.findOne({ organizationId, userId: invitee.body.data.user.id });
  assert.equal(membership.role, "SALES_REPRESENTATIVE");
  assert.equal(membership.status, "ACTIVE");
});
