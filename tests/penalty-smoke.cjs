const { chromium }=require("playwright");
const assert=require("node:assert/strict");
const { pathToFileURL }=require("node:url");
const { resolve }=require("node:path");

async function play(browser,mobile) {
  const device=mobile?"mobile":"desktop";
  const page=await browser.newPage({
    viewport:mobile?{width:390,height:844}:{width:1280,height:800},
    hasTouch:mobile,isMobile:mobile
  });
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  const click=selector=>mobile?page.tap(selector):page.click(selector);
  await page.goto(pathToFileURL(resolve("_site/index.html")).href);
  await page.selectOption("#club-select","FS Jelgava");
  await click("#open-penalties");
  assert.equal(await page.innerText("#pk-team"),"FS Jelgava");
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
  const box=await page.locator("#pk-shoot").boundingBox();
  const finger={id:1,x:box.x+box.width/2,y:box.y+box.height/2};
  for(let i=0;i<5;i++){
    await page.waitForFunction(()=>!document.querySelector("#pk-shoot").disabled);
    if(!mobile) await page.keyboard.down(i%2?"ArrowLeft":"ArrowRight");
    if(mobile){
      await touch("touchStart",finger);
      const aim={id:2,x:195,y:345};
      await touch("touchStart",finger,aim);
      await touch("touchMove",finger,{...aim,x:i%2?87:305,y:313});
    } else await page.keyboard.down("Space");
    await page.waitForFunction(()=>parseInt(document.querySelector("#pk-percent").textContent)>=57);
    if(i===0) await page.screenshot({path:"screenshots/penalty-"+device+".png"});
    if(mobile) await touch("touchEnd");
    else {
      await page.keyboard.up("Space");
      await page.keyboard.up(i%2?"ArrowLeft":"ArrowRight");
    }
    await page.waitForFunction(n=>document.querySelectorAll("#pk-dots .Goal,#pk-dots .Saved,#pk-dots .Miss").length===n,i+1);
    assert.match(await page.textContent("#pk-feedback"),/GOAL!|Miss|Saved/);
  }
  await page.waitForSelector("#pk-final:not([hidden])");
  const goals=await page.locator("#pk-dots .Goal").count();
  assert.equal(await page.textContent("#pk-total"),goals+" / 5 goals");
  await click("#pk-again");
  assert.equal(await page.textContent("#pk-score"),"0 / 5");
  await click("#pk-leave");
  assert(await page.isVisible("#main-menu"));
  await click("#open-penalties");
  if(mobile) await click("#pk-leave");
  else await page.keyboard.press("Escape");
  assert(await page.isVisible("#main-menu"));
  assert.deepEqual(errors,[]);
  console.log(device,"five penalties, replay and exit passed");
  await page.close();
}
(async()=>{
  const browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
  try { for(const mobile of [false,true]) await play(browser,mobile); }
  finally {await browser.close();}
})();
