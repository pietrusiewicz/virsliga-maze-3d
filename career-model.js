(function (root, factory) {
  "use strict";
  const model = factory();
  if (typeof module === "object" && module.exports) module.exports = model;
  else root.CareerModel = model;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const CLUBS = Object.freeze([
    { id: "talsi", name: "FC Talsi", city: "Talsi", short: "TAL", color: "#78d2a3" },
    { id: "saldus", name: "Saldus NSS", city: "Saldus", short: "SAL", color: "#f2cd77" },
    { id: "goldingen", name: "Goldingen United", city: "Kuldīga", short: "GOL", color: "#df9b6b" },
    { id: "bauska", name: "Bauskas BJSS/Mēmele", city: "Bauska", short: "BAU", color: "#8cbde5" },
    { id: "parks", name: "Futbola Parks Academy", city: "Rietumu zona", short: "FPA", color: "#d3adeb" }
  ]);
  const START = "2026-04-01", KICKOFF = "2026-04-18", END = "2026-09-27";
  const DAY = 86400000;
  const utc = date => new Date(date + "T00:00:00Z");
  const iso = date => date.toISOString().slice(0,10);
  const addDays = (date, n) => iso(new Date(utc(date).getTime() + n * DAY));
  const dayOfWeek = date => utc(date).getUTCDay();
  const validDate = date => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(utc(date).getTime()) && iso(utc(date)) === date;
  function club(id) { return CLUBS.find(c => c.id === id); }
  function schedule() {
    // Circle method: two legs, one bye each round, no impossible duplicate opponents.
    let wheel = CLUBS.map(c=>c.id).concat(null);
    const first = [];
    for(let i=0;i<5;i++){
      const pairs = [];
      for(let j=0;j<wheel.length/2;j++){
        let a=wheel[j], b=wheel[wheel.length-1-j];
        if(a && b) pairs.push(i%2?[b,a]:[a,b]);
      }
      first.push(pairs);
      wheel = [wheel[0],wheel[wheel.length-1],...wheel.slice(1,-1)];
    }
    return [...first,...first.map(round=>round.map(pair=>pair.slice().reverse()))].map((pairs,i)=>({
      day:addDays(KICKOFF,i*14), number:i+1,
      matches:pairs.map(([home,away],j)=>({id:"r"+(i+1)+"m"+(j+1),home,away}))
    }));
  }
  const ROUNDS = schedule();
  function fresh(id="talsi") {
    return {version:1, club:club(id)?id:"talsi", day:START, results:{}, trainingDays:[]};
  }
  function resultFor(match){
    // Deterministic fictional score, stable across reloads. No external match data.
    let hash=2166136261;
    for(const ch of match.id+match.home+match.away) hash=Math.imul(hash^ch.charCodeAt(0),16777619)>>>0;
    return {homeGoals:hash%4,awayGoals:(((hash>>>16)^hash)>>>0)%4};
  }
  function restore(raw){
    const s = fresh(raw && raw.club);
    if(!raw || raw.version!==1 || !validDate(raw.day) || raw.day<START || raw.day>END) return s;
    s.day=raw.day;
    if(Array.isArray(raw.trainingDays))s.trainingDays=Array.from(new Set(raw.trainingDays.filter(d=>validDate(d)&&d>=START&&d<=s.day&&[2,4].includes(dayOfWeek(d)))));
    for(const r of ROUNDS) {
      // Only accept complete prior rounds with reproducible scores.
      if(r.day>s.day || !r.matches.every(m=>raw.results && Object.prototype.hasOwnProperty.call(raw.results,m.id)))continue;
      for(const m of r.matches)s.results[m.id]=resultFor(m);
    }
    // A corrupted save must never have progressed past an unresolved round.
    const pending=ROUNDS.find(r=>r.day<s.day && !complete(s,r));
    if(pending){s.day=pending.day;for(const r of ROUNDS.filter(x=>x.day>pending.day))for(const m of r.matches)delete s.results[m.id];s.trainingDays=s.trainingDays.filter(d=>d<=s.day);}
    return s;
  }
  function complete(s,r){return r.matches.every(m=>Object.prototype.hasOwnProperty.call(s.results,m.id));}
  function nextRound(s){return ROUNDS.find(r=>!complete(s,r));}
  function nextMatch(s){for(const r of ROUNDS){const m=r.matches.find(m=>(m.home===s.club||m.away===s.club)&&!s.results[m.id]);if(m)return {...m,day:r.day,number:r.number};}return null;}
  function advance(s,until){
    const round=nextRound(s);
    if(round && round.day<=s.day)return s;
    const target=until && validDate(until) && until>s.day?until:addDays(s.day,1);
    const day=[target,round?.day||END,END].sort()[0];
    const trainingDays=s.trainingDays;
    return {...s,day,trainingDays};
  }
  function simulate(s){
    const r=nextRound(s);
    if(!r || r.day!==s.day)return s;
    return {...s,results:{...s.results,...Object.fromEntries(r.matches.map(m=>[m.id,resultFor(m)]))}};
  }
  function train(s){
    if(![2,4].includes(dayOfWeek(s.day))||s.trainingDays.includes(s.day))return s;
    return {...s,trainingDays:[...s.trainingDays,s.day]};
  }
  function standings(s){
    const table=Object.fromEntries(CLUBS.map(c=>[c.id,{...c,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}]));
    for(const r of ROUNDS)for(const m of r.matches){
      const res=s.results[m.id];if(!res)continue;
      const a=table[m.home], b=table[m.away];a.p++;b.p++;
      a.gf+=res.homeGoals;a.ga+=res.awayGoals;b.gf+=res.awayGoals;b.ga+=res.homeGoals;
      if(res.homeGoals>res.awayGoals){a.w++;a.pts+=3;b.l++;}
      else if(res.homeGoals<res.awayGoals){b.w++;b.pts+=3;a.l++;}
      else {a.d++;b.d++;a.pts++;b.pts++;}
    }
    return Object.values(table).sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.name.localeCompare(b.name));
  }
  function dayEvent(s,day){
    const round=ROUNDS.find(r=>r.day===day);
    if(round){const match=round.matches.find(m=>m.home===s.club||m.away===s.club);return {type:match?"match":"bye",round,match,finished:complete(s,round)};}
    if(day>=START && day<=END && [2,4].includes(dayOfWeek(day)))return {type:"training",finished:s.trainingDays.includes(day)};
    return {type:"rest"};
  }
  function monthGrid(year,month){
    const first = new Date(Date.UTC(year,month,1)), shift=(first.getUTCDay()+6)%7;
    const count=new Date(Date.UTC(year,month+1,0)).getUTCDate();
    let cells=[];for(let i=-shift+1;i<=count+(7-(shift+count)%7)%7;i++){
      const day=new Date(Date.UTC(year,month,i));cells.push({day:iso(day),number:day.getUTCDate(),inMonth:day.getUTCMonth()===month});
    }return cells;
  }
  return Object.freeze({CLUBS,START,KICKOFF,END,ROUNDS,club,fresh,restore,addDays,dayOfWeek,nextRound,nextMatch,advance,simulate,train,standings,complete,dayEvent,monthGrid});
});
