const M=require("../career-model.js");
const assert=require("node:assert/strict"),test=require("node:test");
test("2026 calendar begins with April preparation, then generated rounds",()=>{
  assert.equal(M.fresh().day,"2026-04-01");
  assert.equal(M.ROUNDS[0].day,"2026-04-18");
  assert.equal(M.ROUNDS.length,10);
  const combinations={};
  M.ROUNDS.forEach(r=>{
    assert.equal(M.dayOfWeek(r.day),6);
    const clubs=new Set();
    r.matches.forEach(m=>{assert(!clubs.has(m.home));assert(!clubs.has(m.away));clubs.add(m.home);clubs.add(m.away);
      const key=m.home+">"+m.away;combinations[key]=(combinations[key]||0)+1;});
    assert.equal(clubs.size,4);
  });
  assert.equal(Object.keys(combinations).length,20);assert(Object.values(combinations).every(n=>n===1));
});
test("advance never skips an unresolved league round; simulation produces deterministic table",()=>{
  let s=M.fresh("goldingen");assert.equal(M.simulate(s),s);
  s=M.advance(s,M.END);assert.equal(s.day,M.ROUNDS[0].day);
  assert.equal(M.advance(s,M.END),s);
  for(const round of M.ROUNDS){
    if(s.day!==round.day)s=M.advance(s,M.END);
    assert.equal(s.day,round.day);
    s=M.simulate(s);
    for(const result of Object.values(s.results)){
      assert(result.homeGoals>=0&&result.homeGoals<=3);
      assert(result.awayGoals>=0&&result.awayGoals<=3);
    }
    assert.equal(M.simulate(s),s);
  }
  assert.equal(M.nextMatch(s),null);
  const table=M.standings(s);assert(table.every(c=>c.p===8&&c.pts===c.w*3+c.d&&c.p===c.w+c.d+c.l));
  assert.equal(table.reduce((sum,c)=>sum+c.gf,0),table.reduce((sum,c)=>sum+c.ga,0));
  assert.equal(Object.keys(s.results).length,20);
  assert.deepEqual(M.restore(JSON.parse(JSON.stringify(s))),s);
});
test("training and recovery guard against duplicate or malformed data",()=>{
  let s=M.fresh();assert.equal(M.train(s),s);
  s=M.advance(s,"2026-04-02");s=M.train(s);assert.deepEqual(s.trainingDays,["2026-04-02"]);assert.equal(M.train(s),s);
  const reset=M.restore({version:1,club:"bad",day:"2026-02-31",results:{}});assert.equal(reset.day,M.START);
  const restored=M.restore({version:1,club:"talsi",day:M.END,results:{}});assert.equal(restored.day,M.KICKOFF);
});
test("calendar uses a Monday-first grid and valid event data",()=>{
  const april=M.monthGrid(2026,3);assert.equal(april[0].day,"2026-03-30");assert.equal(april.filter(c=>c.inMonth).length,30);
  const event=M.dayEvent(M.fresh(),"2026-04-18");assert(["match","bye"].includes(event.type));
  assert.equal(M.dayEvent(M.fresh(),"2026-04-02").type,"training");
});

test("playable chance resolves a normal fixture once, survives restore, abort does not credit",()=>{
 let s=M.advance(M.fresh("goldingen"),M.KICKOFF);
 const m=M.highlight(s); assert(m);assert.equal(m.kind,"shot");
 const token="1234567890abcdef";s=M.startHighlight(s,token);
 assert.equal(M.playerStats(s).appearances,0);
 assert.equal(M.finishHighlight(s,"bad","Goal"),s);
 let abandoned=M.cancelHighlight(s,token);assert.equal(abandoned.pending,null);assert.equal(M.playerStats(abandoned).goals,0);
 assert.equal(M.finishHighlight(abandoned,token,"Goal"),abandoned);
 let resumed=M.restore(JSON.parse(JSON.stringify(s)));assert.equal(resumed.pending.token,token);
 const base=M.scoreAt(s,m,90,null), won=M.finishHighlight(resumed,token,"Goal");
 assert.equal(M.playerStats(won).goals,1);assert.equal(M.playerStats(won).appearances,1);
 assert.equal(M.playerStats(won).rating,8);
 assert.equal(won.results[m.id].homeGoals+won.results[m.id].awayGoals,base.homeGoals+base.awayGoals+1);
 assert.equal(M.finishHighlight(won,token,"Goal"),won);
 assert.deepEqual(M.restore(JSON.parse(JSON.stringify(won))),won);
 assert.equal(M.scoreAt(s,m,64,"Goal").homeGoals+M.scoreAt(s,m,64,"Goal").awayGoals,M.scoreAt(s,m,64,null).homeGoals+M.scoreAt(s,m,64,null).awayGoals);
 let kinds=[];for(let i=0;i<10;i++){let r=M.nextRound(s);if(!r)break;s=M.advance(s,r.day);let h=M.highlight(s);if(h)kinds.push(h.kind);s=M.simulate(s);}
 assert.equal(kinds.length,8);assert.equal(kinds.filter(x=>x==="penalty").length,1);
});

test("assist scores one team goal without increasing personal goals, and is persisted",()=>{
 let s=M.advance(M.fresh("goldingen"),M.KICKOFF),m=M.highlight(s);const token="1122334455667788";
 s=M.startHighlight(s,token);const base=M.scoreAt(s,m,90,null),next=M.finishHighlight(s,token,"Assist");
 assert.equal(M.playerStats(next).goals,0);assert.equal(M.playerStats(next).assists,1);assert.equal(M.playerStats(next).appearances,1);
 assert.equal(next.results[m.id].homeGoals+next.results[m.id].awayGoals,base.homeGoals+base.awayGoals+1);
 assert.deepEqual(M.restore(JSON.parse(JSON.stringify(next))),next);
 assert.equal(M.finishHighlight(next,token,"Assist"),next);
 let penalty=next;
 while(M.nextRound(penalty)){penalty=M.advance(penalty,M.nextRound(penalty).day);if(M.highlight(penalty)?.kind==="penalty")break;penalty=M.simulate(penalty);}
 penalty=M.startHighlight(penalty,token);assert.equal(M.finishHighlight(penalty,token,"Assist"),penalty);
});
