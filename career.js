(function () {
  "use strict";
  const M=window.CareerModel, $=id=>document.getElementById(id);
  const KEY="virsliga-career-v1";
  let state;
  try {state=M.restore(JSON.parse(localStorage.getItem(KEY)));} catch {state=M.fresh();}
  let selected=state.day, shown=new Date(state.day+"T00:00:00Z");
  let notice="";
  const dateText=(day,options={day:"numeric",month:"long",year:"numeric"}) => new Intl.DateTimeFormat("en-GB",{...options,timeZone:"UTC"}).format(new Date(day+"T00:00:00Z"));
  const text=(tag,content,cls)=>{let e=document.createElement(tag);e.textContent=content;if(cls)e.className=cls;return e;};
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch{return false;}}
  function moveToDate(){selected=state.day;shown=new Date(state.day+"T00:00:00Z");}
  function changeState(next,message){
    state=next;save();moveToDate();notice=message||"";render();
  }
  function team(id){
    const c=M.club(id), el=text("div","", "team");
    const shield=text("span",c.short,"badge");shield.style.setProperty("--team",c.color);
    el.append(shield,text("strong",c.name));return el;
  }
  function vs(match){
    const target=$("versus");target.replaceChildren();
    if(match){target.append(team(match.home),text("span","VS","vs"),team(match.away));}
  }
  function ownMatch(r){return r&&r.matches.find(m=>m.home===state.club||m.away===state.club);}
  function renderHero(){
    const match=M.nextMatch(state), round=M.nextRound(state), today=round&&round.day===state.day;
    $("career-date").textContent=dateText(state.day,{weekday:"short",day:"numeric",month:"long",year:"numeric"});
    if(match){
      const home=M.club(match.home), away=M.club(match.away);
      $("next-fixture").textContent=home.name+" vs "+away.name;
      $("fixture-date").textContent=dateText(match.day,{weekday:"long",day:"numeric",month:"long"})+" · Round "+match.number+" · "+(match.home===state.club?"Home":"Away");
      vs(match);
    }else{
      $("next-fixture").textContent="Season complete";
      $("fixture-date").textContent="All regional fixtures for your club are complete.";
      vs(null);
    }
    $("advance-fixture").disabled=!round||today;
    $("advance-fixture").textContent=round&&match&&round.day<match.day?"Advance to next league round →":"Advance to next fixture →";
    $("advance-day").disabled=!!today||state.day===M.END;
    const chance=M.highlight(state);
    $("play-highlight").hidden=!chance;
    $("simulate-round").hidden=!today;
    $("simulate-round").textContent=today&&ownMatch(round)?"Simulate match & league round":"Simulate league round (club bye)";
    $("career-status").textContent=notice || (today?(chance?"Matchday! Play a shooting opportunity during the match, or simulate the round.":"Matchday! Simulate this league round to continue."):"Advance time with the calendar, or open training.");
  }
  function renderCalendar(){
    let year=shown.getUTCFullYear(),month=shown.getUTCMonth();
    $("month-label").textContent=dateText(new Date(Date.UTC(year,month,1)).toISOString().slice(0,10),{month:"long",year:"numeric"});
    $("prev-month").disabled=year*12+month<=2026*12+3;
    $("next-month").disabled=year*12+month>=2026*12+8;
    const grid=$("calendar-grid");grid.replaceChildren();
    for(const c of M.monthGrid(year,month)){
      const ev=M.dayEvent(state,c.day);
      const b=text("button",String(c.number));b.type="button";b.dataset.day=c.day;
      const label=dateText(c.day,{weekday:"long",day:"numeric",month:"long"});
      b.setAttribute("aria-label",label+(ev.type==="match"?", match":ev.type==="training"?", training":ev.type==="bye"?", league rest":""));
      b.setAttribute("aria-pressed",String(c.day===selected));
      if(c.day===state.day){b.classList.add("current");b.setAttribute("aria-current","date");}
      if(c.day===selected)b.classList.add("selected");
      if(c.day<state.day)b.classList.add("past");if(!c.inMonth)b.classList.add("faded");
      if(ev.type!=="rest"){b.append(text("i","",ev.type+"-dot"));}
      b.onclick=()=>{selected=c.day;renderCalendar();grid.querySelector('[data-day="'+selected+'"]')?.focus();};
      grid.append(b);
    }
    const ev=M.dayEvent(state,selected);$("selected-date").textContent=dateText(selected,{weekday:"long",day:"numeric",month:"long"});
    let desc="Rest / preparation.";
    if(ev.type==="training")desc=ev.finished?"Training session recorded.":"Scheduled training session.";
    if(ev.type==="bye")desc="League round "+ev.round.number+" — your club has a bye."+(ev.finished?" Results complete.":"");
    if(ev.type==="match"){
      const m=ev.match,res=state.results[m.id];desc=M.club(m.home).name+" vs "+M.club(m.away).name+" · Round "+ev.round.number+(res?" · "+res.homeGoals+"–"+res.awayGoals+(state.highlights[m.id]?" (highlight played)":" (simulated)"):"");
    }
    if(selected<M.START||selected>M.END)desc="Outside the playable 2026 calendar.";
    $("selected-event").textContent=desc;
  }
  function renderTable(){
    const body=$("league-table");body.replaceChildren();
    const rows=M.standings(state);
    rows.forEach((c,i)=>{
      const tr=document.createElement("tr");if(c.id===state.club){tr.className="mine";tr.setAttribute("aria-label","Your club "+c.name);}
      [i+1,c.name,c.p,c.w,c.d,c.l,c.gf-c.ga,c.pts].forEach((value,j)=>tr.append(text("td",String(value),j===7?"point":"")));
      body.append(tr);
    });
    const mine=rows.find(c=>c.id===state.club);
    const played=M.ROUNDS.filter(r=>M.complete(state,r)).length;
    $("season-progress").textContent=played+" / "+M.ROUNDS.length+" league rounds resolved · Your club: "+mine.p+" / 8 matches";
    if(played===M.ROUNDS.length){
      const rank=rows.findIndex(c=>c.id===state.club)+1;
      $("path-message").textContent="Season finished in position "+rank+". Your career record is saved. Promotion and further divisions are planned for a later version.";
    }else $("path-message").textContent="The first season is a regional league sandbox. Higher divisions are planned.";
  }
  function message(title,description){
    const el=text("div","","message");el.append(text("strong",title),text("p",description));return el;
  }
  function renderClub(){
    $("training-count").textContent=state.trainingDays.length+" TRAINING";
    const p=M.playerStats(state), record=$("player-record");record.replaceChildren();
    for(const [label,value] of [["Appearances",p.appearances],["Goals scored",p.goals],["Avg. rating",p.rating===null?"—":p.rating.toFixed(1)]]){const e=text("div","");e.append(text("strong",String(value)),text("span",label));record.append(e);}
    const today=M.dayEvent(state,state.day);
    $("record-training").disabled=today.type!=="training"||today.finished;
    $("record-training").textContent=today.type==="training"&&today.finished?"Training recorded":"Record today's training";
    const list=$("inbox"), round=M.nextRound(state), match=M.nextMatch(state);
    list.replaceChildren(message("Welcome to "+M.club(state.club).name,"Club staff: prepare for the 2026 regional competition. Keep track of fixtures in the season planner."));
    if(round&&round.day===state.day)list.append(message("League round "+round.number,"Matchday briefing: "+(ownMatch(round)?"your team is playing.":"your team has a bye.")+" Play the available chance or simulate this round to update the standings."));
    else if(match)list.append(message("Scouting report", "Next fixture on "+dateText(match.day,{day:"numeric",month:"short"})+". The generated schedule is an educational example."));
    if(state.trainingDays.length)list.append(message("Training report",state.trainingDays.length+" session"+(state.trainingDays.length===1?"":"s")+" recorded. Open penalty practice separately to improve your controls."));
    if(!M.nextRound(state))list.append(message("End-of-season review","All league rounds resolved. Thanks for playing this career preview."));
  }
  function render(){
    $("career-club").value=state.club;renderHero();renderCalendar();renderTable();renderClub();
  }
  for(const c of M.CLUBS){let opt=text("option",c.name);opt.value=c.id;$("career-club").append(opt);}
  $("career-club").onchange=e=>{
    if(e.target.value===state.club)return;
    const id=e.target.value;
    if((state.day!==M.START||Object.keys(state.results).length||state.trainingDays.length)&&!window.confirm("Start a new career with this club? Your current career save will be replaced.")){e.target.value=state.club;return;}
    changeState(M.fresh(id),"New career started.");
  };
  $("prev-month").onclick=()=>{shown=new Date(Date.UTC(shown.getUTCFullYear(),shown.getUTCMonth()-1,1));renderCalendar();};
  $("next-month").onclick=()=>{shown=new Date(Date.UTC(shown.getUTCFullYear(),shown.getUTCMonth()+1,1));renderCalendar();};
  $("today").onclick=()=>{moveToDate();renderCalendar();};
  $("advance-day").onclick=()=>changeState(M.advance(state),"Calendar advanced.");
  $("advance-fixture").onclick=()=>{const r=M.nextRound(state);if(r)changeState(M.advance(state,r.day),"Advanced to league round "+r.number+".");};
  $("play-highlight").onclick=()=>{
    const token=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
    const before=state;state=M.startHighlight(state,token);
    if(state===before)return;
    if(!save()){state=before;notice="Browser storage unavailable. Simulate this match instead.";render();return;}
    location.href="index.html?highlight="+encodeURIComponent(token);
  };
  $("simulate-round").onclick=()=>{const r=M.nextRound(state),match=ownMatch(r);const s=M.simulate(state);const res=match&&s.results[match.id];changeState(s,res?"Simulated result: "+M.club(match.home).name+" "+res.homeGoals+"–"+res.awayGoals+" "+M.club(match.away).name+".":"League round simulated; your club had a bye.");};
  $("record-training").onclick=()=>changeState(M.train(state),"Training recorded.");
  $("reset-career").onclick=()=>{if(window.confirm("Reset this career to 1 April 2026?"))changeState(M.fresh(state.club),"Career reset.");};
  render();
})();
