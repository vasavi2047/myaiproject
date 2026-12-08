import test from "node:test";
import assert from "node:assert/strict";

test("organization email validation regex accepts a normal email", () => {
  const validEmail = /^\\S+@\\S+\\.\\S+$/;
  assert.equal(validEmail.test("vasavi@example.com"), true);
  assert.equal(validEmail.test("invalid-email"), false);
});

test("MongoDB ObjectId validation regex accepts 24 hexadecimal characters", () => {
  const objectId = /^[a-f\\d]{24}$/i;
  assert.equal(objectId.test("507f1f77bcf86cd799439011"), true);
  assert.equal(objectId.test("not-an-object-id-000000"), false);
});
