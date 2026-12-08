import dotenv from "dotenv";
dotenv.config({path:process.env.ENV_FILE||"../.env"});
dotenv.config();
const port=Number(process.env.PORT||5000);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error("PORT must be a valid TCP port between 1 and 65535.");
export const env=Object.freeze({nodeEnv:process.env.NODE_ENV||"development",port,mongoUri:process.env.MONGODB_URI||"",clientOrigins:(process.env.CLIENT_ORIGIN||"http://localhost:5173").split(",").map(x=>x.trim()).filter(Boolean)});