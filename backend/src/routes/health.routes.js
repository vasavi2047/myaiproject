import {Router} from "express";
import {getDatabaseStatus} from "../config/database.js";
const router=Router();
router.get("/",(req,res)=>{res.status(200).json({success:true,data:{service:"marketpulse-api",status:"ok",database:getDatabaseStatus(),timestamp:new Date().toISOString()}});});
export default router;