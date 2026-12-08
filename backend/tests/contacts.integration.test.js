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
import Contact from "../src/models/Contact.js";
let repl,app;
before(async()=>{repl=await MongoMemoryReplSet.create({binary:{version:"7.0.14"},replSet:{count:1,storageEngine:"wiredTiger"}});await mongoose.connect(repl.getUri(),{dbName:"marketpulse_contacts"});app=createApp();await Promise.all([User.init(),Organization.init(),Membership.init(),RefreshSession.init(),Invitation.init(),Company.init(),Contact.init()]);},{timeout:180000});
after(async()=>{await mongoose.disconnect();if(repl)await repl.stop();},{timeout:60000});
async function workspace(email,name){const r=await request(app).post("/api/auth/register-organization").send({name:"Test User",email,password:"a-very-long-test-password",organizationName:name});assert.equal(r.status,201);return{token:r.body.data.accessToken,org:String(r.body.data.activeOrganizationId)};}
function call(method,path,w){return request(app)[method](path).set("Authorization","Bearer "+w.token).set("X-Organization-Id",w.org);}
async function makeCompany(w,name="Acme"){const r=await call("post","/api/v1/companies",w).send({name});assert.equal(r.status,201);return r.body.data;}
test("contacts CRUD, tenant-scoped company references, duplicate email and soft archive",async()=>{
 const a=await workspace("contact-a@example.test","Contact A"),b=await workspace("contact-b@example.test","Contact B");
 const companyA=await makeCompany(a),companyB=await makeCompany(b);
 const made=await call("post","/api/v1/contacts",a).send({firstName:"Asha",lastName:"Rao",email:"asha@example.test",phone:"9876543210",designation:"Director",companyId:companyA._id});
 assert.equal(made.status,201);assert.equal(made.body.data.email,"asha@example.test");assert.equal(String(made.body.data.organizationId),a.org);
 const invalidRef=await call("post","/api/v1/contacts",a).send({firstName:"Other",lastName:"Tenant",email:"other@example.test",companyId:companyB._id});assert.equal(invalidRef.status,400);
 const injected=await call("post","/api/v1/contacts",a).send({firstName:"Bad",lastName:"Payload",email:"bad@example.test",companyId:companyA._id,organizationId:b.org,createdByMembershipId:"000000000000000000000000"});assert.equal(injected.status,400);
 const duplicate=await call("post","/api/v1/contacts",a).send({firstName:"Asha",lastName:"Duplicate",email:"ASHA@example.test",companyId:companyA._id});assert.equal(duplicate.status,409);
 const listed=await call("get","/api/v1/contacts?search=Asha&page=1&limit=10",a);assert.equal(listed.status,200);assert.equal(listed.body.pagination.total,1);assert.equal(String(listed.body.data[0].companyId._id),String(companyA._id));
 const cross=await call("get","/api/v1/contacts/"+made.body.data._id,b);assert.equal(cross.status,404);
 const update=await call("patch","/api/v1/contacts/"+made.body.data._id,a).send({designation:"VP"});assert.equal(update.status,200);assert.equal(update.body.data.designation,"VP");
 const archive=await call("delete","/api/v1/contacts/"+made.body.data._id,a);assert.equal(archive.status,200);
 const after=await call("get","/api/v1/contacts",a);assert.equal(after.body.pagination.total,0);
});
