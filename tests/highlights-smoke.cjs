const { chromium }=require("playwright");
const assert=require("node:assert/strict");
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve("_site");
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,"."+new URL(req.url,"http://127.0.0.1").pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(404);res.end();return;}
 const ext=path.extname(file),types={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml"};
 fs.readFile(file,(err,buf)=>{res.writeHead(err?404:200,{"Content-Type":types[ext]||"application/octet-stream"});res.end(err?"Not found":buf);});
});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const origin="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch();
 try{for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile});
  const device=mobile?"mobile":"desktop", errors=[];page.on("pageerror",e=>errors.push(e.message));
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("virsliga-career-v1")));
  await page.goto(origin+"/index.html");assert(await page.locator(".online-soon").isDisabled());await page.screenshot({path:"screenshots/simple-menu-"+device+".png"});
  await page.locator("a[href='career.html']").click();await page.selectOption("#career-club","goldingen");
  await page.click("#advance-fixture");await page.click("#play-highlight");
  await page.waitForSelector("#penalties.active");assert.equal((await read()).results.r1m1,undefined);
  await page.click("#pk-leave");await page.waitForURL("**/career.html");assert.equal((await read()).pending,null);assert.equal(Object.keys((await read()).results).length,0);
  await page.click("#play-highlight");const highlightUrl=page.url();
  await page.reload();await page.waitForSelector("#penalties.active");assert.equal(Object.keys((await read()).results).length,0);
  await page.waitForSelector("#penalties.overview[data-match-phase=intro]");
  const initial=await page.locator("#pk-score").innerText(), first=await page.locator("#pk-pitch").evaluate(c=>c.toDataURL());
  await page.waitForFunction(old=>document.querySelector("#pk-score").textContent!==old,initial);
  const second=await page.locator("#pk-pitch").evaluate(c=>c.toDataURL());assert.notEqual(first,second);
  await page.screenshot({path:"screenshots/match-overview-"+device+".png"});
  await page.waitForSelector("#penalties[data-match-phase=receive]");
  await page.screenshot({path:"screenshots/receiving-"+device+".png"});
  await page.waitForSelector("#penalties[data-match-phase=ready][data-chance-kind=open]");
  assert(await page.locator("#pk-pass").isVisible());assert.match(await page.locator("#pk-match-label").innerText(),/Open-play/i);
  await page.screenshot({path:"screenshots/highlight-"+device+".png"});
  if(mobile){
   const cdp=await page.context().newCDPSession(page),box=await page.locator("#pk-shoot").boundingBox(),finger={x:box.x+box.width/2,y:box.y+box.height/2};
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[finger]});
   await page.waitForFunction(()=>parseInt(document.querySelector("#pk-percent").textContent)>=60);
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  }else{
   assert.equal(await page.getAttribute("#pk-mouse","aria-pressed"),"true");await page.click("#pk-pass");assert.equal(await page.getAttribute("#pk-pass","aria-pressed"),"true");await page.mouse.move(830,250);await page.mouse.down();
   await page.waitForFunction(()=>parseInt(document.querySelector("#pk-percent").textContent)>=60);await page.screenshot({path:"screenshots/open-play-pass-charge.png"});await page.mouse.up();
  }
  await page.waitForSelector("#penalties[data-match-phase=result]");
  await page.screenshot({path:"screenshots/open-play-result-"+device+".png"});
  await page.waitForSelector("#penalties.overview[data-match-phase=outro]");
  await page.waitForSelector("#pk-final:not([hidden])");assert.match(await page.textContent("#pk-score"),/90'/);
  assert.equal(Object.keys((await read()).results).length,0); // do not credit until save
  await page.click("#pk-back");await page.waitForURL("**/career.html");const saved=await read();
  assert.equal(Object.keys(saved.results).length,2);assert.equal(Object.keys(saved.highlights).length,1);assert.equal(saved.pending,null);
  const result=Object.values(saved.highlights)[0];assert((mobile?["Goal","Miss","Saved","Blocked"]:["Assist","Pass completed","Intercepted","Missed pass"]).includes(result));
  assert.match(await page.textContent("#season-progress"),/1 \/ 10/);
  await page.goto(highlightUrl);await page.waitForURL("**/career.html");assert.deepEqual(await read(),saved);
  await page.reload();assert.deepEqual(await read(),saved);
  await page.screenshot({path:"screenshots/career-result-"+device+".png",fullPage:true});
  if(!mobile){
    // Use the canonical simulation model for test setup, then exercise the actual rare penalty screen.
    await page.evaluate(()=>{const C=CareerModel;let s=C.restore(JSON.parse(localStorage.getItem("virsliga-career-v1")));while(C.nextRound(s)){s=C.advance(s,C.nextRound(s).day);if(C.highlight(s)?.kind==="penalty")break;s=C.simulate(s);}localStorage.setItem("virsliga-career-v1",JSON.stringify(s));});
    await page.reload();await page.click("#play-highlight");await page.waitForSelector("#penalties[data-chance-kind=penalty][data-match-phase=ready]");assert(await page.locator("#pk-pass").isHidden());
    await page.screenshot({path:"screenshots/rare-penalty-desktop.png"});await page.click("#pk-leave");await page.waitForURL("**/career.html");
  }
  assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);server.close();process.exitCode=1;});
