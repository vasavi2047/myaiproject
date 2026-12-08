import http from "node:http";
import {Server} from "socket.io";
import {createApp} from "./app.js";
import {env} from "./config/env.js";
import {connectDatabase} from "./config/database.js";
const app=createApp({clientOrigins:env.clientOrigins});
const httpServer=http.createServer(app);
const io=new Server(httpServer,{cors:{origin:env.clientOrigins,credentials:true}});
io.on("connection",socket=>{socket.emit("system:connected",{message:"MarketPulse real-time transport is available."});});
async function start(){if(env.mongoUri){await connectDatabase(env.mongoUri);console.log("MongoDB connected.");}else{console.warn("MONGODB_URI is not set. API starts without database connectivity; configure .env for database-backed features.");}httpServer.listen(env.port,()=>console.log(`MarketPulse API listening on http://localhost:${env.port}`));}
start().catch(error=>{console.error(error.message);process.exitCode=1;});
function shutdown(signal){console.log(`${signal} received; shutting down.`);httpServer.close(()=>process.exit(0));}
process.on("SIGINT",()=>shutdown("SIGINT"));process.on("SIGTERM",()=>shutdown("SIGTERM"));
export {app,httpServer,io};