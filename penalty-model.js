// Metres, seconds. X runs across the goal, Y up, Z from the spot to the line.
(function (root) {
  "use strict";
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const runTime = 1.08, chargeTime = 1.15;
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
  function keyVector(keys,right,left,forward,back) {
    const x=Number(keys.has(right))-Number(keys.has(left)), z=Number(keys.has(forward))-Number(keys.has(back));
    const n=Math.hypot(x,z)||1;return {x:x/n,z:z/n};
  }
  const moveDirection=keys=>keyVector(keys,"KeyD","KeyA","KeyW","KeyS");
  const aimDirection=keys=>keyVector(keys,"ArrowRight","ArrowLeft","ArrowUp","ArrowDown");
  function approachOffset(x,z,narrow=false){
    return {x:clamp(x,narrow?-.25:-.55,narrow?.48:.78),z:clamp(z,narrow?-.25:-.48,narrow?.25:.35)};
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
  function shoot(target, strength, offset, plan, random = Math.random, style = "normal") {
    const p = clamp(strength,0,1);
    const error = Math.max(0, Math.abs(offset)-.18) / .82;
    const spread = .055 + error * (1.1 + p);
    const x = target.x + spread*(random()*2-1) + offset*error*.62;
    const y = Math.max(.11, target.y + spread*(random()*2-1)*.7 +
      1.25*Math.max(0,(p-.78)/.22)**2 - Math.max(0,.35-p)*2);
    const chip=style==="panenka";
    const duration = chip ? 11 / (8 + 9*p) : 11 / (11 + 21*p);
    const k = keeper(plan,duration);
    // Capsule between the keeper's hips and gloves, including ball radius.
    const dx = k.handsX-k.x, dy = k.handsY-k.y;
    const along = clamp(((x-k.x)*dx+(y-k.y)*dy)/(dx*dx+dy*dy),-.67,1);
    const distance = Math.hypot(x-k.x-along*dx,y-k.y-along*dy);
    const saved = distance <= .42 || (!plan.side && Math.abs(x)<.46 && y<1.78);
    const result = Math.abs(x)>3.55 || y>2.33 ? "Miss" : saved ? "Saved" : "Goal";
    return {x,y,duration,result,plan,style:chip?"panenka":"normal"};
  }
  function ball(shot, seconds) {
    const t = clamp(seconds/shot.duration,0,1);
    const after = Math.max(0,seconds-shot.duration);
    const bounce = shot.result==="Saved" ? -1 : 1;
    return {x:shot.x*t, z:11*t+bounce*Math.min(shot.result==="Goal"?1.25:5,after*10),
      y:Math.max(.11,.11+(shot.y-.11)*t+(4.905*shot.duration**2+(shot.style==="panenka"?.85:0))*t*(1-t)-4.905*after**2)};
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
  function kickPose(progress, flight=0, narrow=false, approach={x:0,z:0}, walk=0, blend=0) {
    const t=clamp(progress,0,1), f=clamp(flight/.42,0,1);
    // Shorten the approach on portrait screens without moving the ball or plant.
    const offset=approachOffset(approach.x,approach.z,narrow);
    const startX=(narrow?-.94:-1.38)+offset.x, startZ=(narrow?-.95:-1.65)+offset.z;
    const at=(x,z)=>[mix(startX,-.34,x),mix(startZ,-.25,z)];
    const mark=(dx,y,dz,x,z)=>{const a=at(x,z);return [a[0]+dx,y,a[1]+dz];};
    const leftStart=mark(-.14,.075,.09,0,0);
    const rightStart=mark(.14,.075,-.12,0,0);
    // Three alternating, ground-anchored approach steps plus the final plant.
    const leftMid=mark(-.14,.075,.10,.43,.43);
    const rightFirst=mark(.14,.075,.12,.20,.20);
    const rightMid=mark(.16,.075,.15,.68,.68);
    const plant=[-.39,.075,.045], strike=[-.07,.155,-.12];
    const apex=(a,b,h)=>[mix(a[0],b[0],.5),h,mix(a[2],b[2],.5)];
    let left=sample([[0,...leftStart],[.20,...leftStart],[.30,...apex(leftStart,leftMid,.25)],
      [.42,...leftMid],[.62,...leftMid],[.72,...apex(leftMid,plant,.24)],[.82,...plant],[1,...plant]],t);
    let right=sample([[0,...rightStart],[.055,...rightStart],[.125,...apex(rightStart,rightFirst,.22)],[.22,...rightFirst],
      [.42,...rightFirst],[.53,...apex(rightFirst,rightMid,.25)],[.64,...rightMid],[.81,...rightMid],
      [.89,-.04,.26,-.67],[1,...strike]],t);
    const travel=t*(.68+.32*t), [x,z]=at(travel,travel);
    const swing=sample([[0,0],[.22,-.92],[.42,.88],[.64,-.83],[.82,.38],[1,-.72]],t)[0];
    const sway=.04*swing*(1-smooth(clamp((t-.72)/.28,0,1)));
    const balance=smooth(clamp((t-.65)/.35,0,1));
    const bob=Math.pow(Math.sin(t*Math.PI*4),2)*.045;
    let hip=[x+sway,.9+bob-.045*Math.sin(balance*Math.PI),z];
    let lean=[.035*swing,.055+.20*balance], arm=swing;
    let yaw=sample([[0,.32],[.22,.22],[.42,.35],[.64,.15],[.82,.44],[1,-.28]],t)[0];
    if(t===1 && flight>0){
      const cross=[-.15,.42,.31], recovery=[-.02,.075,.50];
      right=sample([[0,...strike],[.38,...cross],[1,...recovery]],f);
      hip=[mix(-.34,-.23,smooth(f)),mix(.9,.91,smooth(f)),mix(-.25,.04,smooth(f))];
      lean=[mix(.035*swing,-.07,smooth(f)),mix(.255,.13,smooth(f))];
      arm=mix(swing, -.17,smooth(f));yaw=mix(-.28,-.48,smooth(f));
    }
    if(t===0&&blend>0){
      const step=Math.sin(walk), opposite=-step;
      left=[left[0],left[1]+Math.max(0,step)*.12*blend,left[2]+step*.11*blend];
      right=[right[0],right[1]+Math.max(0,opposite)*.12*blend,right[2]+opposite*.11*blend];
      hip[1]+=Math.abs(step)*.025*blend;arm=step*.65*blend;
    }
    return {hip,left,right,lean,arm,balance,yaw};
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
  const api = {clamp,runTime,timing,power,direction,moveDirection,aimDirection,approachOffset,aim,guess,keeper,shoot,ball,kickPose,series};
  if (typeof module==="object") module.exports=api;
  else root.PenaltyModel=api;
})(globalThis);
