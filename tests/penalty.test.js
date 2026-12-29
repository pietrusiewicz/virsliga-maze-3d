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
