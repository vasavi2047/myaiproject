import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import healthRoutes from "./routes/health.routes.js";
import {notFoundHandler,errorHandler} from "./middleware/error-handler.js";
export function createApp({clientOrigins=["http://localhost:5173"]}={}){const app=express();app.disable("x-powered-by");app.use(helmet());app.use(cors({origin(origin,callback){if(!origin||clientOrigins.includes(origin))return callback(null,true);return callback(new Error("Origin is not allowed by CORS."));},credentials:true}));app.use(express.json({limit:"1mb"}));app.use(express.urlencoded({extended:false,limit:"1mb"}));app.use("/api",rateLimit({windowMs:60000,limit:120,standardHeaders:"draft-7",legacyHeaders:false}));app.use("/api/health",healthRoutes);app.use("/api/v1",(req,res)=>res.status(501).json({success:false,error:{code:"NOT_IMPLEMENTED",message:"Versioned business endpoints will be added in subsequent milestones."}}));app.use(notFoundHandler);app.use(errorHandler);return app;}