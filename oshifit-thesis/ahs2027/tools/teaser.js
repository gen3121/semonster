// 使い方：oshifit-thesis/ahs2027/tools で node teaser.js。出力は figs/（コミットしない）。make_figs.py で図にする
// Compact English teaser parts: proposal card (without the evidence paragraphs), the two avatars, and the predictions card
const path=require("path"),fs=require("fs"),os=require("os");
const {chromium}=require("/opt/node22/lib/node_modules/playwright");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"of-teaser-"));
fs.cpSync("/home/user/semonster/oshifit-study/public",dir,{recursive:true});
const cfg=path.join(dir,"config.js");
fs.writeFileSync(cfg,fs.readFileSync(cfg,"utf8").replace(/window\.OSHIFIT_MODE = .*$/m,'window.OSHIFIT_MODE = "demo";').replace("enabled: true,","enabled: false,"));
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:960,height:1400},deviceScaleFactor:3});const p=await ctx.newPage();p.on("dialog",d=>d.accept());
 await p.goto("file://"+path.join(dir,"index.html")+"?lang=en");await p.waitForTimeout(400);
 await p.click("#ed-fill");await p.evaluate(()=>location.hash="future");await p.waitForTimeout(500);
 const off=await p.$("#ed-off");if(off)await off.click();await p.waitForTimeout(2500);
 await p.addStyleTag({content:".ev>p:not(.ev-h),.ev-ref,#combos,.dock,.pickrow{display:none!important}.app.pc2 .col.side{position:static!important}"});
 await p.waitForTimeout(500);
 const shot=async(sel,f)=>{const e=await p.$(sel);await e.screenshot({path:"figs/"+f});};
 await shot("section.card.plan","t_plan.png");await shot("section.futures","t_av.png");
 const cards=await p.$$(".col.side section.card");await cards[cards.length-1].screenshot({path:"figs/t_pred.png"});
 await b.close();console.log("ok");
})();
