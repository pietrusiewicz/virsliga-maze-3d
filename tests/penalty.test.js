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
    assert.deepEqual(pose(.34).right,pose(.60).right);
    assert.deepEqual(pose(.37).left,pose(.56).left);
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
    assert.equal(M.runTime,.78);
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

