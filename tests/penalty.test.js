const {test}=require("node:test");
const assert=require("node:assert/strict");
const M=require("../penalty-model.js");
const centre={side:0,high:false};
const neutral=()=>.5;
test("a well timed shot reaches its target; power changes flight time",()=>{
  const target=M.aim(2.6,1.8);
  const a=M.shoot(target,.5,0,centre,neutral);
  const b=M.shoot(target,.75,0,centre,neutral);
  assert.equal(a.result,"Goal");
  assert.ok(a.duration>b.duration);
  assert.deepEqual(M.ball(a,0),{x:0,y:.11,z:0});
  assert.equal(M.ball(a,a.duration).z,11);
  assert.equal(M.ball(a,a.duration).x,target.x);
  assert.ok(Math.abs(M.ball(a,a.duration).y-target.y)<1e-8);
  assert.equal(M.power(2),1);
  assert.equal(M.power(-1),0);
});
test("wide, overpowered and mistimed shots can miss",()=>{
  assert.equal(M.shoot(M.aim(5,1),.6,0,centre,neutral).result,"Miss");
  assert.equal(M.shoot(M.aim(2,2),1,0,centre,neutral).result,"Miss");
  assert.equal(M.shoot(M.aim(2,1),.7,1,centre,()=>.99).result,"Miss");
});
test("keeper commits to a side and only saves within reach",()=>{
  assert.equal(M.shoot(M.aim(0,.8),.65,0,centre,neutral).result,"Saved");
  const plan=M.guess(()=>.99);
  assert.equal(plan.side,1);
  assert.equal(M.shoot(M.aim(3,1.8),.55,0,plan,neutral).result,"Saved");
  assert.equal(M.shoot(M.aim(-3,1.8),.55,0,plan,neutral).result,"Goal");
});
test("five shots lock the result until replay",()=>{
  const series=M.series();
  for(const s of ["Goal","Miss","Saved","Goal","Goal"]) assert(series.record(s));
  assert(series.finished);
  assert.equal(series.record("Goal"),false);
  assert.equal(series.score,3);
  series.reset();
  assert.equal(series.score,0);
  assert.equal(series.finished,false);
  assert.deepEqual(series.attempts,[]);
});
test("keyboard direction normalises diagonals and cancels opposite keys",()=>{
  const {x,y}=M.direction(new Set(["KeyW","ArrowRight"]));
  assert.ok(Math.abs(Math.hypot(x,y)-1)<1e-9);
  assert.equal(M.direction(new Set(["KeyA","ArrowRight"])).x,0);
});

test("run-up uses stable planted feet, then contacts the stationary ball",()=>{
  for(const narrow of [false,true]){
    const pose=(t,f=0)=>M.kickPose(t,f,narrow);
    assert.deepEqual(pose(.24).right,pose(.40).right);
    assert.deepEqual(pose(.65).right,pose(.80).right);
    assert.deepEqual(pose(.44).left,pose(.60).left);
    const plant=pose(.82).left;
    for(const t of [.86,.94,1]) assert.deepEqual(pose(t).left,plant);
    for(const f of [.05,.20,.42,.8]) assert.deepEqual(pose(1,f).left,plant);
    const contact=pose(1);
    const ankle=contact.right;
    // The toe drawn by the view is exactly at the initial ball centre.
    const toe=[ankle[0]+.07,ankle[1]-.045,ankle[2]+.12];
    const shot=M.shoot(M.aim(2.6,1.8),.7,0,centre,neutral);
    const ball=M.ball(shot,0);
    assert.ok(Math.hypot(toe[0]-ball.x,toe[1]-ball.y,toe[2]-ball.z)<1e-8);
    assert.ok(pose(1,.15).right[1]>ankle[1]);
    assert.ok(M.ball(shot,.15).z>0);
    assert.equal(M.runTime,1.08);
    assert.ok(pose(.53).right[1]>.2);
    assert.notEqual(pose(.82).yaw,pose(1).yaw);
  }
});
test("run-up and follow-through stay continuous for either screen orientation",()=>{
  for(const narrow of [false,true]){
    const maxDelta=(a,b)=>Math.max(...["hip","left","right","lean"].map(key=>
      Math.hypot(...a[key].map((v,j)=>v-b[key][j]))));
    let previous=M.kickPose(0,0,narrow);
    for(let i=1;i<=2000;i++){
      const current=M.kickPose(i/2000,0,narrow);
      assert.ok(maxDelta(previous,current)<.02);
      previous=current;
    }
    for(let i=1;i<=420;i++){
      const current=M.kickPose(1,i/1000,narrow);
      assert.ok(maxDelta(previous,current)<.02);
      previous=current;
    }
  }
});


test("Panenka has a slower high flight while preserving the aimed finish",()=>{
 const target=M.aim(2.6,.9),normal=M.shoot(target,.65,0,centre,neutral),chip=M.shoot(target,.65,0,centre,neutral,"panenka");
 assert.equal(chip.style,"panenka");assert.ok(chip.duration>normal.duration);
 assert.ok(M.ball(chip,chip.duration/2).y>M.ball(normal,normal.duration/2).y+.5);
 const impact=M.ball(chip,chip.duration);assert.ok(Math.abs(impact.x-target.x)<1e-8&&Math.abs(impact.y-target.y)<1e-8);
});

test("WASD moves while arrows aim; bounded approaches keep the planted foot and contact",()=>{
 assert.deepEqual(M.moveDirection(new Set(["KeyW","ArrowRight"])),{x:0,z:1});
 assert.deepEqual(M.aimDirection(new Set(["KeyW","ArrowRight"])),{x:1,z:0});
 for(const narrow of [false,true]){
  const offset=M.approachOffset(4,-4,narrow),start=M.kickPose(0,0,narrow,offset),base=M.kickPose(0,0,narrow);
  assert.notDeepEqual(start.hip,base.hip);assert.deepEqual(M.kickPose(1,0,narrow,offset).left,M.kickPose(1,0,narrow).left);
  assert.deepEqual(M.kickPose(1,0,narrow,offset).right,M.kickPose(1,0,narrow).right);
 }
});

test("open play uses varied angles, a longer physical flight and rotated boot contact",()=>{
 const a=M.layoutFor({kind:"shot",id:"r1m1"}),other=M.layoutFor({kind:"shot",id:"r2m1"});
 assert.notDeepEqual(a.origin,other.origin);assert.deepEqual(M.layoutFor({kind:"penalty",id:"r5m1"}).origin,{x:0,z:0});
 assert(a.origin.z<0&&a.origin.x!==0);
 const target=M.aim(2.6,1.35),shot=M.shoot(target,.65,0,centre,neutral,"normal",a.origin);
 assert.deepEqual(M.ball(shot,0),{x:a.origin.x,y:.11,z:a.origin.z});
 assert(Math.abs(M.ball(shot,shot.duration).x-target.x)<1e-8);
 assert.equal(M.ball(shot,shot.duration).z,11);
 assert(shot.duration>M.shoot(target,.65,0,centre,neutral).duration);
 const heading=Math.atan2(target.x-a.origin.x,11-a.origin.z),pose=M.kickPose(1,0,false,{x:0,z:0},0,0,a.origin,heading);
 const toe=[pose.right[0]+.07*Math.cos(heading)+.12*Math.sin(heading),pose.right[1]-.045,pose.right[2]-.07*Math.sin(heading)+.12*Math.cos(heading)];
 assert(Math.hypot(toe[0]-a.origin.x,toe[1]-.11,toe[2]-a.origin.z)<1e-8);
 assert.notDeepEqual(M.defenderAt(a,0),M.defenderAt(a,1));
 const t=.26,defender={x:a.origin.x+(target.x-a.origin.x)*t,z:a.origin.z+(11-a.origin.z)*t};
 const blocked=M.shoot(target,.65,0,centre,neutral,"normal",a.origin,defender);
 assert.equal(blocked.result,"Blocked");assert(Math.abs(M.ball(blocked,blocked.duration).z-defender.z)<1e-8);
});
test("pass reaches teammate then produces a separate believable shot and assist or is intercepted",()=>{
 const layout=M.layoutFor({kind:"shot",id:"r1m1"}),p=M.pass(layout,.65,0,centre,{x:9,z:0},neutral);
 assert.equal(p.result,"Assist");assert(p.follow);assert.equal(p.follow.result,"Goal");
 assert.deepEqual(M.ball(p,0),{x:layout.origin.x,y:.11,z:layout.origin.z});
 const received=M.ball(p,p.passDuration);assert(Math.abs(received.x-layout.receiver.x)<1e-8);assert(Math.abs(received.z-layout.receiver.z)<1e-8);
 assert.equal(M.ball(p,p.duration).z,11);
 const d={x:(layout.origin.x+layout.receiver.x)/2,z:(layout.origin.z+layout.receiver.z)/2};
 const stopped=M.pass(layout,.65,0,centre,d,neutral);
 assert.equal(stopped.result,"Intercepted");assert(!stopped.follow);
 assert(Math.abs(M.ball(stopped,stopped.duration).x-d.x)<1e-8);
 assert.equal(M.pass(layout,.1,0,centre,{x:9,z:0},neutral).result,"Missed pass");
});
