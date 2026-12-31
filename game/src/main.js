// AURORA SHEET — Championship Curling. Complete curling: 8 stones a side, alternating
// delivery, hammer, blank ends, free-guard zone, hog line, sweeping that bends the
// line, a simulation-driven skip AI, a 12-skip championship ladder, practice targets
// and hot-seat two-player. Mouse aims, hold to charge weight, Q/E sets the turn,
// SPACE (or mouse wiggle) sweeps. All art and sound are generated in code.
import { ARENAS, SKIPS, DIFFICULTIES, SHOT_TYPES, PRACTICE_TARGETS, COMMENTARY, pick } from "./data.js";
import { SHEET, makeStone, stepPhysics, simulate, deliveryVelocity, scoreEnd, inHouse,
         inGuardZone, distToTee, anyMoving, clamp } from "./physics.js";
import { chooseShot } from "./ai.js";
import * as Audio from "./audio.js";
import { W, H, drawBackdrop, drawSheet, drawBrushTrail, drawStone, drawSweepers, drawAim,
         drawLeftPanel, drawRightPanel, drawBanner, screenToWorld, wx, wy, rr, panel, text, wrapText } from "./render.js";

const canvas = document.getElementById("game");
const c = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");
let seed = parseInt(params.get("seed")||"7",10);
const rnd = ()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; };
const store = { get(k,d){ try{ const v=localStorage.getItem("aurora-"+k); return v?JSON.parse(v):d; }catch(e){ return d; } },
                set(k,v){ try{ localStorage.setItem("aurora-"+k,JSON.stringify(v)); }catch(e){} } };

const G = {
  time:0, screen:"menu", arena:ARENAS[0], arenaIdx:0, mode:"championship", modeLabel:"Championship",
  skipIdx: Math.min(SKIPS.length-1, store.get("ladder",0)), diffIdx:1, endsTotal:8,
  teams:[], stones:[], end:1, hammer:0, turnTeam:0, stonesThrown:[0,0],
  phase:"aim", phaseTitle:"", phaseHint:"", buttons:[], showMeters:true,
  aimAngle:0, aimTarget:{x:0,y:30}, aimStone:null, spin:0.85, shotType:SHOT_TYPES[0],
  power:0.53, charging:false, chargeDir:1, previewPath:null,
  delivery:null, sweep:{active:false,power:0}, brushTrail:[], mouse:{x:640,y:360,down:false,wiggle:0,lastX:640},
  commentary:"Welcome to the Aurora Dome.", houseText:"House is empty — first stone sets the end.",
  banner:"", bannerSub:"", bannerT:0, bannerDur:2.6, aiTimer:0, restTimer:0, snapshot:null,
  practiceIdx:0, practiceScore:0, practiceStones:0, paused:false, help:false, fast:false,
  stats:{shots:0,takeouts:0,drawsIn:0,sweeps:0,points:0}, winner:-1, lastShotLabel:"",
};
function freshTeams(oppName, oppSub, oppColor, oppShort){
  G.teams=[
    { name:"Your Rink", short:"YOU", sub:"Skip: You · red handles", color:"#e11d48", score:0, ends:Array(12).fill(null) },
    { name:oppName, short:oppShort, sub:oppSub, color:oppColor, score:0, ends:Array(12).fill(null) },
  ];
}
freshTeams(SKIPS[G.skipIdx].team, "Skip: "+SKIPS[G.skipIdx].name+" · "+SKIPS[G.skipIdx].country, SKIPS[G.skipIdx].color, "OPP");

function isHuman(team){ return G.mode==="versus" || G.mode==="practice" || team===0; }
function currentSkip(){ return SKIPS[G.skipIdx]; }
function skillMul(){ return G.mode==="championship" ? 1.0 : DIFFICULTIES[G.diffIdx].skillMul; }
function weightFromPower(p){ return 0.60 + p*0.75; }
function powerFromWeight(w){ return clamp((w-0.60)/0.75, 0, 1); }

function startMatch(mode){
  G.mode=mode; G.end=1; G.hammer= mode==="practice"?0:(rnd()<0.5?0:1);
  G.stats={shots:0,takeouts:0,drawsIn:0,sweeps:0,points:0}; G.winner=-1;
  if(mode==="championship"){
    const s=currentSkip(); G.arena=ARENAS[G.skipIdx%ARENAS.length]; G.arenaIdx=G.skipIdx%ARENAS.length;
    G.endsTotal=8; G.modeLabel="Championship · Match "+(G.skipIdx+1)+" of 12";
    freshTeams(s.team,"Skip: "+s.name+" · "+s.country+" · “"+s.motto+"”",s.color,s.name.split(" ")[0].toUpperCase());
  } else if(mode==="quick"){
    G.arena=ARENAS[G.arenaIdx]; G.modeLabel="Quick Match · "+DIFFICULTIES[G.diffIdx].name;
    const s=SKIPS[4+G.diffIdx*2];
    freshTeams(s.team,"Skip: "+s.name+" · "+DIFFICULTIES[G.diffIdx].desc,s.color,s.name.split(" ")[0].toUpperCase());
  } else if(mode==="versus"){
    G.arena=ARENAS[G.arenaIdx]; G.modeLabel="Two Players · hot-seat";
    freshTeams("Blue Rink","Skip: Player 2 · blue handles","#0284c7","P2");
    G.teams[0].name="Red Rink"; G.teams[0].short="P1"; G.teams[0].sub="Skip: Player 1 · red handles";
  } else if(mode==="practice"){
    G.arena=ARENAS[G.arenaIdx]; G.endsTotal=12; G.modeLabel="Practice · Draw Challenge";
    freshTeams("Target","Land inside the gold ring","#f59e0b","TGT");
    G.practiceIdx=0; G.practiceScore=0; G.practiceStones=0;
  }
  G.screen="play";
  startEnd();
  banner(mode==="practice"?"DRAW CHALLENGE":"END 1",
         mode==="practice"?"12 targets. Land in the gold ring.":(G.hammer===0?"You hold the hammer — last stone.":G.teams[1].name+" holds the hammer."));
}
function startEnd(){
  G.stones=[]; G.stonesThrown=[0,0]; G.brushTrail=[]; G.delivery=null;
  G.turnTeam = G.mode==="practice" ? 0 : 1-G.hammer; // non-hammer throws first
  if(G.mode==="practice") setupPractice();
  beginTurn();
  updateHouseText();
}
function setupPractice(){
  G.stones=[]; const t=PRACTICE_TARGETS[G.practiceIdx];
  // Later targets get blocker guards to curl around.
  if(G.practiceIdx>=4) addStoneAt(1, t.x*0.4, 26.8);
  if(G.practiceIdx>=8) addStoneAt(1, -t.x*0.5, 28.2);
  G.commentary=t.name+": "+t.hint+".";
}
function addStoneAt(team,x,y){ const s=makeStone(team,x,y); s.delivered=true; G.stones.push(s); return s; }
function banner(t,sub,dur){ G.banner=t; G.bannerSub=sub||""; G.bannerT=0; G.bannerDur=dur||2.6; }

function beginTurn(){
  G.phase="aim"; G.charging=false; G.power=powerFromWeight(G.shotType.weight);
  G.aimStone=makeStone(G.turnTeam,0,SHEET.hackY);
  G.aimAngle = G.spin>0 ? -0.018 : 0.018;
  G.sweep={active:false,power:0};
  const human=isHuman(G.turnTeam);
  G.phaseTitle = G.mode==="practice" ? "TARGET "+(G.practiceIdx+1)+" / 12"
    : human ? (G.mode==="versus"?"PLAYER "+(G.turnTeam+1)+" TO THROW":"YOUR STONE")
    : G.teams[1].short+" IS THINKING…";
  G.phaseHint = human
    ? "Move mouse to aim the broom. Hold mouse / SPACE to charge weight, release to deliver. Q/E = turn."
    : currentSkip().name+" reads the house, simulates the shot, and calls the weight…";
  if(!human) G.aiTimer=1.15;
  buildButtons();
}
function buildButtons(){
  G.buttons=[];
  if(G.screen==="menu"){ buildMenuButtons(); return; }
  if(G.screen==="over"){
    G.buttons=[
      {id:"rematch",x:886,y:150,w:314,h:56,label:"PLAY AGAIN",sub:"Same mode, fresh sheet"},
      {id:"menu",x:886,y:216,w:314,h:56,label:"MAIN MENU",sub:"Championship ladder & modes"},
    ]; return;
  }
  if(isHuman(G.turnTeam) && (G.phase==="aim"||G.phase==="charge")){
    SHOT_TYPES.forEach((s,i)=>{
      G.buttons.push({id:"shot:"+s.id,x:886,y:118+i*52,w:314,h:45,
        label:s.key+"  "+s.name, sub:s.desc, active:G.shotType.id===s.id,
        right:Math.round(powerFromWeight(s.weight)*100)+"%"});
    });
    G.buttons.push({id:"spin",x:886,y:118+5*52,w:314,h:40,
      label:"TURN: "+(G.spin>0.15?"OUT-TURN →":G.spin<-0.15?"← IN-TURN":"STRAIGHT"),
      sub:"Q / E or click — curl bends the late line"});
  } else if(G.phase==="sliding"){
    G.buttons=[{id:"sweepbtn",x:886,y:150,w:314,h:72,label:G.sweep.active?"SWEEPING HARD!":"SWEEP!",
      sub:"Hold SPACE or wiggle the mouse — straighter + farther",active:G.sweep.active},
      {id:"fast",x:886,y:234,w:314,h:48,label:"FAST-FORWARD  (F)",sub:"Speed the slide up",active:G.fast}];
  } else {
    G.buttons=[{id:"wait",x:886,y:150,w:314,h:56,label:G.phase==="endpause"?"END COMPLETE":"STONE RUNNING…",
      sub:G.lastShotLabel||"Watch the line, call the sweep"}];
  }
}
function buildMenuButtons(){
  const ladder=store.get("ladder",0);
  G.buttons=[
    {id:"championship",x:886,y:118,w:314,h:62,label:"CHAMPIONSHIP",sub:"8 ends vs "+currentSkip().name+" · match "+(G.skipIdx+1)+"/12",right:ladder>=12?"★":""},
    {id:"quick",x:886,y:190,w:314,h:56,label:"QUICK MATCH",sub:DIFFICULTIES[G.diffIdx].name+" · "+G.endsTotal+" ends · "+G.arena.name},
    {id:"practice",x:886,y:256,w:314,h:56,label:"DRAW CHALLENGE",sub:"12 practice targets, gold-ring scoring"},
    {id:"versus",x:886,y:322,w:314,h:56,label:"TWO PLAYERS",sub:"Hot-seat, same keyboard & mouse"},
    {id:"arena",x:886,y:388,w:314,h:48,label:"ARENA: "+G.arena.name.toUpperCase(),sub:G.arena.city+" — click to change sheet"},
    {id:"diff",x:886,y:444,w:314,h:48,label:"DIFFICULTY: "+DIFFICULTIES[G.diffIdx].name.toUpperCase(),sub:DIFFICULTIES[G.diffIdx].desc},
    {id:"ends",x:886,y:500,w:314,h:48,label:"ENDS: "+G.endsTotal,sub:"Click: 4 / 6 / 8 / 10 ends"},
    {id:"help",x:886,y:556,w:314,h:48,label:"HOW TO PLAY  (H)",sub:"Aim, weight, turn, sweeping, scoring"},
  ];
}

function updatePreview(){
  if(G.phase!=="aim"&&G.phase!=="charge"){ G.previewPath=null; return; }
  const v=deliveryVelocity(G.aimAngle, weightFromPower(G.power), G.arena);
  const sim=simulate(G.stones,{team:G.turnTeam,x:0,vx:v.vx,vy:v.vy,spin:G.spin},G.arena,14);
  G.previewPath=sim.path;
  G.previewEnd=sim.thrown;
}
function deliver(angle, weight, spin, label){
  G.snapshot=G.stones.map(s=>({id:s.id,x:s.x,y:s.y,removed:s.removed,team:s.team}));
  const v=deliveryVelocity(angle,weight,G.arena);
  const st=makeStone(G.turnTeam,0,SHEET.hackY);
  st.vx=v.vx; st.vy=v.vy; st.spin=spin; st.moving=true; st.delivered=true; st.trail=[{x:0,y:0}];
  G.stones.push(st); G.delivery=st; G.aimStone=null; G.previewPath=null;
  G.stonesThrown[G.turnTeam]++; G.phase="sliding"; G.fast=false;
  G.lastShotLabel=label||G.shotType.name;
  G.phaseTitle=(isHuman(G.turnTeam)?"STONE AWAY!":G.teams[1].short+" DELIVERS");
  G.phaseHint="Sweep to straighten the line and carry it farther. No sweep = more curl, shorter run.";
  G.sweep={active:false,power:0};
  Audio.initAudio(); Audio.release();
  buildButtons();
}
function aiThrow(){
  const ctx={ stonesLeft:16-(G.stonesThrown[0]+G.stonesThrown[1]),
    hasHammer:G.hammer===1, lastStone:G.stonesThrown[1]===7, stealRisk:G.hammer===0 };
  const shot=chooseShot(G.stones,1,G.arena,currentSkip(),skillMul(),ctx,rnd);
  G.spin=shot.spin; G.power=powerFromWeight(shot.weight);
  G.commentary=currentSkip().name+" calls the "+shot.label.toLowerCase()+"…";
  deliver(shot.angle,shot.weight,shot.spin,shot.label);
}
function finishDelivery(){
  const st=G.delivery; if(!st) return;
  const totalThrown=G.stonesThrown[0]+G.stonesThrown[1];
  let note="";
  // Hog-line rule: must cross the hog line or hit a stone.
  if(!st.removed && !st.hitSomething && st.y<=SHEET.hogY && G.mode!=="practice"){
    st.removed=true; note="Hog-line violation — stone removed.";
  }
  // Free-guard zone: first four stones, opponent guards cannot be removed.
  if(G.mode!=="practice" && totalThrown<=4 && G.snapshot){
    const violated=G.snapshot.find(snap=>!snap.removed && snap.team!==st.team &&
      inGuardZone({x:snap.x,y:snap.y,removed:false}) &&
      (()=>{ const now=G.stones.find(s=>s.id===snap.id); return now && (now.removed || !inGuardZone(now) && distToTee(now)>SHEET.houseR+0.4 && Math.hypot(now.x-snap.x,now.y-snap.y)>1.2); })());
    if(violated){
      const now=G.stones.find(s=>s.id===violated.id);
      now.x=violated.x; now.y=violated.y; now.removed=false; now.vx=now.vy=0; now.moving=false;
      st.removed=true; note="Free-guard zone! Guard restored, delivered stone removed.";
    }
  }
  Audio.setRumble(0); Audio.setSweep(0);
  if(G.mode==="practice"){ finishPractice(st); return; }
  // Commentary + stats
  if(st.team===0){
    G.stats.shots++;
    if(G.lastShotLabel==="TAKE-OUT"||G.lastShotLabel==="Take-out") G.stats.takeouts++;
    if(inHouse(st)) G.stats.drawsIn++;
  }
  if(note) G.commentary=note;
  else if(st.removed) G.commentary=pick(COMMENTARY.miss,rnd);
  else if(inHouse(st)) G.commentary=pick(COMMENTARY.drawGood,rnd);
  else if(inGuardZone(st)) G.commentary=pick(COMMENTARY.guard,rnd);
  else G.commentary="Stone comes to rest. "+houseSummary();
  updateHouseText();
  G.delivery=null;
  if(G.stonesThrown[0]>=8 && G.stonesThrown[1]>=8){ endOfEnd(); return; }
  G.turnTeam=1-G.turnTeam;
  beginTurn();
}
function houseSummary(){
  const r=scoreEnd(G.stones);
  if(r.team<0) return "House empty — no score yet.";
  return G.teams[r.team].short+" counting "+r.points+".";
}
function updateHouseText(){
  const r=scoreEnd(G.stones);
  G.stones.forEach(s=>s.counting=r.counting.includes(s.id));
  G.houseText = r.team<0 ? "No stone in the house yet."
    : G.teams[r.team].name+" counting "+r.points+"  ·  shot stone "+distToTee(G.stones.find(s=>s.id===r.counting[0])).toFixed(2)+"m from button";
}
function endOfEnd(){
  const r=scoreEnd(G.stones);
  G.phase="endpause"; G.restTimer=3.2;
  if(r.team>=0){
    G.teams[r.team].score+=r.points; G.teams[r.team].ends[G.end-1]=r.points;
    G.teams[1-r.team].ends[G.end-1]=0;
    if(r.team===0) G.stats.points+=r.points;
    banner(G.teams[r.team].short+" SCORE "+r.points,
      "End "+G.end+" · "+G.teams[0].short+" "+G.teams[0].score+" — "+G.teams[1].score+" "+G.teams[1].short);
    G.commentary=pick(COMMENTARY.score,rnd);
    Audio.scoreChime(r.points); Audio.crowdSwell(r.points>=3);
    G.hammer=1-r.team; // scoring team gives up hammer
  } else {
    G.teams[0].ends[G.end-1]=0; G.teams[1].ends[G.end-1]=0;
    banner("BLANK END","No score — "+G.teams[G.hammer].short+" keeps the hammer.");
    G.commentary=pick(COMMENTARY.blank,rnd);
  }
  G.phaseTitle="END "+G.end+" COMPLETE";
  G.phaseHint="Hammer passes to "+G.teams[G.hammer].name+" for the next end.";
  buildButtons();
}
function nextEndOrFinish(){
  if(G.end>=G.endsTotal){
    if(G.teams[0].score===G.teams[1].score){
      G.endsTotal++; G.end++;
      banner("EXTRA END!","Tied game — one more end decides it. Hammer: "+G.teams[G.hammer].short);
      startEnd(); return;
    }
    finishMatch(); return;
  }
  G.end++;
  banner("END "+G.end,"Hammer: "+G.teams[G.hammer].short+" · "+pick(COMMENTARY.hammer,rnd));
  startEnd();
}
function finishMatch(){
  G.screen="over"; G.phase="over"; G.winner=G.teams[0].score>G.teams[1].score?0:1;
  const won=G.winner===0;
  if(G.mode==="championship" && won){
    const ladder=Math.max(store.get("ladder",0), G.skipIdx+1);
    store.set("ladder",ladder);
    if(G.skipIdx<SKIPS.length-1) G.skipIdx++;
  }
  banner(won?"CHAMPION OF THE SHEET!":"MATCH TO "+G.teams[1].short,
    "Final: "+G.teams[0].score+" — "+G.teams[1].score+" · "+G.teams[G.winner].name+" wins",5);
  G.phaseTitle=won?"YOU WIN THE MATCH":"MATCH LOST";
  G.phaseHint="Shots "+G.stats.shots+" · in the house "+G.stats.drawsIn+" · take-outs "+G.stats.takeouts+" · points "+G.stats.points;
  G.commentary=won?"The aurora dances over the dome. Trophy lifted!":currentSkip().name+": “"+currentSkip().motto+"”";
  if(won){ Audio.fanfare(); Audio.crowdSwell(true); } else Audio.sadTrombone();
  buildButtons();
}
function finishPractice(st){
  const t=PRACTICE_TARGETS[G.practiceIdx];
  const d=Math.hypot(st.x-t.x,st.y-t.y);
  const pts=st.removed?0:Math.max(0,Math.round(100*(1-d/(t.r*2.2))));
  G.practiceScore+=pts; G.practiceStones++;
  G.teams[0].score=G.practiceScore; G.teams[0].ends[G.practiceIdx]=pts>0?1:0;
  banner(d<=t.r?"IN THE RING! +"+pts:pts>0?"CLOSE — +"+pts:"MISSED THE RING",
    t.name+" · "+d.toFixed(2)+"m from target centre");
  if(d<=t.r){ Audio.scoreChime(3); Audio.crowdSwell(false); }
  G.commentary=t.name+": "+d.toFixed(2)+"m away, "+pts+" points. Total "+G.practiceScore+".";
  G.delivery=null; G.phase="endpause"; G.restTimer=2.4; G.practiceAdvance=true;
  buildButtons();
}

// ---------- input ----------
function canvasPos(e){ const r=canvas.getBoundingClientRect();
  return { x:(e.clientX-r.left)*W/r.width, y:(e.clientY-r.top)*H/r.height }; }
canvas.addEventListener("mousemove",e=>{
  const p=canvasPos(e);
  G.mouse.wiggle=Math.min(1,G.mouse.wiggle+Math.abs(p.x-G.mouse.lastX)/90);
  G.mouse.lastX=p.x; G.mouse.x=p.x; G.mouse.y=p.y;
  G.buttons.forEach(b=>b.hover=p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h);
});
canvas.addEventListener("mousedown",e=>{
  Audio.initAudio();
  const p=canvasPos(e); G.mouse.down=true;
  const b=G.buttons.find(b=>p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h);
  if(b){ handleButton(b.id); return; }
  if(G.screen==="play"&&isHuman(G.turnTeam)&&G.phase==="aim"&&!G.help){
    G.phase="charge"; G.charging=true; G.chargeDir=1;
    G.power=Math.max(0.08,G.power-0.34); // charge sweeps up through the weight zones
    buildButtons();
  }
});
window.addEventListener("mouseup",()=>{
  if(G.charging&&G.phase==="charge"){
    G.charging=false;
    deliver(G.aimAngle,weightFromPower(G.power),G.spin,G.shotType.name);
  }
  G.mouse.down=false;
});
const keys={};
window.addEventListener("keydown",e=>{
  keys[e.key.toLowerCase()]=true; Audio.initAudio();
  const k=e.key.toLowerCase();
  if(k==="m"){ Audio.setMuted(!Audio.isMuted()); }
  if(k==="p") G.paused=!G.paused;
  if(k==="h") G.help=!G.help;
  if(k==="f") G.fast=!G.fast;
  if(k==="q") G.spin=clamp(G.spin-0.425,-0.85,0.85);
  if(k==="e") G.spin=clamp(G.spin+0.425,-0.85,0.85);
  const shot=SHOT_TYPES.find(s=>s.key===k);
  if(shot&&G.phase==="aim"){ G.shotType=shot; G.power=powerFromWeight(shot.weight); buildButtons(); }
  if(k===" "){ e.preventDefault();
    if(G.screen==="play"&&isHuman(G.turnTeam)&&G.phase==="aim"&&!G.charging){
      G.phase="charge"; G.charging=true; G.chargeDir=1; G.power=Math.max(0.08,G.power-0.34);
    }
  }
  if(k==="arrowleft") G.aimAngle=clamp(G.aimAngle-0.004,-0.14,0.14);
  if(k==="arrowright") G.aimAngle=clamp(G.aimAngle+0.004,-0.14,0.14);
});
window.addEventListener("keyup",e=>{
  keys[e.key.toLowerCase()]=false;
  if(e.key===" "&&G.charging&&G.phase==="charge"){
    G.charging=false; deliver(G.aimAngle,weightFromPower(G.power),G.spin,G.shotType.name);
  }
});
function handleButton(id){
  Audio.initAudio(); Audio.uiClick();
  if(id.startsWith("shot:")){ G.shotType=SHOT_TYPES.find(s=>s.id===id.slice(5));
    G.power=powerFromWeight(G.shotType.weight); buildButtons(); return; }
  switch(id){
    case "spin": G.spin=G.spin>0.15?-0.85:(G.spin<-0.15?0:0.85); buildButtons(); break;
    case "championship": startMatch("championship"); break;
    case "quick": startMatch("quick"); break;
    case "practice": startMatch("practice"); break;
    case "versus": startMatch("versus"); break;
    case "arena": G.arenaIdx=(G.arenaIdx+1)%ARENAS.length; G.arena=ARENAS[G.arenaIdx]; buildButtons(); break;
    case "diff": G.diffIdx=(G.diffIdx+1)%DIFFICULTIES.length; buildButtons(); break;
    case "ends": G.endsTotal=G.endsTotal>=10?4:G.endsTotal+2; buildButtons(); break;
    case "help": G.help=!G.help; break;
    case "fast": G.fast=!G.fast; buildButtons(); break;
    case "rematch": startMatch(G.mode); break;
    case "menu": G.screen="menu"; G.phase="aim"; demoSheet(); buildButtons(); break;
  }
}

// ---------- update ----------
function update(dt){
  G.time+=dt;
  if(G.banner){ G.bannerT+=dt; if(G.bannerT>G.bannerDur) G.banner=""; }
  G.brushTrail.forEach(p=>p.age+=dt);
  G.brushTrail=G.brushTrail.filter(p=>p.age<3.2);
  G.mouse.wiggle=Math.max(0,G.mouse.wiggle-dt*1.6);
  if(G.paused||G.help||SHOT) return;
  if(G.screen!=="play") return;
  if(G.phase==="aim"&&isHuman(G.turnTeam)){
    const mw=screenToWorld(G.mouse.x,G.mouse.y);
    if(G.mouse.x>420&&G.mouse.x<860)
      G.aimAngle=clamp(Math.atan2(mw.x,Math.max(8,mw.y)),-0.14,0.14);
    if(keys["a"]) G.aimAngle=clamp(G.aimAngle-0.05*dt,-0.14,0.14);
    if(keys["d"]) G.aimAngle=clamp(G.aimAngle+0.05*dt,-0.14,0.14);
    updateAimTarget(); updatePreview();
  }
  if(G.phase==="charge"){
    G.power+=G.chargeDir*dt*0.62;
    if(G.power>=1){G.power=1;G.chargeDir=-1;}
    if(G.power<=0.05){G.power=0.05;G.chargeDir=1;}
    if(Math.random()<dt*9) Audio.chargeTick(G.power);
    updateAimTarget(); updatePreview();
  }
  if(G.phase==="aim"&&!isHuman(G.turnTeam)){
    G.aiTimer-=dt; if(G.aiTimer<=0) aiThrow();
  }
  if(G.phase==="sliding"){
    const steps=G.fast?3:1;
    for(let i=0;i<steps;i++) slideStep(dt);
    if(!anyMoving(G.stones)){ G.restTimer-=dt; if(G.restTimer<=0){ G.restTimer=0.45; finishDelivery(); } }
    else G.restTimer=0.45;
  }
  if(G.phase==="endpause"){
    G.restTimer-=dt;
    if(G.restTimer<=0){
      if(G.practiceAdvance){
        G.practiceAdvance=false; G.practiceIdx++;
        if(G.practiceIdx>=PRACTICE_TARGETS.length){
          G.screen="over"; G.phase="over";
          banner("DRAW CHALLENGE COMPLETE","Score "+G.practiceScore+" / 1200 · "+
            (G.practiceScore>800?"Aurora class!":G.practiceScore>500?"League sharp":"Keep sweeping"),5);
          G.phaseTitle="PRACTICE COMPLETE"; G.phaseHint="Final score "+G.practiceScore+" of 1200.";
          Audio.fanfare(); buildButtons();
        } else { G.end=G.practiceIdx+1; setupPractice(); G.turnTeam=0; beginTurn(); }
      } else nextEndOrFinish();
    }
  }
  G.weightSeconds=3.2+ (1-G.power)*3.4;
}
function updateAimTarget(){
  // Broom sits where the un-curled line crosses the tee line.
  G.aimTarget={ x:Math.tan(G.aimAngle)*SHEET.teeY, y:SHEET.teeY };
}
function slideStep(dt){
  const st=G.delivery;
  // Sweeping: human holds SPACE / wiggles; AI sweeps its own light stones.
  let want=false;
  if(st&&!st.removed){
    if(isHuman(st.team)) want=!!keys[" "]||G.mouse.wiggle>0.42||(G.mouse.down&&G.phase==="sliding");
    else want=(G.lastShotLabel==="Draw"||G.lastShotLabel==="Guard"||G.lastShotLabel==="Freeze") &&
              st.y>SHEET.hogY-4 && Math.hypot(st.vx,st.vy)<3.4 && !st.hitSomething;
  }
  G.sweep.active=want&&st&&!st.removed&&Math.hypot(st.vx,st.vy)>0.2;
  G.sweep.power=clamp(G.sweep.power+(G.sweep.active?dt*2.6:-dt*1.8),0,1);
  if(G.sweep.active&&st){
    G.stats.sweeps+=dt;
    const sp=Math.hypot(st.vx,st.vy)||1, nx=st.vx/sp, ny=st.vy/sp;
    if(Math.random()<0.85) G.brushTrail.push({
      x:st.x+nx*0.42+(Math.random()-0.5)*0.3, y:st.y+ny*0.42+(Math.random()-0.5)*0.2,
      age:0, rot:Math.atan2(ny,nx), sway:(Math.random()-0.5)*7 });
    if(G.brushTrail.length>130) G.brushTrail.shift();
  }
  const events=[];
  stepPhysics(G.stones,dt*1.35,G.arena,
    {active:G.sweep.active,stoneId:st?st.id:-1,power:G.sweep.power},events);
  for(const ev of events){
    if(ev.type==="hit"){ Audio.clack(ev.force); if(ev.force>2.2) Audio.crowdSwell(false);
      if(st&&st.team===0&&ev.force>1.4) G.commentary=pick(COMMENTARY.takeout,rnd); }
    if(ev.type==="out"&&ev.stone===st) G.commentary="Out of play — through the back / side line.";
  }
  for(const s of G.stones){
    if(s.moving){ s.trail=s.trail||[]; const last=s.trail[s.trail.length-1];
      if(!last||Math.hypot(s.x-last.x,s.y-last.y)>0.3){ s.trail.push({x:s.x,y:s.y});
        if(s.trail.length>90) s.trail.shift(); } }
  }
  const spd=st&&!st.removed?Math.hypot(st.vx,st.vy):0;
  Audio.setRumble(spd*0.045); Audio.setSweep(G.sweep.active?0.16+G.sweep.power*0.16:0);
  updateHouseText();
}

// ---------- draw ----------
function draw(){
  drawBackdrop(c,G);
  drawSheet(c,G);
  if(G.mode==="practice"&&G.screen==="play") drawPracticeTarget();
  drawBrushTrail(c,G);
  const sorted=[...G.stones].sort((a,b)=>b.y-a.y);
  for(const st of sorted) drawStone(c,st,G,st===G.delivery);
  if(G.aimStone&&(G.phase==="aim"||G.phase==="charge")&&G.screen==="play")
    drawStone(c,G.aimStone,G,true);
  drawAim(c,G);
  drawSweepers(c,G);
  drawLeftPanel(c,G);
  drawRightPanel(c,G);
  if(G.screen==="menu") drawMenuOverlay();
  if(G.screen==="over") drawOverOverlay();
  if(G.help) drawHelp();
  if(G.paused&&!SHOT){ panel(c,490,300,300,90); text(c,"PAUSED",640,335,30,"#fff","center",900);
    text(c,"Press P to resume",640,368,15,"#bae6fd","center",700); }
  drawBanner(c,G);
}
function drawPracticeTarget(){
  const t=PRACTICE_TARGETS[G.practiceIdx];
  const x=wx(t.x),y=wy(t.y),r=t.r*66;
  c.beginPath();c.arc(x,y,r,0,6.29);c.fillStyle="rgba(245,158,11,0.30)";c.fill();
  c.strokeStyle="#f59e0b";c.lineWidth=3.5;c.setLineDash([9,6]);c.stroke();c.setLineDash([]);
  c.beginPath();c.arc(x,y,5,0,6.29);c.fillStyle="#f59e0b";c.fill();
  text(c,"TARGET: "+t.name.toUpperCase(),x,y-r-14,13,"#92400e","center",900);
}
function drawMenuOverlay(){
  panel(c,86,120,308,520,"rgba(6,28,48,0.94)");
  text(c,"CHAMPIONSHIP LADDER",240,148,16,"#7dd3fc","center",900);
  const ladder=store.get("ladder",0);
  SKIPS.forEach((s,i)=>{
    const y=176+i*36;
    if(i===G.skipIdx){ rr(c,100,y-15,280,31,8); c.fillStyle="rgba(14,116,144,0.85)"; c.fill();
      c.strokeStyle="#22d3ee"; c.stroke(); }
    c.fillStyle=s.color; c.beginPath(); c.arc(118,y,8,0,6.29); c.fill();
    text(c,(i+1)+". "+s.name,134,y,14.5,i<ladder?"#86efac":"#ffffff","left",800);
    text(c,i<ladder?"BEATEN":i===G.skipIdx?"NEXT MATCH":s.country,368,y,11.5,
      i<ladder?"#86efac":i===G.skipIdx?"#fbbf24":"#7ba7c4","right",900);
  });
  text(c,"Beat all 12 skips to lift the Aurora Trophy.",240,618,12.5,"#bae6fd","center",700);
}
function drawOverOverlay(){
  panel(c,96,150,288,300,"rgba(6,28,48,0.94)");
  text(c,G.mode==="practice"?"DRAW CHALLENGE":"FINAL RESULT",240,184,16,"#7dd3fc","center",900);
  text(c,G.teams[0].score+" — "+G.teams[1].score,240,238,52,"#ffffff","center",900);
  text(c,G.teams[0].name+" vs "+G.teams[1].name,240,282,14,"#bae6fd","center",700);
  const rows=G.mode==="practice"
    ? [["Practice score",G.practiceScore+" / 1200"],["Targets",G.practiceStones+" / 12"]]
    : [["Your shots",G.stats.shots],["Stones in house",G.stats.drawsIn],
       ["Take-outs called",G.stats.takeouts],["Points scored",G.stats.points],
       ["Sweeping time",G.stats.sweeps.toFixed(0)+"s"]];
  rows.forEach((r,i)=>{ text(c,r[0],122,326+i*30,14,"#a5d8f5","left",700);
    text(c,String(r[1]),358,326+i*30,15,"#ffffff","right",900); });
}
function drawHelp(){
  panel(c,240,86,800,548,"rgba(5,24,42,0.97)");
  text(c,"HOW TO PLAY AURORA SHEET",640,122,27,"#ffffff","center",900);
  const lines=[
    ["AIM","Move the mouse over the sheet — the gold broom is your line. Dotted red path previews the curl and where the stone rests."],
    ["WEIGHT","Hold mouse / SPACE: the weight meter charges. Release to deliver. GUARD ≈45%, DRAW to button ≈53%, TAKE-OUT ≈77%."],
    ["TURN (Q/E)","In-turn curls left, out-turn curls right. Curl grows as the stone slows — aim wide and let it bend home."],
    ["SWEEPING","While your stone slides, hold SPACE or wiggle the mouse. Sweeping warms the ice: the stone runs farther and straighter."],
    ["SHOT CALLS","1 Draw · 2 Guard · 3 Freeze · 4 Take-out · 5 Raise. Each sets a suggested weight; your release timing decides."],
    ["SCORING","8 stones each, alternating. Only the team closest to the button scores — one per stone nearer than the opponent's best."],
    ["HAMMER","Last-stone advantage. Score and you give it up; blank the end (no score) and you keep it. Tied after the last end? Extra end."],
    ["RULES","Cross the hog line or hit a stone, or yours is removed. First 4 stones: opponent guards in the free-guard zone are protected."],
    ["MODES","Championship: 12 skips, 6 arenas, 8 ends. Quick match, 12-target Draw Challenge, and hot-seat two-player. M mute · P pause · F fast."],
  ];
  lines.forEach((l,i)=>{
    text(c,l[0],282,162+i*52,15,"#fbbf24","left",900);
    wrapText(c,l[1],282,184+i*52,716,13.5,"#e0f2fe",600,2);
  });
  text(c,"Press H or click HOW TO PLAY to close",640,612,13,"#7dd3fc","center",800);
}

// ---------- demo / screenshot scenes ----------
function demoSheet(){
  G.stones=[]; G.end=5; G.hammer=0; G.turnTeam=0; G.stonesThrown=[5,6];
  G.teams[0].score=4; G.teams[1].score=3;
  G.teams[0].ends=[2,0,1,1,null,null,null,null]; G.teams[1].ends=[0,2,0,1,null,null,null,null];
  const demo=[[0,0.12,30.18],[1,-0.55,29.55],[0,0.85,30.75],[1,0.35,28.95],[0,-1.15,30.9],[1,0.05,26.7],[0,-0.3,27.4]];
  demo.forEach(([t,x,y])=>{ const s=addStoneAt(t,x,y); s.angle=x*3+y; });
  updateHouseText();
}
function shotScene(name){
  G.screen="play"; G.mode="championship"; G.modeLabel="Championship · Match 7 of 12";
  G.arena=ARENAS[0];
  const s=SKIPS[6];
  freshTeams(s.team,"Skip: "+s.name+" · "+s.country+" · “"+s.motto+"”",s.color,"SOFIA");
  demoSheet();
  if(name==="menu"){
    G.screen="menu"; G.phaseTitle="CHOOSE YOUR MATCH";
    G.phaseHint="Championship ladder, quick match, draw challenge or two players — on six arenas.";
    G.showMeters=false; buildButtons(); return;
  }
  if(name==="practice"){
    G.mode="practice"; G.modeLabel="Practice · Draw Challenge"; G.practiceIdx=10; G.end=11;
    G.teams[0].score=742; G.teams[1].score=0; G.stonesThrown=[0,0]; G.hammer=0;
    setupPractice(); G.turnTeam=0; G.phase="aim";
    G.aimStone=makeStone(0,0,SHEET.hackY); G.spin=-0.85; G.aimAngle=0.03; G.power=0.53;
    G.phaseTitle="TARGET 11 / 12"; G.phaseHint="Button or Bust: championship weight only. Hold to charge, release on the draw line.";
    G.commentary="Button or Bust — land it inside the gold ring.";
    updateAimTarget(); updatePreview(); buildButtons(); return;
  }
  if(name==="final"){
    G.screen="over"; G.phase="over"; G.end=8; G.stonesThrown=[8,8];
    G.teams[0].score=7; G.teams[1].score=5;
    G.teams[0].ends=[2,0,1,1,0,2,0,1]; G.teams[1].ends=[0,2,0,1,2,0,0,0];
    G.stats={shots:64,takeouts:11,drawsIn:38,sweeps:96,points:7};
    G.phaseTitle="YOU WIN THE MATCH"; G.phaseHint="Shots 64 · in the house 38 · take-outs 11 · points 7";
    G.commentary="The aurora dances over the dome. Trophy lifted!";
    banner("CHAMPION OF THE SHEET!","Final: 7 — 5 · Your Rink wins",99);
    buildButtons(); return;
  }
  // play: mid-delivery, sweeping hard toward a crowded house
  G.phase="sliding"; G.stonesThrown=[6,6];
  const st=makeStone(0,0.42,24.6); st.vx=-0.25; st.vy=3.1; st.spin=0.85; st.moving=true; st.delivered=true;
  st.trail=[]; for(let i=0;i<26;i++) st.trail.push({x:0.62-i*0.008,y:17.5+i*0.28});
  G.stones.push(st); G.delivery=st;
  G.sweep={active:true,power:0.88};
  for(let i=0;i<42;i++) G.brushTrail.push({x:0.55-i*0.006+(Math.sin(i*1.7)*0.14),y:19.4+i*0.13,age:i*0.045,rot:1.5,sway:Math.sin(i)*5});
  G.power=0.68; G.spin=0.85; G.lastShotLabel="Draw";
  G.phaseTitle="STONE AWAY!"; G.phaseHint="Sweeping hard — the line straightens and the stone carries to the button.";
  G.commentary="Sweepers are on it! Draw weight, out-turn, heading for the four-foot…";
  updateHouseText(); buildButtons();
}

G.weightSeconds=5.1;
if(SHOT) shotScene(SHOT);
else { demoSheet(); G.phaseTitle="CHOOSE YOUR MATCH";
  G.phaseHint="Championship ladder, quick match, draw challenge or two players — on six arenas.";
  G.showMeters=false; buildButtons(); }
let last=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
