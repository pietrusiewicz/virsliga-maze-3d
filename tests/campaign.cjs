// Run from the repository root with Node and Playwright.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

// Exercise movement, collisions, pickups and the actual gate in one synchronous
// browser task. Defender AI and the frame clock don't advance during this walk.
function walkMaze() {
  const targets = [...coins, { x: exitCell.col + .5, z: exitCell.row + .5 }];
  for (const target of targets) {
    const queue = [[Math.floor(player.x), Math.floor(player.z), []]];
    const seen = new Set();
    let route;
    for (const [x, z, path] of queue) {
      const key = x + "," + z;
      if (seen.has(key) || isBlocked(x + .5, z + .5)) continue;
      seen.add(key);
      if (x + .5 === target.x && z + .5 === target.z) {
        route = path;
        break;
      }
      for (const [dx, dz, key] of [[1,0,"w"],[-1,0,"s"],[0,1,"d"],[0,-1,"a"]]) {
        queue.push([x + dx, z + dz, [...path, key]]);
      }
    }
    if (!route) throw Error("Unreachable target in maze " + currentLevel);
    for (const key of route) {
      const code = "Key" + key.toUpperCase();
      window.dispatchEvent(new KeyboardEvent("keydown", {code}));
      for (let i = 0; i < Math.round(1 / MOVE_SPEED) && !paused; i++) movePlayer();
      window.dispatchEvent(new KeyboardEvent("keyup", {code}));
    }
  }
  if (!paused || coins.length) throw Error("Gate transition failed");
}

async function play(browser, mobile) {
  const device = mobile ? "mobile" : "desktop";
  const page = await browser.newPage({
    viewport: mobile ? {width:390,height:844} : {width:1280,height:800},
    hasTouch:mobile, isMobile:mobile, reducedMotion:"no-preference"
  });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(7000);
  const press = selector => mobile ? page.tap(selector) : page.click(selector);
  const shot = name => page.screenshot({path:"screenshots/" + name + "-" + device + ".png"});
  const travel = "#travel-button";
  const back = ".season-bottom [data-action=back-to-main]";
  const map = "#season-map-screen.active";
  const summary = async n => {
    await page.waitForSelector(map);
    assert.equal(await page.textContent("#season-summary"), n + " / 4 stadiums · " + n*3 + " pts");
    assert.equal(await page.locator(".route-stop.completed").count(), n);
    assert.equal(await page.locator(".route-stop.locked").count(), Math.max(0,3-n));
  };
  await page.goto(pathToFileURL(resolve("_site/index.html")).href);
  await press("#maze-options summary");
  await press("[data-action=away-days]");
  await summary(0);
  await press('[data-stop="3"] .marker-core');
  assert(await page.isDisabled(travel));
  await press(".route-stop.available");
  await page.waitForTimeout(300);
  await shot("away-map");
  const clubs = ["FK Liepaja","FS Jelgava","Riga FC","BFC Daugavpils"];
  for (const [i,club] of clubs.entries()) {
    if (i === 1) {
      await press(travel);
      await press(back);
      await press("[data-action=away-days]");
      await summary(1);
    }
    if (i) {
      assert.equal(await page.textContent(travel), "Travel by coach");
      const start = await page.getAttribute(".coach-marker", "transform");
      await press(travel);
      await page.waitForFunction(s => document.querySelector(".coach-marker").getAttribute("transform") !== s, start);
      assert(await page.isDisabled(travel));
      await page.waitForFunction(() => document.querySelector("#travel-button").textContent === "Enter stadium");
      assert.equal(await page.locator(".journey-segment.traveled").count(), i);
    }
    await press(travel);
    await page.waitForSelector("#game-screen.active");
    assert.equal(await page.innerText("#hud-club"), club);
    if (i === 1) {
      await press("#hud-quit");
      await summary(i);
      assert.equal(await page.textContent(travel),"Enter stadium");
      await press(travel);
    }
    if (i === 2) {
      await page.waitForFunction(() => document.querySelector("#svg-minimap path").getAttribute("transform").includes("1.5"));
      await shot("away-game");
    }
    await page.evaluate(walkMaze);
    await summary(i+1);
    console.log(device,club,"won");
  }
  assert(await page.isDisabled(travel));
  await press("[data-action=new-season]");
  await summary(0);
  assert.equal(await page.locator(".journey-segment.traveled").count(),0);
  await press(back);
  await press("[data-action=start]");
  for (let level=1; level<=3; level++) {
    await page.waitForFunction(n => !paused && currentLevel+1===n && runMode==="classic", level);
    await page.evaluate(walkMaze);
  }
  await page.waitForSelector("#main-menu.active");
  assert.deepEqual(errors,[]);
  await page.close();
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {});
  try {
    for (const mobile of [false,true]) await play(browser,mobile);
  } finally { await browser.close(); }
})();
