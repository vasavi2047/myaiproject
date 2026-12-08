import {Router} from "express";
import mongoose from "mongoose";
import Contact from "../models/Contact.js";
import Company from "../models/Company.js";
import {authenticate,requireTenant,allowRoles} from "../middleware/auth.js";
const router=Router(),WRITERS=["ADMIN","SALES_MANAGER"],READERS=["ADMIN","SALES_MANAGER","SALES_REPRESENTATIVE","MARKETING_MANAGER"];
const SORT=new Set(["firstName","lastName","email","designation","status","createdAt","updatedAt"]);
const STATUSES=["ACTIVE","INACTIVE"];
const fail=(res,status,code,message)=>res.status(status).json({success:false,error:{code,message}});
function escapeRegex(value){const special=".*+?^${}()|[]"+String.fromCharCode(92);return value.split("").map(ch=>special.includes(ch)?String.fromCharCode(92)+ch:ch).join("");}
function parse(body,partial=false){
 const allowed=["firstName","lastName","email","phone","designation","companyId","status"],input=body||{};
 if(Object.keys(input).some(k=>!allowed.includes(k)))return{error:"Only documented contact fields may be supplied; organizationId and audit fields are server-managed."};
 const v={};for(const k of allowed)if(Object.hasOwn(input,k))v[k]=input[k];
 for(const k of ["firstName","lastName"]){if(!partial&&!Object.hasOwn(v,k))return{error:k+" is required."};if(Object.hasOwn(v,k)){if(typeof v[k]!=="string"||!v[k].trim()||v[k].trim().length>80)return{error:k+" must be a non-empty string of at most 80 characters."};v[k]=v[k].trim();}}
 if(!partial&&!Object.hasOwn(v,"email"))return{error:"email is required."};
 if(Object.hasOwn(v,"email")){if(typeof v.email!=="string"||v.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()))return{error:"A valid email address is required."};v.email=v.email.trim().toLowerCase();v.emailNormalized=v.email;}
 for(const k of ["phone","designation"]){if(Object.hasOwn(v,k)){if(v[k]!=null&&(typeof v[k]!=="string"||v[k].trim().length>(k==="phone"?32:120)))return{error:k+" is invalid."};v[k]=v[k]?.trim()||null;}}
 if(!partial&&!Object.hasOwn(v,"companyId"))return{error:"companyId is required."};
 if(Object.hasOwn(v,"companyId")&&!mongoose.isValidObjectId(v.companyId))return{error:"companyId must be a valid identifier."};
 if(Object.hasOwn(v,"status")&&!STATUSES.includes(v.status))return{error:"status must be ACTIVE or INACTIVE."};
 return{value:v};
}
async function companyBelongsToTenant(companyId,organizationId){return Company.exists({_id:companyId,organizationId,archivedAt:null});}
router.use(authenticate,requireTenant);
router.post("/",allowRoles(...WRITERS),async(req,res,next)=>{try{
 const p=parse(req.body);if(p.error)return fail(res,400,"VALIDATION_ERROR",p.error);
 if(!await companyBelongsToTenant(p.value.companyId,req.tenant.organizationId))return fail(res,400,"INVALID_COMPANY","The selected company does not exist in this organization or is archived.");
 const doc=await Contact.create({...p.value,organizationId:req.tenant.organizationId,createdByMembershipId:req.tenant.membershipId,updatedByMembershipId:req.tenant.membershipId});
 return res.status(201).json({success:true,data:doc});
}catch(e){if(e.code===11000)return fail(res,409,"CONTACT_EMAIL_EXISTS","A contact with this email already exists in this organization.");return next(e);}});
router.get("/",allowRoles(...READERS),async(req,res,next)=>{try{
 const page=Number(req.query.page??1),limit=Number(req.query.limit??20);
 if(!Number.isInteger(page)||page<1||!Number.isInteger(limit)||limit<1||limit>100)return fail(res,400,"INVALID_PAGINATION","page must be positive and limit must be between 1 and 100.");
 const filter={organizationId:req.tenant.organizationId,archivedAt:null};
 if(req.query.status){if(!STATUSES.includes(req.query.status))return fail(res,400,"VALIDATION_ERROR","status filter is invalid.");filter.status=req.query.status;}
 if(req.query.companyId){if(!mongoose.isValidObjectId(req.query.companyId))return fail(res,400,"VALIDATION_ERROR","companyId filter is invalid.");filter.companyId=req.query.companyId;}
 if(req.query.search){const q=escapeRegex(String(req.query.search).trim().slice(0,80));if(q)filter.$or=["firstName","lastName","email","designation"].map(k=>({[k]:{$regex:q,$options:"i"}}));}
 const sortBy=String(req.query.sortBy||"createdAt"),order=req.query.sortOrder||"desc";
 if(!SORT.has(sortBy)||!["asc","desc"].includes(order))return fail(res,400,"INVALID_SORT","sortBy or sortOrder is invalid.");
 const [data,total]=await Promise.all([
  Contact.find(filter).sort({[sortBy]:order==="asc"?1:-1,_id:1}).skip((page-1)*limit).limit(limit).populate({path:"companyId",match:{organizationId:req.tenant.organizationId,archivedAt:null},select:"name website industry"}).lean(),
  Contact.countDocuments(filter)
 ]);
 const visible=data.filter(item=>item.companyId);
 return res.json({success:true,data:visible,pagination:{page,limit,total:visible.length===data.length?total:visible.length,totalPages:Math.ceil((visible.length===data.length?total:visible.length)/limit)}});
}catch(e){return next(e);}});
router.get("/:id",allowRoles(...READERS),async(req,res,next)=>{try{
 if(!mongoose.isValidObjectId(req.params.id))return fail(res,400,"INVALID_CONTACT_ID","Contact identifier is invalid.");
 const doc=await Contact.findOne({_id:req.params.id,organizationId:req.tenant.organizationId,archivedAt:null}).populate({path:"companyId",match:{organizationId:req.tenant.organizationId,archivedAt:null},select:"name website industry"}).lean();
 if(!doc||!doc.companyId)return fail(res,404,"CONTACT_NOT_FOUND","Contact not found.");
 return res.json({success:true,data:doc});
}catch(e){return next(e);}});
router.patch("/:id",allowRoles(...WRITERS),async(req,res,next)=>{try{
 if(!mongoose.isValidObjectId(req.params.id))return fail(res,400,"INVALID_CONTACT_ID","Contact identifier is invalid.");
 const p=parse(req.body,true);if(p.error||!Object.keys(p.value||{}).length)return fail(res,400,"VALIDATION_ERROR",p.error||"At least one editable field is required.");
 if(p.value.companyId&&!await companyBelongsToTenant(p.value.companyId,req.tenant.organizationId))return fail(res,400,"INVALID_COMPANY","The selected company does not exist in this organization or is archived.");
 const doc=await Contact.findOneAndUpdate({_id:req.params.id,organizationId:req.tenant.organizationId,archivedAt:null},{$set:{...p.value,updatedByMembershipId:req.tenant.membershipId}},{new:true,runValidators:true}).populate({path:"companyId",match:{organizationId:req.tenant.organizationId,archivedAt:null},select:"name website industry"});
 if(!doc)return fail(res,404,"CONTACT_NOT_FOUND","Contact not found.");
 return res.json({success:true,data:doc});
}catch(e){if(e.code===11000)return fail(res,409,"CONTACT_EMAIL_EXISTS","A contact with this email already exists in this organization.");return next(e);}});
router.delete("/:id",allowRoles(...WRITERS),async(req,res,next)=>{try{
 if(!mongoose.isValidObjectId(req.params.id))return fail(res,400,"INVALID_CONTACT_ID","Contact identifier is invalid.");
 const doc=await Contact.findOneAndUpdate({_id:req.params.id,organizationId:req.tenant.organizationId,archivedAt:null},{$set:{archivedAt:new Date(),updatedByMembershipId:req.tenant.membershipId}},{new:true});
 if(!doc)return fail(res,404,"CONTACT_NOT_FOUND","Contact not found.");
 return res.json({success:true,data:{id:doc._id,archivedAt:doc.archivedAt}});
}catch(e){return next(e);}});
export default router;
