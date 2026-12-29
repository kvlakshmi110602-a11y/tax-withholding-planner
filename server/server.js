"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const {DEFAULT_PLAN,analyze,sensitivity,createStore}=require("../lib/tax");
const store=createStore(); const PORT=process.env.PORT||3037;
const indexHtml=path.join(__dirname,"..","public","index.html");
function send(res,s,b,t="application/json"){res.writeHead(s,{"Content-Type":t});res.end(t==="application/json"?JSON.stringify(b):b);}
function readBody(req){return new Promise(r=>{let d="";req.on("data",c=>{d+=c;if(d.length>1e6)req.destroy();});req.on("end",()=>{try{r(JSON.parse(d||"{}"));}catch{r(null);}});});}
const server=http.createServer(async(req,res)=>{const url=new URL(req.url,"http://localhost");try{
 if(req.method==="GET"&&url.pathname==="/")return send(res,200,fs.readFileSync(indexHtml,"utf8"),"text/html; charset=utf-8");
 if(req.method==="GET"&&url.pathname==="/api/defaults")return send(res,200,{defaultPlan:DEFAULT_PLAN});
 if(req.method==="POST"&&url.pathname==="/api/analyze"){const b=await readBody(req);if(!b)return send(res,400,{error:"Invalid JSON"});return send(res,200,{analysis:analyze(b),sensitivity:sensitivity(b)});}
 if(req.method==="GET"&&url.pathname==="/api/scenarios")return send(res,200,{scenarios:store.list()});
 if(req.method==="POST"&&url.pathname==="/api/scenarios"){const b=await readBody(req);if(!b)return send(res,400,{error:"Invalid JSON"});return send(res,201,{scenario:store.add(b.name,b.plan||{})});}
 const del=url.pathname.match(/^\/api\/scenarios\/(\d+)$/);
 if(req.method==="DELETE"&&del)return store.remove(del[1])?send(res,200,{deleted:true}):send(res,404,{error:"Not found"});
 return send(res,404,{error:"Not found"});
}catch(err){if(err.errors)return send(res,400,{error:"Validation failed",fields:err.errors});return send(res,500,{error:"Server error"});}});
if(require.main===module)server.listen(PORT,()=>console.log(`Tax Withholding Planner on http://localhost:${PORT}`));
module.exports=server;
