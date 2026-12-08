import test,{before,after} from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import {MongoMemoryReplSet} from "mongodb-memory-server";
import {createApp} from "../src/app.js";
import User from "../src/models/User.js";
import Organization from "../src/models/Organization.js";
import Membership from "../src/models/OrganizationMembership.js";
import RefreshSession from "../src/models/RefreshSession.js";
import Invitation from "../src/models/Invitation.js";
import Company from "../src/models/Company.js";
let repl,app;
before(async()=>{repl=await MongoMemoryReplSet.create({binary:{version:"7.0.14"},replSet:{count:1,storageEngine:"wiredTiger"}});await mongoose.connect(repl.getUri(),{dbName:"marketpulse_companies"});app=createApp();await Promise.all([User.init(),Organization.init(),Membership.init(),RefreshSession.init(),Invitation.init(),Company.init()]);},{timeout:180000});
after(async()=>{await mongoose.disconnect();if(repl)await repl.stop();},{timeout:60000});
async function workspace(email,name){const r=await request(app).post("/api/auth/register-organization").send({name:"Test User",email,password:"a-very-long-test-password",organizationName:name});assert.equal(r.status,201);return{token:r.body.data.accessToken,org:String(r.body.data.activeOrganizationId)};}
function call(method,path,w){return request(app)[method](path).set("Authorization","Bearer "+w.token).set("X-Organization-Id",w.org);}
test("companies CRUD, tenant isolation, pagination, validation and soft archive",async()=>{
 const a=await workspace("co-a@example.test","Org A"),b=await workspace("co-b@example.test","Org B");
 const made=await call("post","/api/v1/companies",a).send({name:"Acme Systems",website:"www.acme.example",industry:"Technology",employeeCount:75,companySize:"MEDIUM"});
 assert.equal(made.status,201);assert.equal(made.body.data.intentScore,0);assert.equal(String(made.body.data.organizationId),a.org);
 const injection=await call("post","/api/v1/companies",a).send({name:"Bad",organizationId:b.org,intentScore:100});assert.equal(injection.status,400);
 const list=await call("get","/api/v1/companies?page=1&limit=1&search=Acme",a);assert.equal(list.status,200);assert.equal(list.body.pagination.total,1);
 const isolated=await call("get","/api/v1/companies",b);assert.equal(isolated.body.pagination.total,0);
 const cross=await call("get","/api/v1/companies/"+made.body.data._id,b);assert.equal(cross.status,404);
 const update=await call("patch","/api/v1/companies/"+made.body.data._id,a).send({industry:"Software"});assert.equal(update.status,200);assert.equal(update.body.data.industry,"Software");
 const archived=await call("delete","/api/v1/companies/"+made.body.data._id,a);assert.equal(archived.status,200);
 const after=await call("get","/api/v1/companies",a);assert.equal(after.body.pagination.total,0);
 const detail=await call("get","/api/v1/companies/"+made.body.data._id,a);assert.equal(detail.status,404);
});
test("company create rejects Sales Representative role",async()=>{
 const admin=await workspace("co-admin@example.test","Admin Org"),rep=await workspace("co-rep@example.test","Rep Org");
 const invite=await call("post","/api/organizations/"+admin.org+"/invitations",admin).send({email:"co-rep@example.test",role:"SALES_REPRESENTATIVE"});assert.equal(invite.status,201);
 const accepted=await request(app).post("/api/organizations/invitations/accept").set("Authorization","Bearer "+rep.token).send({token:invite.body.data.invitationToken});assert.equal(accepted.status,200);
 const denied=await call("post","/api/v1/companies",{token:rep.token,org:admin.org}).send({name:"Nope"});assert.equal(denied.status,403);assert.equal(denied.body.error.code,"FORBIDDEN");
});
