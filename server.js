
// @ts-nocheck
const express=require("express");
const cors=require("cors");
const app=express();
app.use(cors());
app.use(express.json());
app.get("/",(_req,res)=>{
res.send("NEXORA AI Backend is Running!");
});
app.post("/chat",async(req,res)=>{
const message=req.body.message;
res.json({reply:"NEXORA AI received your message: "+message});
});
const PORT=process.env.PORT||3000;
app.listen(PORT,()=>{
console.log("NEXORA AI Server Running on "+PORT);
});
