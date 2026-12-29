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
  await click("#game-settings summary");
  await page.selectOption("#club-select","FS Jelgava");
  await click("#game-settings summary");
  await click("#open-penalties");
  assert.equal(await page.innerText("#pk-team"),"FS Jelgava");
  const cdp=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints});
  const box=mobile?await page.locator("#pk-shoot").boundingBox():null;
  const finger=mobile?{id:1,x:box.x+box.width/2,y:box.y+box.height/2}:null;
  const held=()=>page.waitForFunction(()=>parseInt(document.querySelector("#pk-percent").textContent)>=15);
  const completed=page.locator("#pk-dots .Goal,#pk-dots .Saved,#pk-dots .Miss");
  async function checkCancelled(count=0){
    await page.waitForFunction(()=>document.querySelector("#pk-percent").textContent==="0%");
    assert.equal(await completed.count(),count);
    assert(await page.isEnabled("#pk-mouse"));
    assert(await page.isEnabled("#pk-buttons"));
  }
  // Check the yellow centre of the painted target, not private game state.
  const reticle=(x,y)=>page.waitForFunction(([x,y])=>{
    const pixel=document.querySelector("#pk-pitch").getContext("2d").getImageData(x,y,1,1).data;
    return pixel[0]===250 && pixel[1]===255 && pixel[2]===145;
  },[x,y],{timeout:1500});
  assert.equal(await page.getAttribute(mobile?"#pk-buttons":"#pk-mouse","aria-pressed"),"true");
  if(mobile){
    await click("#pk-style");assert.equal(await page.getAttribute("#pk-style","aria-pressed"),"true");await click("#pk-style");
    await touch("touchStart",finger);
    await held();
    await touch("touchCancel");
    await checkCancelled();
  } else {
    // Desktop starts with mouse aim. The displayed reticle follows opposite goal corners.
    await page.mouse.move(455,285);await reticle(455,285);
    await page.mouse.move(830,250);await reticle(830,250);
    const playerX=()=>page.evaluate(()=>{
      const c=document.querySelector("#pk-pitch"), data=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
      let sum=0,count=0;
      for(let y=Math.floor(c.height*.40);y<c.height*.81;y++)for(let x=0;x<c.width;x++){
        const i=(y*c.width+x)*4;
        if(data[i]===109&&data[i+1]===63&&data[i+2]===191){sum+=x;count++;}
      }
      return count?sum/count:NaN;
    });
    const before=await playerX();assert(Number.isFinite(before));
    await page.keyboard.down("d");await page.waitForTimeout(380);await page.keyboard.up("d");
    assert((await playerX())>before+15);await reticle(830,250);
    await page.mouse.wheel(0,-120);await page.waitForFunction(()=>document.querySelector("#pk-style").getAttribute("aria-pressed")==="true");
    await page.mouse.wheel(0,120);await page.waitForFunction(()=>document.querySelector("#pk-style").getAttribute("aria-pressed")==="false");
    await page.keyboard.press("p");assert.equal(await page.getAttribute("#pk-style","aria-pressed"),"true");await page.keyboard.press("p");
    await page.mouse.down();await held();await page.keyboard.press("Escape");await page.mouse.up();await checkCancelled();
    await click("#pk-buttons");
    await page.keyboard.down("Space");
    await held();
    await page.click("#pk-mouse",{force:true});
    assert.equal(await page.getAttribute("#pk-buttons","aria-pressed"),"true");
    await page.keyboard.press("Escape");
    await page.keyboard.up("Space");
    await checkCancelled();
    await click("#pk-mouse");
    assert.equal(await page.getAttribute("#pk-mouse","aria-pressed"),"true");
    assert(await page.isHidden("#pk-shoot"));
    await page.mouse.move(455,285);
    await reticle(455,285);
    await page.mouse.down();
    await held();
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await checkCancelled();
  }
  for(let i=0;i<5;i++){
    await page.waitForFunction(()=>!document.querySelector("#pk-shoot").disabled);
    const mouseShot=!mobile && (i===0 || i===4);
    const buttonShot=!mobile && i===2;
    if(!mobile && i===1){
      await click("#pk-buttons");
      assert(await page.isVisible("#pk-shoot"));
      await page.mouse.move(455,285);await reticle(455,285);
      await page.mouse.down();await held();await page.keyboard.press("Escape");await page.mouse.up();await checkCancelled(1);
    }
    if(!mobile && i===4) await click("#pk-mouse");
    if(mouseShot){
      await page.mouse.move(830,250);
      await page.mouse.down();
      await page.keyboard.press("Space");
    } else if(!mobile){
      await page.keyboard.down(i%2?"ArrowLeft":"ArrowRight");
      if(buttonShot){
        await page.hover("#pk-shoot");
        await page.mouse.down();
      } else await page.keyboard.down("Space");
    }
    if(mobile){
      await touch("touchStart",finger);
      const aim={id:2,x:195,y:345};
      await touch("touchStart",finger,aim);
      await touch("touchMove",finger,{...aim,x:i%2?87:305,y:313});
    }
    await page.waitForFunction(()=>parseInt(document.querySelector("#pk-percent").textContent)>=57);
    assert(await page.isDisabled("#pk-mouse") && await page.isDisabled("#pk-buttons"));
    if(i===1 && !mobile) await page.screenshot({path:"screenshots/penalty-buttons.png"});
    if(i===0) await page.screenshot({path:"screenshots/penalty-"+device+".png"});
    if(mobile) await touch("touchEnd");
    else if(mouseShot){
      await page.mouse.up();
      await page.mouse.move(485,290);
      await reticle(485,290);
      if(i===0){await page.waitForTimeout(300);await page.screenshot({path:"screenshots/runup-desktop.png"});}
      if(i===4){await page.waitForTimeout(850);await page.screenshot({path:"screenshots/kick-contact-desktop.png"});}
      assert(await page.isDisabled("#pk-buttons"));
    } else {
      if(buttonShot) await page.mouse.up();
      else await page.keyboard.up("Space");
      await page.keyboard.up(i%2?"ArrowLeft":"ArrowRight");
    }
    await page.waitForFunction(n=>document.querySelectorAll("#pk-dots .Goal,#pk-dots .Saved,#pk-dots .Miss").length===n,i+1);
    assert.equal(await completed.count(),i+1);
    assert.match(await page.textContent("#pk-feedback"),/GOAL!|Miss|Saved/);
  }
  await page.waitForSelector("#pk-final:not([hidden])");
  const goals=await page.locator("#pk-dots .Goal").count();
  assert.equal(await page.textContent("#pk-total"),goals+" / 5 goals");
  await click("#pk-again");
  assert.equal(await page.textContent("#pk-score"),"0 / 5");
  assert.equal(await page.getAttribute(mobile?"#pk-buttons":"#pk-mouse","aria-pressed"),"true");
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
