import mongoose from "mongoose";
const schema=new mongoose.Schema({
 organizationId:{type:mongoose.Schema.Types.ObjectId,ref:"Organization",required:true},
 companyId:{type:mongoose.Schema.Types.ObjectId,ref:"Company",required:true},
 firstName:{type:String,required:true,trim:true,maxlength:80},
 lastName:{type:String,required:true,trim:true,maxlength:80},
 email:{type:String,required:true,trim:true,lowercase:true,maxlength:254},
 emailNormalized:{type:String,required:true,trim:true,lowercase:true},
 phone:{type:String,trim:true,default:null,maxlength:32},
 designation:{type:String,trim:true,default:null,maxlength:120},
 status:{type:String,enum:["ACTIVE","INACTIVE"],default:"ACTIVE"},
 archivedAt:{type:Date,default:null},
 createdByMembershipId:{type:mongoose.Schema.Types.ObjectId,ref:"OrganizationMembership",required:true},
 updatedByMembershipId:{type:mongoose.Schema.Types.ObjectId,ref:"OrganizationMembership",required:true}
},{timestamps:true});
schema.index({organizationId:1,emailNormalized:1},{unique:true});
schema.index({organizationId:1,companyId:1,archivedAt:1});
schema.index({organizationId:1,status:1,createdAt:-1});
schema.index({organizationId:1,lastName:1,firstName:1});
export default mongoose.models.Contact||mongoose.model("Contact",schema);
