// Metres, seconds. X runs across the goal, Y up, Z from the spot to the line.
(function (root) {
  "use strict";
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const runTime = .78, chargeTime = 1.15;
  const timing = t => Math.sin(t * Math.PI / .94);
  const power = seconds => clamp(seconds / chargeTime, 0, 1);

  // The same axis can later drive a runner or a pass direction.
  function direction(keys) {
    const x = Number(keys.has("ArrowRight") || keys.has("KeyD")) -
              Number(keys.has("ArrowLeft") || keys.has("KeyA"));
    const y = Number(keys.has("ArrowUp") || keys.has("KeyW")) -
              Number(keys.has("ArrowDown") || keys.has("KeyS"));
    const length = Math.hypot(x, y) || 1;
    return {x:x/length, y:y/length};
  }
  function aim(x, y) {
    return {x:clamp(x,-4,4), y:clamp(y,.12,2.7)};
  }

  // Commit before the strike. No access to aim, club or accuracy.
  function guess(random = Math.random) {
    const r = random();
    return {side:r < .4 ? -1 : r < .6 ? 0 : 1, high:random() > .5};
  }
  function keeper(plan, seconds) {
    const t = clamp((seconds + .09) / .64, 0, 1);
    const dive = plan.side * t;
    const lift = Math.sin(t * Math.PI);
    const x = dive * 2.45;
    const y = plan.side ? .9 + .32*lift + (plan.high ? .18 : -.57)*t : .85;
    const reach = 1.02 * dive;
    // A fully extended keeper lands on their side after the dive.
    const land = plan.side ? clamp((seconds-.55)/.43,0,1)**2 : 0;
    const handsY = y+(plan.side ? .52*(1-t)+(plan.high ? .81 : -.12)*t : .55);
    return {x, y:y+(.19-y)*land, dive, land, handsX:x+reach,
      handsY:handsY+(.14-handsY)*land};
  }
  function shoot(target, strength, offset, plan, random = Math.random) {
    const p = clamp(strength,0,1);
    const error = Math.max(0, Math.abs(offset)-.18) / .82;
    const spread = .055 + error * (1.1 + p);
    const x = target.x + spread*(random()*2-1) + offset*error*.62;
    const y = Math.max(.11, target.y + spread*(random()*2-1)*.7 +
      1.25*Math.max(0,(p-.78)/.22)**2 - Math.max(0,.35-p)*2);
    const duration = 11 / (11 + 21*p);
    const k = keeper(plan,duration);
    // Capsule between the keeper's hips and gloves, including ball radius.
    const dx = k.handsX-k.x, dy = k.handsY-k.y;
    const along = clamp(((x-k.x)*dx+(y-k.y)*dy)/(dx*dx+dy*dy),-.67,1);
    const distance = Math.hypot(x-k.x-along*dx,y-k.y-along*dy);
    const saved = distance <= .42 || (!plan.side && Math.abs(x)<.46 && y<1.78);
    const result = Math.abs(x)>3.55 || y>2.33 ? "Miss" : saved ? "Saved" : "Goal";
    return {x,y,duration,result,plan};
  }
  function ball(shot, seconds) {
    const t = clamp(seconds/shot.duration,0,1);
    const after = Math.max(0,seconds-shot.duration);
    const bounce = shot.result==="Saved" ? -1 : 1;
    return {x:shot.x*t, z:11*t+bounce*Math.min(shot.result==="Goal"?1.25:5,after*10),
      y:Math.max(.11,.11+(shot.y-.11)*t+4.905*shot.duration**2*t*(1-t)-4.905*after**2)};
  }
  // Articulated run-up in metres. Feet are world-space anchors during stance,
  // and a planted left foot remains fixed until the follow-through finishes.
  const smooth = t => t*t*(3-2*t);
  const mix = (a,b,t) => a+(b-a)*t;
  function sample(keys, t) {
    for(let i=1;i<keys.length;i++) {
      if(t<=keys[i][0]) {
        const [start,...a]=keys[i-1], [end,...b]=keys[i];
        if(t===end) return b;
        return a.map((v,j)=>mix(v,b[j],smooth(clamp((t-start)/(end-start),0,1))));
      }
    }
    return keys[keys.length-1].slice(1);
  }
  function kickPose(progress, flight=0, narrow=false) {
    const t=clamp(progress,0,1), f=clamp(flight/.42,0,1);
    // Shorten the approach on portrait screens without moving the ball or plant.
    const startX=narrow?-.94:-1.38, startZ=narrow?-.95:-1.65;
    const at=(x,z)=>[mix(startX,-.34,x),mix(startZ,-.25,z)];
    const mark=(dx,y,dz,x,z)=>{const a=at(x,z);return [a[0]+dx,y,a[1]+dz];};
    const leftStart=mark(-.14,.075,.09,0,0);
    const rightStart=mark(.14,.075,-.12,0,0);
    const leftMid=mark(-.14,.075,.10,.53,.47);
    const rightMid=mark(.15,.075,.12,.42,.36);
    const plant=[-.39,.075,.045], strike=[-.07,.155,-.12];
    const apex=(a,b,h)=>[mix(a[0],b[0],.5),h,mix(a[2],b[2],.5)];
    const left=sample([[0,...leftStart],[.11,...leftStart],[.22,...apex(leftStart,leftMid,.23)],
      [.36,...leftMid],[.58,...leftMid],[.69,...apex(leftMid,plant,.24)],[.82,...plant],[1,...plant]],t);
    let right=sample([[0,...rightStart],[.13,...apex(rightStart,rightMid,.22)],[.30,...rightMid],
      [.64,...rightMid],[.79,-.08,.16,-.71],[.88,-.11,.22,-.62],[1,...strike]],t);
    const [x,z]=at(t,t);
    let hip=[x,.9+Math.pow(Math.sin(t*Math.PI*3),2)*.045,z];
    const swing=sample([[0,0],[.22,-.75],[.40,.7],[.62,-.52],[.79,.15],[1,-.72]],t)[0];
    const balance=smooth(clamp((t-.65)/.35,0,1));
    let lean=[.025*swing,.05+.20*balance], arm=swing;
    if(t===1 && flight>0){
      const cross=[-.15,.42,.31], recovery=[-.02,.075,.50];
      right=sample([[0,...strike],[.38,...cross],[1,...recovery]],f);
      hip=[mix(-.34,-.23,smooth(f)),mix(.9,.91,smooth(f)),mix(-.25,.04,smooth(f))];
      lean=[mix(.025*swing,-.07,smooth(f)),mix(.25,.13,smooth(f))];
      arm=mix(swing, -.17,smooth(f));
    }
    return {hip,left,right,lean,arm,balance};
  }
  function series() {
    const results = [];
    return {
      record(result) {
        if (results.length===5 || !["Goal","Miss","Saved"].includes(result)) return false;
        results.push(result);
        return true;
      },
      reset() { results.length=0; },
      get attempts() { return results.slice(); },
      get score() { return results.filter(r=>r==="Goal").length; },
      get finished() { return results.length===5; }
    };
  }
  const api = {clamp,runTime,timing,power,direction,aim,guess,keeper,shoot,ball,kickPose,series};
  if (typeof module==="object") module.exports=api;
  else root.PenaltyModel=api;
})(globalThis);
