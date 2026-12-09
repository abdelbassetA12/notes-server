const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const Template = require("../models/OutreachTemplate");
const JobLead = require("../models/JobLead");

router.use(auth);
router.get("/templates", async (req,res)=>{ try { res.json(await Template.find({user:req.user.id}).sort({updatedAt:-1})); } catch(e){res.status(500).json({error:e.message});} });
router.post("/templates", async(req,res)=>{ try { const t=await Template.create({...req.body,user:req.user.id});res.status(201).json(t); }catch(e){res.status(400).json({error:e.message});} });
router.put("/templates/:id", async(req,res)=>{ try {const t=await Template.findOneAndUpdate({_id:req.params.id,user:req.user.id},req.body,{new:true,runValidators:true});if(!t)return res.status(404).json({error:"Template not found"});res.json(t);}catch(e){res.status(400).json({error:e.message});} });
router.delete("/templates/:id",async(req,res)=>{const t=await Template.findOneAndDelete({_id:req.params.id,user:req.user.id});if(!t)return res.status(404).json({error:"Template not found"});res.json({success:true});});
router.post("/templates/:id/duplicate",async(req,res)=>{try{const old=await Template.findOne({_id:req.params.id,user:req.user.id});if(!old)return res.status(404).json({error:"Template not found"});const copy=await Template.create({user:req.user.id,name:old.name+" Copy",channel:old.channel,subject:old.subject,body:old.body,language:old.language || "en"});res.status(201).json(copy);}catch(e){res.status(400).json({error:e.message});}});
router.get("/leads",async(req,res)=>{try{const leads=await JobLead.find({user:req.user.id,archived:false}).sort({createdAt:-1}).limit(500);res.json(leads);}catch(e){res.status(500).json({error:e.message});}});
router.post("/leads/:id/history",async(req,res)=>{try{const lead=await JobLead.findOne({ _id:req.params.id,user:req.user.id});if(!lead)return res.status(404).json({error:"Lead not found"});lead.outreachHistory.push({templateName:req.body.templateName,channel:req.body.channel,message:req.body.message,notes:req.body.notes});if(req.body.status)lead.outreachStatus=req.body.status;await lead.save();res.json({success:true,lead});}catch(e){res.status(400).json({error:e.message});}});
module.exports=router;
