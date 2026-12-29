(() => {
  "use strict";
  const M=PenaltyModel, get=id=>document.getElementById("pk-"+id);
  const screen=document.getElementById("penalties"), opener=document.getElementById("open-penalties");
  const pitch=get("pitch"), view=penaltyView(pitch), shoot=get("shoot");
  const match=M.series(), keys=new Set();
  const touch=matchMedia("(pointer:coarse)");
  let club, phase="off", start, last, frame, target, shot, plan, input, aimPointer;
  const mouse=get("mouse"), buttons=get("buttons");
  let mouseMode=false;
  function setMode(useMouse){
    if(phase!=="ready") return;
    mouseMode=useMouse;
    mouse.setAttribute("aria-pressed",String(mouseMode));
    buttons.setAttribute("aria-pressed",String(!mouseMode));
    ready();
    pitch.focus({preventScroll:true});
  }
  mouse.onclick=()=>setMode(true);
  buttons.onclick=()=>setMode(false);

  let accuracy=0, strength=0;
  const seconds=()=>performance.now()/1000;
  const canAim=()=>["ready","charge","run"].includes(phase);
  function score() {
    get("score").textContent=match.score+" / 5";
    const dots=get("dots");
    dots.replaceChildren();
    for(let i=0;i<5;i++){
      const dot=document.createElement("i");
      dot.className=match.attempts[i] || (i===match.attempts.length?"current":"");
      dot.title=match.attempts[i] || "Attempt "+(i+1);
      dots.append(dot);
    }
  }
  function ready() {
    phase="ready";
    shot=null;
    plan={side:0};
    target=M.aim(0,1.25);
    input=aimPointer=null;
    accuracy=strength=0;
    keys.clear();
    start=last=seconds();
    mouse.disabled=buttons.disabled=false;
    shoot.hidden=mouseMode && !touch.matches;
    shoot.disabled=false;
    get("cue").textContent="Press in green";
    get("feedback").textContent="";
    get("guide").textContent=mouseMode
      ? (touch.matches ? "Hold on goal in green, drag to aim, release to kick. Or use Shoot."
                       : "Move to aim. Hold left click in green, release to kick.")
      : (touch.matches ? "Drag on goal to aim. Hold Shoot in green, release to kick."
                       : "Aim with arrows or WASD. Hold Space or Shoot in green, release to kick.");
    score();
  }
  function restart(){
    match.reset();
    get("final").hidden=true;
    ready();
    view.resize();
    tick();
  }
  function exit(){
    cancelAnimationFrame(frame);
    phase="off";
    keys.clear();
    screen.classList.remove("active");
    showScreen("main");
    opener.focus();
  }
  function press(id){
    if(phase!=="ready") return;
    input=id;
    accuracy=M.timing(seconds()-start);
    phase="charge";
    mouse.disabled=buttons.disabled=true;
    start=seconds();
    get("cue").textContent=Math.abs(accuracy)<=.18?"Perfect":Math.abs(accuracy)<.5?"Good":"Off balance";
    get("guide").textContent=touch.matches
      ? "Release at 55–80% power. Keep aiming until contact."
      : "Release at 55–80% power. Esc cancels this shot.";
  }
  function release(id){
    if(phase!=="charge" || input!==id) return;
    strength=M.power(seconds()-start);
    plan=M.guess();
    phase="run";
    start=seconds();
    shoot.disabled=true;
    get("guide").textContent="Last chance to adjust your aim";
  }
  function tick(){
    const now=seconds(), delta=Math.min(.06,now-last);
    last=now;
    let elapsed=now-start;
    if(canAim()){
      const dir=M.direction(keys);
      target=M.aim(target.x+dir.x*delta*3.3,target.y+dir.y*delta*1.65);
    }
    if(phase==="ready") accuracy=M.timing(elapsed);
    if(phase==="charge") strength=M.power(elapsed);
    if(phase==="run" && elapsed>=M.runTime){
      shot=M.shoot(target,strength,accuracy,plan);
      phase="flight";
      start+=M.runTime;
      elapsed=now-start;
      get("guide").textContent="";
    }
    if(phase==="flight" && elapsed>=shot.duration){
      match.record(shot.result);
      score();
      phase="result";
      get("feedback").textContent=shot.result==="Goal"?"GOAL!":shot.result;
      get("guide").textContent="Attempt "+match.attempts.length+" of 5";
    }
    if(phase==="result" && elapsed>=shot.duration+1.24){
      if(match.finished){
        phase="final";
        get("feedback").textContent="";
        get("total").textContent=match.score+" / 5 goals";
        get("final").hidden=false;
        get("again").focus();
        return;
      }
      ready();
    }
    get("needle").style.left=(50+accuracy*49)+"%";
    get("fill").style.width=Math.round(strength*100)+"%";
    get("fill").style.background=strength>.85?"#ff7651":strength>.78?"#ffd465":"#a1ee6a";
    get("percent").textContent=Math.round(strength*100)+"%";
    view.render({club,target,plan,shot,now,run:shot?1:phase==="run"?elapsed/M.runTime:0,
      flight:shot?elapsed:0});
    frame=requestAnimationFrame(tick);
  }
  opener.onclick=()=>{
    club=CLUBS.find(c=>c.name===clubSelect.value);
    get("team").textContent=club.name;
    screen.style.setProperty("--team",club.primary);
    showScreen("penalties");
    screen.classList.add("active");
    restart();
  };
  get("leave").onclick=get("back").onclick=exit;
  get("again").onclick=restart;
  window.addEventListener("keydown",e=>{
    if(phase==="off") return;
    if(e.code==="Escape"){
      if(!e.repeat) phase==="charge" ? cancelInput() : exit();
      return;
    }
    if(phase==="final" || mouseMode) return;
    if(e.code==="Space" && [mouse,buttons,get("leave")].includes(e.target)) return;
    if(e.code==="Space"){
      e.preventDefault();
      if(!e.repeat) press("space");
    } else if(/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)){
      e.preventDefault();
      keys.add(e.code);
    }
  });
  window.addEventListener("keyup",e=>{
    keys.delete(e.code);
    if(e.code==="Space") release("space");
  });
  function cancelInput(){
    keys.clear();
    aimPointer=null;
    if(phase==="charge") ready();
  }
  window.addEventListener("blur",cancelInput);
  window.addEventListener("resize",()=>{ if(phase!=="off") view.resize(); });
  function aimAt(e){
    const hover=mouseMode && e.pointerType==="mouse";
    if(canAim() && (hover || aimPointer===e.pointerId)){
      target=view.targetAt(e.clientX,e.clientY);
    }
  }
  pitch.onpointerdown=e=>{
    if(!canAim() || e.button!==0 || aimPointer!==null) return;
    if(!mouseMode && e.pointerType==="mouse") return;
    e.preventDefault();
    aimPointer=e.pointerId;
    pitch.setPointerCapture(aimPointer);
    aimAt(e);
    if(mouseMode) press(e.pointerId);
  };
  pitch.onpointerup=e=>{
    aimAt(e);
    release(e.pointerId);
  };
  pitch.onpointermove=aimAt;

  shoot.onpointerdown=e=>{
    if(e.button!==0 || phase!=="ready" || (mouseMode && e.pointerType==="mouse")) return;
    e.preventDefault();
    shoot.setPointerCapture(e.pointerId);
    press(e.pointerId);
  };
  shoot.onpointerup=e=>release(e.pointerId);
  function lostPointer(e){
    if(e.pointerId===aimPointer) aimPointer=null;
    if(e.pointerId===input && phase==="charge") cancelInput();
  }
  for(const element of [pitch,shoot]){
    element.onpointercancel=lostPointer;
    element.onlostpointercapture=lostPointer;
  }
  if(new URLSearchParams(location.search).get("training")==="penalties") opener.click();
})();
