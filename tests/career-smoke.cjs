const { chromium }=require("playwright");
const assert=require("node:assert/strict");
const { pathToFileURL }=require("node:url");
const { resolve }=require("node:path");
(async()=>{
 const browser=await chromium.launch();
 for(const device of ["desktop","mobile"]){
  const mobile=device==="mobile";
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1400,height:950},hasTouch:mobile,isMobile:mobile});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve("_site/index.html")).href);
  await page.locator("a[href='career.html']").click();
  assert.equal(await page.locator("h1").innerText(),"Road to Virslīga");
  assert.match(await page.locator("#career-date").innerText(),/1 April 2026/);
  await page.selectOption("#career-club","goldingen");
  assert.equal(await page.locator("#career-club").inputValue(),"goldingen");
  assert.equal(await page.locator("#league-table tr").count(),5);
  await page.screenshot({path:"screenshots/career-"+device+".png",fullPage:true});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
  await page.click("#next-month");assert.match(await page.locator("#month-label").innerText(),/May 2026/);
  await page.click("#today");assert.match(await page.locator("#month-label").innerText(),/April 2026/);
  await page.click("#advance-day");assert.match(await page.locator("#career-date").innerText(),/2 April 2026/);
  await page.click("#record-training");assert.match(await page.locator("#training-count").innerText(),/1 TRAINING/);
  await page.click("#advance-fixture");assert.match(await page.locator("#career-date").innerText(),/18 April 2026/);
  assert(await page.locator("#advance-day").isDisabled());
  await page.click("#simulate-round");assert.match(await page.locator("#season-progress").innerText(),/1 \/ 10/);
  await page.reload();assert.match(await page.locator("#season-progress").innerText(),/1 \/ 10/);
  assert.equal(await page.locator("#career-club").inputValue(),"goldingen");
  assert.match(await page.locator("#training-count").innerText(),/1 TRAINING/);
  await page.click(".training-link");await page.waitForSelector("#penalties.active");
  assert.equal(errors.length,0,errors.join("\n"));
  await page.close();
 }
 await browser.close();console.log("Career smoke checks passed on desktop and mobile.");
})().catch(error=>{console.error(error);process.exit(1);});
