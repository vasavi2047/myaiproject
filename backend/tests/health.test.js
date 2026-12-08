import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import {createApp} from "../src/app.js";
const app=createApp({clientOrigins:["http://localhost:5173"]});
test("health endpoint returns service and database state without secrets",async()=>{const response=await request(app).get("/api/health");assert.equal(response.status,200);assert.equal(response.body.success,true);assert.equal(response.body.data.service,"marketpulse-api");assert.equal(response.body.data.status,"ok");assert.equal(typeof response.body.data.database,"string");assert.equal("mongoUri" in response.body.data,false);});
test("unknown route returns standard not-found response",async()=>{const response=await request(app).get("/not-a-real-route");assert.equal(response.status,404);assert.equal(response.body.success,false);assert.equal(response.body.error.code,"NOT_FOUND");});