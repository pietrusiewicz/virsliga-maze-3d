// Original low-poly stadium. Project the same world coordinates used by the shot model.
function penaltyView(canvas) {
  const M = PenaltyModel, ctx = canvas.getContext("2d");
  const scenery = document.createElement("canvas");
  let w,h,mid,base,unit,near,eye,horizon,camera,ratio;
  const scale = z => near*camera/(camera+z);
  const project = ([x,y,z]) => [mid+x*scale(z), horizon+(eye-y)*scale(z)];
  function poly(color,...points) {
    ctx.fillStyle=color;
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fill();
  }
  function face(color,...points) { poly(color,...points.map(project)); }
  function rect(color,x,y,a,b) { ctx.fillStyle=color; ctx.fillRect(x,y,a,b); }
  function line(color,width,...points) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
  }
  function bar(color,width,...points) { line(color,width,...points.map(project)); }
  function ring(color,x,y,r,n=10) {
    poly(color,...Array.from({length:n},(_,i)=>[x+r*Math.sin(2*Math.PI*i/n),y-r*Math.cos(2*Math.PI*i/n)]));
  }
  function stands() {
    const top=base-2.44*unit, deck=project([0,0,16])[1];
    const sky=ctx.createLinearGradient(0,0,0,deck);
    sky.addColorStop(0,"#101a37"); sky.addColorStop(.7,"#655787"); sky.addColorStop(1,"#fea174");
    rect(sky,0,0,w,h);
    const roof=Math.max(h*.13,top-h*.055);
    for(const side of [-1,1]) {
      const x=mid+side*Math.min(w*.38,unit*5.8);
      const y=roof*.59;
      line("#152438",5,[x,roof+30],[x,y]);
      const size=Math.max(3,Math.min(w,h)*.009);
      const glow=ctx.createRadialGradient(x,y,0,x,y,size*13);
      glow.addColorStop(0,"#fffee9ce"); glow.addColorStop(1,"#fff9e000");
      rect(glow,x-size*13,y-size*13,size*26,size*26);
      for(let j=-1;j<=1;j++) for(let i=-3;i<=3;i++)
        rect("#ffffee",x+(i-.4)*size,y+j*size,size*.83,size*.75);
    }
    const slope=x=>roof-Math.abs(x-mid)*.045;
    const block=Math.max(w/12,65);
    for(let x=0;x<w;x+=block) {
      const a=slope(x),b=slope(x+block);
      poly("#17283d",[x,a],[x+block,b],[x+block,deck],[x,deck]);
      poly("#2a4057",[x,a],[x+block,b],[x+block-9,b+10],[x+8,a+10]);
      line("#94c1cf",2,[x,a],[x+block,b]);
      for(let j=0;j<8;j++) {
        const y=a+14+(deck-a-18)*j/8;
        rect("#304356",x,y,block,2);
        for(let i=5;i<block-6;i+=6) {
          const seed=Math.sin(x*93+i*4.9+j*65)*200;
          const tone=["#507691","#e7d2ab","#224660","#b34552","#abc1be","#172b43"][Math.abs(Math.floor(seed))%6];
          rect(tone,x+i,y-4+(seed%2),4,5);
        }
      }
    }
    rect("#187849",0,deck,w,h-deck);
    for(let z=15;z>=-7;z-=2) {
      if(z<=-camera) break;
      const y=project([0,0,z])[1];
      rect(z%4===3||z%4===-1?"#208951":"#177a49",0,y,w,h-y);
    }
    const ad=Math.max(14,unit*.38);
    rect("#102d38",0,deck-ad,w,ad);
    ctx.font="900 "+ad*.57+"px Arial"; ctx.textAlign="center";
    for(let i=-10;i<=10;i++) {
      ctx.fillStyle=i%2?"#bbed64":"#fff7dd";
      ctx.fillText(i%2?"◆  AWAY DAYS  ◆":"VIRSLIGA MAZE",mid+i*ad*6,deck-ad*.29);
    }
    bar("#daf1cf",2,[-60,0,11],[60,0,11]);
    bar("#dbf5ce",2.5,[-9.16,0,11],[-9.16,0,5.5],[9.16,0,5.5],[9.16,0,11]);
    face("#0b3e4055",[-3.66,0,11],[3.66,0,11],[3.66,2.44,11],[-3.66,2.44,11]);
    const net="#d4f1ef88";
    for(let i=0;i<=36;i++){
      const x=7.32*(i/36-.5);
      bar(net,.8,[x,0,12.4],[x,2.44,12.4],[x,2.44,11]);
    }
    for(let j=0;j<=12;j++){
      const y=2.44*j/12;
      bar(net,.8,[-3.66,y,11],[-3.66,y,12.4],[3.66,y,12.4],[3.66,y,11]);
    }
    const posts=[[-3.66,0,11],[-3.66,2.44,11],[3.66,2.44,11],[3.66,0,11]];
    ctx.lineJoin="miter";
    bar("#9eb7bc",unit*.15,...posts);
    bar("#fffef2",unit*.095,...posts);
    ctx.lineJoin="round";
    const [x,y]=project([0,0,0]);
    rect("#fffce1",x-near*.095,y,near*.19,near*.027);
  }
  function resize() {
    w=canvas.clientWidth; h=canvas.clientHeight;
    ratio=Math.min(2,devicePixelRatio);
    canvas.width=w*ratio; canvas.height=h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    mid=w/2; base=h*.456; unit=Math.min(w*.103,h*.087);
    near=Math.min(h*.155,w*.29);
    camera=11*unit/(near-unit);
    eye=(h*.685-base)/(near-unit);
    horizon=base-eye*unit;
    stands();
    scenery.width=canvas.width; scenery.height=canvas.height;
    scenery.getContext("2d").drawImage(canvas,0,0);
  }
  function shadow(x,z,r) {
    const [a,b]=project([x,0,z]),s=scale(z)*r;
    poly("#062c3166",[a-s,b],[a-s*.65,b-s*.22],[a+s,b-s*.12],[a+s*1.35,b+s*.13],[a,b+s*.28]);
  }
  // Faceted, tapered limb segments with a lit face and a shaded face.
  function limb(a,b,r,t,color) {
    const [x,y]=project(a),[u,v]=project(b);
    const len=Math.hypot(u-x,v-y)||1, nx=(v-y)/len, ny=(x-u)/len;
    r*=scale(a[2]); t*=scale(b[2]);
    const p=f=>[x+nx*r*f,y+ny*r*f], q=f=>[u+nx*t*f,v+ny*t*f];
    poly(color,p(-1),p(1),q(1),q(-1));
    poly("#04172a55",p(-1),p(-.36),q(.26),q(-1));
    poly("#fff4d329",p(.3),p(1),q(1));
  }
  function head(x,y,z,front) {
    const [a,b]=project([x,y,z]),r=.135*scale(z);
    ring("#ba7751",a,b,r,8);
    poly("#774436",[a-r,b],[a,b-r],[a-r*.35,b+r*.86]);
    poly("#251e29",[a-r,b],[a-r*.75,b-r],[a+r*.4,b-r*1.15],[a+r,b-r*.55],
      [a+r*.89,b+r*.27],[a+r*.55,b+(front?-.46:.6)*r],[a-r*.69,b+(front?-.57:.55)*r]);
  }
  function striker(club,progress,flight,approach,walk,walkBlend) {
    const pose=M.kickPose(progress,flight,w<h,approach,walk,walkBlend);
    const [x,hip,z]=pose.hip, [leanX,leanZ]=pose.lean;
    const cs=Math.cos(pose.yaw), sn=Math.sin(pose.yaw);
    const pos=(dx,y,dz=0)=>[x+dx*cs+dz*sn,y,z-dx*sn+dz*cs];
    const shoulderY=hip+.52, headY=hip+.79;
    shadow(x,z,.49);
    for(const side of [-1,1]) {
      const foot=side===-1?pose.left:pose.right;
      const upper=pos(.11*side,hip);
      // A forward knee bend, independent of the planted shoe.
      const bend=.10+.28*Math.max(0,foot[1]-.075);
      const knee=[(upper[0]+foot[0])*.5+.025*side,
        (upper[1]+foot[1])*.5+.025,(upper[2]+foot[2])*.5+bend];
      limb(upper,knee,.123,.089,club.secondary);
      limb(knee,foot,.079,.049,club.primary);
      ring("#ff9536",...project(foot),scale(foot[2])*.067,6);
      limb(foot,[foot[0]+.07,foot[1]-.045,foot[2]+.12],.073,.07,"#ff9536");
      const shoulder=pos(.20*side+leanX,shoulderY,leanZ);
      const elbow=pos(side*(.31+.20*pose.balance)+leanX,hip+.25,
        leanZ-.20*pose.arm*side);
      const hand=pos(side*(.34+.31*pose.balance)+leanX,hip+.11+.15*pose.balance,
        leanZ-.35*pose.arm*side);
      limb(shoulder,elbow,.091,.068,club.primary);
      limb(elbow,hand,.067,.044,"#bb7754");
    }
    limb(pos(0,hip-.075),pos(0,hip+.11),.223,.19,club.secondary);
    limb(pos(0,hip),pos(leanX,shoulderY+.06,leanZ),.19,.265,club.primary);
    limb(pos(leanX,shoulderY+.04,leanZ),pos(leanX,headY-.08,leanZ),.087,.077,"#ac6344");
    head(x+leanX,headY,z+leanZ,false);
    const [a,b]=project(pos(leanX*.4,hip+.18,leanZ*.45));
    ctx.fillStyle=club.secondary; ctx.font="900 "+scale(z)*.29+"px Arial"; ctx.textAlign="center";
    ctx.fillText("9",a,b);
  }
  function goalie(plan,time,idle) {
    const k=M.keeper(plan,time), d=k.dive, z=11;
    const x=k.x+idle, {y,land}=k;
    const point=(a,b)=>[a,b,z];
    const neck=point(x+d*.45,y+.55-(.24+.26*land)*Math.abs(d));
    shadow(x,z,.68);
    for(const side of [-1,1]){
      const knee=point(x+.29*side-.39*d,Math.max(.09,y-.4+.16*Math.abs(d)));
      const foot=point(x+.42*side-.81*d,.065+Math.abs(d)*(.35+side*.13)*(1-land));
      limb(point(x+side*.11,y),knee,.123,.083,"#202335");
      limb(knee,foot,.08,.05,"#ffac29");
      ring("#172039",...project(foot),unit*.085);
      const arm=point(neck[0]+side*.34+.13*d,neck[1]-.26+.3*Math.abs(d));
      const glove=point(k.handsX+idle+side*(.66-.56*Math.abs(d)),
                        k.handsY-.53*(1-Math.abs(d))+side*.14*Math.abs(d)*(1-land));
      limb(point(neck[0]+side*.16,neck[1]-.06),arm,.098,.067,"#ffab25");
      limb(arm,glove,.073,.048,"#ffac27");
      ring("#effada",...project(glove),unit*.09);
    }
    limb(point(x,y-.05),neck,.19,.26,"#ffac25");
    head(neck[0]+d*.14,neck[1]+.17,z,true);
  }
  function render(state) {
    const {club,target,run,shot,flight,now,plan,approach,walk,walkBlend}=state;
    ctx.drawImage(scenery,0,0,w,h);
    goalie(plan,shot?flight:run*M.runTime-M.runTime,run===0?.12*Math.sin(now*3):0);
    const ball=shot?M.ball(shot,flight):{x:0,y:.11,z:0};
    shadow(ball.x,ball.z,.145);
    striker(club,run,flight,approach,walk,walkBlend);
    if(!shot){
      const [x,y]=project([target.x,target.y,11]);
      const r=Math.max(10,unit*.21);
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
      ctx.strokeStyle="#102a39";ctx.lineWidth=5;ctx.stroke();
      ctx.strokeStyle="#faff91";ctx.lineWidth=2.5;ctx.stroke();
      ring("#faff91",x,y,3);
    }
    const [x,y]=project([ball.x,ball.y,ball.z]),r=scale(ball.z)*.115;
    ring("#132c35",x,y,r+1,12);
    ring("#fffdf0",x,y,r,12);
    ring("#14243a",x,y,r*.4,5);
    for(let i=0;i<5;i++){
      const angle=i*2*Math.PI/5+flight*14;
      ring("#14243a",x+r*.78*Math.cos(angle),y+r*.78*Math.sin(angle),r*.21,5);
    }
  }
  return {resize,render,targetAt:(x,y)=>M.aim((x-mid)/unit,(base-y)/unit)};
}
