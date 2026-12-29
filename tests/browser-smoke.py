"""Render and exercise the real game on desktop and a touch viewport, saving screenshots."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
screenshots = root / "screenshots"
screenshots.mkdir(exist_ok=True)
with ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch()
    for mobile in [False,True]:
        page=browser.new_page(viewport={"width":390 if mobile else 1280,"height":844 if mobile else 800},
                              has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.get_by_role("button",name="About / Erasmus+ BIP").click()
        assert page.get_by_text("From Elbląg to Liepāja").is_visible()
        page.get_by_role("button",name="Back to Menu").click()
        page.get_by_role("button",name="Start Game").click()
        page.wait_for_function("animationId !== null && mapGrid !== null")
        start=page.evaluate("player.x")
        if mobile:
            assert page.locator("#mobile-controls").is_visible()
            cdp=page.context.new_cdp_session(page)
            box=page.locator("#touch-joystick").bounding_box()
            point={"x":box["x"]+box["width"]/2,"y":box["y"]+box["height"]*.13}
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[point]})
            page.wait_for_function("x=>player.x>x+0.12",arg=start)
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            assert page.evaluate("touchInput.read().forward===0 && touchInput.read().strafe===0")
            before=page.evaluate("player.angle")
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":310,"y":350}]})
            cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":270,"y":350}]})
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            page.wait_for_function("a=>Math.abs(player.angle-a)>0.1",arg=before)
            button=page.locator("#touch-sprint").bounding_box()
            cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":button["x"]+button["width"]/2,"y":button["y"]+button["height"]/2}]})
            assert page.locator("#hud-pace").inner_text()=="Sprint"
            cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            assert page.locator("#hud-pace").inner_text()=="Run"
            page.screenshot(path=str(screenshots/"game-mobile.png"))
        else:
            assert page.locator("#mobile-controls").is_hidden()
            page.keyboard.down("w")
            page.wait_for_function("x=>player.x>x+0.12",arg=start)
            page.keyboard.up("w")
            page.screenshot(path=str(screenshots/"game-desktop.png"))
        page.get_by_role("button",name="Quit").click()
        assert page.get_by_role("button",name="Start Game").is_visible()
        assert page.evaluate("animationId === null")
        assert not errors, errors
        page.close()
    browser.close()
    print("Virsliga desktop and touch smoke tests passed.")
