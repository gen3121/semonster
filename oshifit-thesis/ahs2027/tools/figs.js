// 使い方：oshifit-thesis/ahs2027/tools で node figs.js（Playwright が要る）。出力は figs/（コミットしない）
// English screenshots for the AHs figures (demo mode, editor bar closed)
const path=require("path"),fs=require("fs"),os=require("os");
const {chromium}=require("/opt/node22/lib/node_modules/playwright");
const OUT=path.join(__dirname,"figs");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"of-fig-"));
fs.cpSync("/home/user/semonster/oshifit-study/public",dir,{recursive:true});
const cfg=path.join(dir,"config.js");
fs.writeFileSync(cfg,fs.readFileSync(cfg,"utf8").replace(/window\.OSHIFIT_MODE = .*$/m,'window.OSHIFIT_MODE = "demo";').replace("enabled: true,","enabled: false,"));
const url="file://"+path.join(dir,"index.html")+"?lang=en";
async function open(b,w,h){const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2});const p=await ctx.newPage();p.on("dialog",d=>d.accept());await p.goto(url);await p.waitForTimeout(400);return p}
async function go(p,v){await p.evaluate(v=>location.hash=v,v);await p.waitForTimeout(500);await p.evaluate(()=>window.scrollTo(0,0));}
async function closeBar(p){const o=await p.$("#ed-off");if(o){await o.click();await p.waitForTimeout(300);}await p.evaluate(()=>{const t=document.querySelector(".toast,#toast");if(t)t.remove()});}
(async()=>{
 const b=await chromium.launch();
 // phone screens
 let p=await open(b,390,610);
 await go(p,"q"); await closeBar(p); await p.waitForTimeout(2500); await p.screenshot({path:OUT+"/a_q.png"});
 await p.goto(url); await p.waitForTimeout(400); await p.click("#ed-fill"); await p.waitForTimeout(300);
 for(const v of ["analysis","future","home"]){await go(p,v);await closeBar(p);await p.waitForTimeout(2500);await p.screenshot({path:OUT+"/"+v+".png"});await p.goto(url+"#"+v);await p.waitForTimeout(400);}
 // wide teaser
 p=await open(b,1160,1280); await p.click("#ed-fill"); await go(p,"future"); await closeBar(p); await p.waitForTimeout(2500);
 // teaser: leave out the combinations panel and keep the buttons in the page flow, so the two futures sit side by side
 await p.addStyleTag({content:"#combos{display:none!important}.dock{position:static!important}"}); await p.waitForTimeout(400);
 await p.screenshot({path:OUT+"/teaser.png",fullPage:true});
 await b.close(); console.log("done");
})();
