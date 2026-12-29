const M=require("../match-view.js"),C=require("../career-model.js"),assert=require("node:assert/strict"),test=require("node:test");
test("overview depicts deterministic canonical score events without modifying results",()=>{
 const s=C.advance(C.fresh("goldingen"),C.KICKOFF),m=C.highlight(s);
 const t=M.timeline(minute=>C.scoreAt(s,m,minute,null)),final=C.scoreAt(s,m,90,null);
 assert.equal(t.goals.filter(x=>x.team==="home").length,final.homeGoals);
 assert.equal(t.goals.filter(x=>x.team==="away").length,final.awayGoals);
 assert.equal(t.segments[0].start,0);assert.equal(t.segments.at(-1).end,90);
 assert.equal(Object.keys(s.results).length,0);
 const scored=M.timeline(minute=>C.scoreAt(s,m,minute,"Goal"));
 assert.equal(scored.goals.length,t.goals.length+1);assert(scored.goals.some(g=>g.minute===65&&g.team===(m.home===s.club?"home":"away")));
});
test("moving ball and teams stay inside pitch; passes are continuous except kickoff",()=>{
 const t=M.timeline(minute=>({homeGoals:minute>=17?1:0,awayGoals:minute>=47?1:0}));
 const at=M.sample(t,6),later=M.sample(t,7);
 assert.notDeepEqual(at.ball,later.ball);assert.notDeepEqual(at.home,later.home);
 for(let i=0;i<=900;i++){
  const p=M.sample(t,i/10);assert.equal(p.home.length,11);assert.equal(p.away.length,11);
  for(const a of [...p.home,...p.away,p.ball])assert(a.x>=0&&a.x<=100&&a.y>=0&&a.y<=64);
  assert(["home","away"].includes(p.team));
 }
 for(const s of t.segments.slice(1)){
  if(t.goals.some(g=>g.minute===s.start))continue;
  const a=M.sample(t,s.start-.00001).ball,b=M.sample(t,s.start).ball;
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.01);
 }
 assert.equal(M.sample(t,17.1).event,"Goal");
});
