const {test} = require("node:test");
const assert = require("node:assert/strict");
const {createClock,STEP_MS} = require("../game-clock.js");
const {joystickVector} = require("../touch-controls.js");
test("same number of simulation steps at 30, 60 and 144 Hz",()=>{
  for(const fps of [30,60,144]){
    const clock=createClock(); let steps=0;
    for(let i=0;i<=fps*5;i++)clock.advance(i*1000/fps,()=>steps++);
    assert.equal(steps,300,fps+" Hz");
  }
});
test("long frame cannot cause unbounded catch-up and reset drops elapsed time",()=>{
  const clock=createClock(); let steps=0;
  clock.advance(0,()=>steps++); clock.advance(90000,()=>steps++);
  assert.equal(steps,6);
  clock.reset();clock.advance(100000,()=>steps++);clock.advance(100000+STEP_MS,()=>steps++);
  assert.equal(steps,7);
});
test("pause stops the current frame and discards queued steps",()=>{
  const clock=createClock();let steps=0;
  clock.advance(0,()=>steps++);clock.advance(100,()=>{steps++;return false;});
  assert.equal(steps,1);
  clock.advance(100+STEP_MS,()=>steps++);assert.equal(steps,2);
});
test("joystick dead zone, analog speed, diagonal normalization",()=>{
  assert.deepEqual(joystickVector(3,3,50),{x:0,y:0});
  assert.deepEqual(joystickVector(0,60,50),{x:0,y:1});
  assert(joystickVector(20,0,50).x>0 && joystickVector(20,0,50).x<1);
  const a=joystickVector(100,-100,50);
  assert(Math.abs(Math.hypot(a.x,a.y)-1)<1e-10);
});
