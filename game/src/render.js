// AURORA SHEET — renderer. The sheet runs left (hack) to right (house) so the whole
// slide, the curl, the brush trail and the house are readable at a glance: pebbled
// ice, painted rings, granite stones with coloured handles, two sweepers working
// the brooms, a full ends scoreboard with hammer, and weight/turn/sweep meters.
import { SHEET } from "./physics.js";

export const W = 1280, H = 720;
export const SHEET_RECT = { x: 36, y: 126, w: 1208, h: 374 };
const LEN = { y0:-2.2, y1:25.4 };   // world length (hack 0 -> tee 22 -> back 23.83)
const WID = { x0:-3.15, x1:3.15 };  // world width across the sheet
export function SX(worldY){ return SHEET_RECT.x + (worldY-LEN.y0)/(LEN.y1-LEN.y0)*SHEET_RECT.w; }
export function SY(worldX){ return SHEET_RECT.y + (worldX-WID.x0)/(WID.x1-WID.x0)*SHEET_RECT.h; }
export const SCALE_X = SHEET_RECT.w/(LEN.y1-LEN.y0); // px per metre along sheet
export const SCALE_Y = SHEET_RECT.h/(WID.x1-WID.x0); // px per metre across sheet
export function screenToWorld(px,py){
  return { y: LEN.y0 + (px-SHEET_RECT.x)/SHEET_RECT.w*(LEN.y1-LEN.y0),
           x: WID.x0 + (py-SHEET_RECT.y)/SHEET_RECT.h*(WID.x1-WID.x0) };
}
// Back-compat aliases (world x across, world y along)
export function wx(worldX){ return SY(worldX); }
export function wy(worldY){ return SX(worldY); }
const FONT = "'Segoe UI', system-ui, sans-serif";
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function panel(c,x,y,w,h,fill){ rr(c,x,y,w,h,14); c.fillStyle=fill||"rgba(8,30,48,0.90)"; c.fill();
  c.strokeStyle="rgba(140,210,240,0.35)"; c.lineWidth=1.5; c.stroke(); }
function text(c,s,x,y,size,color,align,weight){ c.fillStyle=color||"#eaf6ff"; c.font=(weight||700)+" "+size+"px "+FONT;
  c.textAlign=align||"left"; c.textBaseline="middle"; c.fillText(s,x,y); }
export function wrapText(c,s,x,y,maxW,size,color,weight,maxLines){
  c.font=(weight||600)+" "+size+"px "+FONT; c.fillStyle=color; c.textAlign="left"; c.textBaseline="middle";
  const words=String(s||"").split(" "); let line="",lines=0;
  for(const w of words){
    if(c.measureText(line+" "+w).width>maxW && line){ c.fillText(line,x,y+lines*(size+5)); lines++; line=w;
      if(lines>=(maxLines||3)) return; }
    else line=line?line+" "+w:w;
  }
  if(line) c.fillText(line,x,y+lines*(size+5));
}
const pebbles=[]; { let seed=1234567; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
  for(let i=0;i<1100;i++) pebbles.push([rnd(),rnd(),rnd()]); }
const crowdDots=[]; { let seed=987654; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
  const cols=["#f59e0b","#38bdf8","#f472b6","#a3e635","#e2e8f0","#fb7185","#facc15"];
  for(let i=0;i<300;i++) crowdDots.push([rnd(),rnd(),cols[i%cols.length]]); }

export function drawBackdrop(c,G){
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,"#06182b"); g.addColorStop(0.55,"#0a2a44"); g.addColorStop(1,"#051220");
  c.fillStyle=g; c.fillRect(0,0,W,H);
  for(let band=0;band<3;band++){
    c.beginPath();
    for(let x=0;x<=W;x+=16){
      const y=16+band*13+Math.sin(x*0.006+G.time*0.35+band*1.7)*9+Math.sin(x*0.017+G.time*0.6)*4;
      x===0?c.moveTo(x,y):c.lineTo(x,y);
    }
    c.strokeStyle=["rgba(45,255,190,0.20)","rgba(80,200,255,0.16)","rgba(190,120,255,0.13)"][band];
    c.lineWidth=9-band*2; c.stroke();
  }
  for(const [fx,fy,col] of crowdDots){
    const x=30+fx*1220, y=fy<0.5?104+fy*18:506+fy*10;
    c.fillStyle=col; c.globalAlpha=0.55; c.beginPath(); c.arc(x,y,3,0,6.29); c.fill();
  }
  c.globalAlpha=1;
}

export function drawSheet(c,G){
  const A=G.arena, R=SHEET_RECT;
  rr(c,R.x-9,R.y-9,R.w+18,R.h+18,18); c.fillStyle=A.crowd; c.fill();
  c.strokeStyle=A.accent; c.lineWidth=2.5; c.stroke();
  const ice=c.createLinearGradient(R.x,R.y,R.x+R.w,R.y+R.h);
  ice.addColorStop(0,A.ice); ice.addColorStop(0.5,"#f4fbff"); ice.addColorStop(1,A.ice2);
  rr(c,R.x,R.y,R.w,R.h,12); c.fillStyle=ice; c.fill();
  c.save(); rr(c,R.x,R.y,R.w,R.h,12); c.clip();
  c.fillStyle="rgba(90,150,190,0.20)";
  for(const [fx,fy,fr] of pebbles){ c.beginPath(); c.arc(R.x+fx*R.w,R.y+fy*R.h,0.8+fr*1.3,0,6.29); c.fill(); }
  for(let i=0;i<6;i++){ c.fillStyle="rgba(255,255,255,0.09)";
    c.fillRect(R.x,R.y+((i*71+G.time*3)%(R.h+60))-30,R.w,20); }
  const vline=(worldY,col,w)=>{c.strokeStyle=col;c.lineWidth=w||2;c.beginPath();
    c.moveTo(SX(worldY),SY(-SHEET.halfWidth));c.lineTo(SX(worldY),SY(SHEET.halfWidth));c.stroke();};
  const hline=(worldX,col,w)=>{c.strokeStyle=col;c.lineWidth=w||2;c.beginPath();
    c.moveTo(SX(-2),SY(worldX));c.lineTo(SX(25.2),SY(worldX));c.stroke();};
  hline(-SHEET.halfWidth,A.line,3); hline(SHEET.halfWidth,A.line,3);
  hline(0,"rgba(43,110,166,0.45)",2);
  // Free-guard zone
  c.fillStyle="rgba(245,158,11,0.11)";
  c.fillRect(SX(SHEET.hogY),SY(-SHEET.halfWidth),SX(SHEET.teeY)-SX(SHEET.hogY),SY(SHEET.halfWidth)-SY(-SHEET.halfWidth));
  text(c,"FREE GUARD ZONE",SX((SHEET.hogY+SHEET.teeY)/2),SY(-2.02),12,"rgba(146,90,0,0.8)","center",800);
  vline(SHEET.hogY,"#d62828",5);
  text(c,"HOG LINE",SX(SHEET.hogY),SY(2.62),12,"#b91c1c","center",900);
  vline(SHEET.teeY,"rgba(43,110,166,0.65)",2);
  vline(SHEET.backY,A.line,3);
  text(c,"BACK LINE",SX(SHEET.backY),SY(2.62),12,A.line,"center",900);
  vline(4.7,"rgba(43,110,166,0.35)",2);
  // House rings
  const hx=SX(SHEET.teeY), hy=SY(0);
  const ring=(r,col)=>{c.beginPath();c.ellipse(hx,hy,r*SCALE_X,r*SCALE_Y,0,0,6.29);c.fillStyle=col;c.fill();};
  ring(1.83,"#2563eb"); ring(1.22,"#ffffff"); ring(0.61,"#dc2626"); ring(0.15,"#ffffff");
  c.beginPath();c.ellipse(hx,hy,1.83*SCALE_X,1.83*SCALE_Y,0,0,6.29);
  c.strokeStyle="rgba(10,40,80,0.5)";c.lineWidth=2;c.stroke();
  text(c,"12",hx,hy-1.52*SCALE_Y,14,"#ffffff","center",900);
  text(c,"8",hx,hy-0.92*SCALE_Y,13,"#2563eb","center",900);
  text(c,"4",hx,hy-0.38*SCALE_Y,12,"#ffffff","center",900);
  text(c,"THE HOUSE",hx,hy+2.05*SCALE_Y,12,"rgba(20,70,110,0.75)","center",900);
  // Hack
  c.fillStyle="#334155"; rr(c,SX(0)-5,SY(-0.34),10,0.68*SCALE_Y,4); c.fill();
  text(c,"HACK",SX(0),SY(0.72),12,A.line,"center",900);
  text(c,(A.name+" · "+A.city).toUpperCase(),SX(7.6),SY(-2.62),17,"rgba(20,70,110,0.38)","center",900);
  text(c,"DELIVERY →",SX(2.6),SY(-2.62),12,"rgba(20,70,110,0.55)","center",800);
  c.restore();
}

export function drawBrushTrail(c,G){
  for(const st of G.stones){
    if(st.removed||!st.trail||st.trail.length<2) continue;
    c.strokeStyle=st.team===0?"rgba(225,29,72,0.30)":"rgba(2,132,199,0.30)"; c.lineWidth=3.5;
    c.beginPath(); st.trail.forEach((p,i)=> i?c.lineTo(SX(p.y),SY(p.x)):c.moveTo(SX(p.y),SY(p.x))); c.stroke();
  }
  for(const p of G.brushTrail){
    const a=Math.max(0,0.55-p.age*0.17);
    c.fillStyle="rgba(255,190,80,"+a+")";
    c.beginPath(); c.ellipse(SX(p.y),SY(p.x),15,10,0,0,6.29); c.fill();
    c.strokeStyle="rgba(255,255,255,"+(a*0.95)+")"; c.lineWidth=1.5;
    for(let i=-2;i<=2;i++){ c.beginPath();
      c.moveTo(SX(p.y)-13,SY(p.x)+i*4); c.lineTo(SX(p.y)+13,SY(p.x)+i*4+(p.sway||0)); c.stroke(); }
  }
}

export function drawStone(c,st,G,highlight){
  if(st.removed) return;
  const x=SX(st.y), y=SY(st.x), r=14.5;
  const col=G.teams[st.team].color;
  c.fillStyle="rgba(15,40,70,0.30)"; c.beginPath(); c.ellipse(x+3,y+5,r*1.02,r*0.88,0,0,6.29); c.fill();
  const g=c.createRadialGradient(x-r*0.35,y-r*0.4,r*0.15,x,y,r);
  g.addColorStop(0,"#fdfefe"); g.addColorStop(0.55,"#c9d6e2"); g.addColorStop(1,"#7d93a8");
  c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,6.29); c.fill();
  c.strokeStyle="#54687c"; c.lineWidth=1.6; c.stroke();
  c.beginPath(); c.arc(x,y,r*0.72,0,6.29); c.strokeStyle="rgba(90,115,140,0.55)"; c.lineWidth=2; c.stroke();
  c.save(); c.translate(x,y); c.rotate(st.angle);
  c.fillStyle=col; rr(c,-r*0.62,-r*0.2,r*1.24,r*0.4,r*0.2); c.fill();
  c.fillStyle="rgba(255,255,255,0.9)"; c.beginPath(); c.arc(0,0,r*0.17,0,6.29); c.fill();
  c.fillStyle=col; c.beginPath(); c.arc(r*0.45,0,r*0.13,0,6.29); c.fill();
  c.restore();
  if(highlight){ c.beginPath(); c.arc(x,y,r+5+Math.sin(G.time*6)*1.6,0,6.29);
    c.strokeStyle="#f59e0b"; c.lineWidth=3; c.stroke(); }
  if(st.counting){ c.beginPath(); c.arc(x,y,r+4,0,6.29);
    c.strokeStyle="rgba(217,119,6,0.95)"; c.lineWidth=2.8; c.setLineDash([5,4]); c.stroke(); c.setLineDash([]); }
}

export function drawSweepers(c,G){
  const st=G.delivery; if(!st||st.removed) return;
  const sp=Math.hypot(st.vx,st.vy); if(sp<0.15) return;
  const sweeping=G.sweep.active;
  for(const side of [-1,1]){
    const sway=sweeping?Math.sin(G.time*22+side*2)*0.14:Math.sin(G.time*3+side)*0.03;
    const bx=st.x+side*0.52+sway, by=st.y+0.62;
    const X=SX(by), Y=SY(bx), col=G.teams[st.team].color;
    c.fillStyle=col; c.beginPath(); c.ellipse(X,Y,11,14,0,0,6.29); c.fill();
    c.fillStyle="#f2c79b"; c.beginPath(); c.arc(X,Y-15,7,0,6.29); c.fill();
    c.fillStyle="#123a52"; c.beginPath(); c.arc(X,Y-17.5,7,Math.PI,0); c.fill();
    const hx2=SX(st.y+0.4), hy2=SY(st.x+sway*1.7);
    c.strokeStyle="#8a5a2b"; c.lineWidth=3.6; c.beginPath(); c.moveTo(X,Y+5); c.lineTo(hx2,hy2); c.stroke();
    c.save(); c.translate(hx2,hy2); c.rotate(Math.PI/2+sway);
    c.fillStyle=sweeping?"#f59e0b":"#d97706"; rr(c,-15,-4.5,30,9,3); c.fill(); c.restore();
    if(sweeping){ c.fillStyle="rgba(255,220,150,0.85)";
      for(let i=0;i<3;i++){ c.beginPath(); c.arc(hx2+(Math.random()-0.5)*30,hy2+(Math.random()-0.5)*14,2.1,0,6.29); c.fill(); } }
  }
  // Skip at the house calling the line
  const sx=SX(SHEET.teeY+1.15), sy=SY(-2.55);
  c.fillStyle=G.teams[st.team].color; c.beginPath(); c.ellipse(sx,sy,11,15,0,0,6.29); c.fill();
  c.fillStyle="#f2c79b"; c.beginPath(); c.arc(sx,sy-16,7,0,6.29); c.fill();
  c.strokeStyle="#8a5a2b"; c.lineWidth=3.2; c.beginPath(); c.moveTo(sx-5,sy+7); c.lineTo(sx-20,sy+26); c.stroke();
  text(c,"SKIP",sx,sy+34,10,"rgba(20,70,110,0.8)","center",900);
}

export function drawAim(c,G){
  if(G.phase!=="aim" && G.phase!=="charge") return;
  if(!G.aimStone) return;
  if(G.previewPath && G.previewPath.length>1){
    G.previewPath.forEach((p,i)=>{
      if(i%2) return;
      const a=0.95-i/G.previewPath.length*0.6;
      c.fillStyle="rgba(225,29,72,"+a+")";
      c.beginPath(); c.arc(SX(p.y),SY(p.x),4.4,0,6.29); c.fill();
      c.strokeStyle="rgba(255,255,255,"+a+")"; c.lineWidth=1.2; c.stroke();
    });
    const end=G.previewPath[G.previewPath.length-1];
    c.strokeStyle="#e11d48"; c.lineWidth=2.8;
    c.beginPath(); c.arc(SX(end.y),SY(end.x),15,0,6.29); c.stroke();
    text(c,"RESTS HERE",SX(end.y),SY(end.x)-26,12,"#9f1239","center",900);
  }
  const tx=SX(G.aimTarget.y), ty=SY(G.aimTarget.x);
  c.strokeStyle="#f59e0b"; c.lineWidth=3.2;
  c.beginPath(); c.moveTo(tx-14,ty); c.lineTo(tx+14,ty); c.moveTo(tx,ty-14); c.lineTo(tx,ty+14); c.stroke();
  c.beginPath(); c.arc(tx,ty,18,0,6.29); c.stroke();
  text(c,"BROOM",tx,ty+30,11,"#92400e","center",900);
}

function stonePips(c,x,y,team,G){
  for(let i=0;i<8;i++){
    const thrown=i<G.stonesThrown[team];
    c.beginPath(); c.arc(x+i*19,y,7.5,0,6.29);
    c.fillStyle=thrown?"rgba(120,150,175,0.35)":G.teams[team].color; c.fill();
    c.strokeStyle="rgba(255,255,255,0.7)"; c.lineWidth=1.1; c.stroke();
    if(!thrown){ c.fillStyle="#fff"; c.beginPath(); c.arc(x+i*19,y,2.4,0,6.29); c.fill(); }
  }
}

// Top bar: title, end + hammer, both teams, ends scoreboard.
export function drawLeftPanel(c,G){
  panel(c,36,34,1208,80);
  text(c,"AURORA SHEET",58,62,27,"#ffffff","left",900);
  text(c,"CHAMPIONSHIP CURLING · "+G.arena.name+", "+G.arena.city,58,90,12,"#7dd3fc","left",800);
  rr(c,356,46,196,56,12); c.fillStyle="rgba(14,80,120,0.9)"; c.fill();
  c.strokeStyle="#38bdf8"; c.lineWidth=1.6; c.stroke();
  text(c,"END "+Math.min(G.end,G.endsTotal)+" / "+G.endsTotal,454,64,21,"#ffffff","center",900);
  text(c,"HAMMER: "+G.teams[G.hammer].short+" (last stone)",454,90,12.5,"#fbbf24","center",900);
  G.teams.forEach((t,i)=>{
    const x=568+i*212;
    rr(c,x,46,200,56,12);
    c.fillStyle=i===G.turnTeam&&G.phase!=="over"?"rgba(30,90,140,0.95)":"rgba(10,40,66,0.85)"; c.fill();
    c.strokeStyle=t.color; c.lineWidth=i===G.turnTeam?3:1.6; c.stroke();
    c.fillStyle=t.color; c.beginPath(); c.arc(x+22,66,11,0,6.29); c.fill();
    c.fillStyle="#fff"; c.beginPath(); c.arc(x+22,66,3.8,0,6.29); c.fill();
    text(c,t.name,x+40,60,15.5,"#ffffff","left",900);
    text(c,t.sub.length>27?t.sub.slice(0,27)+"…":t.sub,x+40,80,10.5,"#a5d8f5","left",600);
    text(c,String(t.score),x+186,68,34,"#ffffff","right",900);
    stonePips(c,x+16,95,i,G);
    if(G.hammer===i) text(c,"HAMMER",x+196,95,9.5,"#fbbf24","right",900);
  });
  // Ends table
  const tx=1000, cols=G.endsTotal, cw=Math.min(25,(228-40)/cols);
  text(c,"ENDS",tx,50,10.5,"#7dd3fc","left",900);
  for(let e=0;e<cols;e++) text(c,String(e+1),tx+22+cw*e+cw/2,50,10.5,"#a5d8f5","center",800);
  G.teams.forEach((t,i)=>{
    const y=72+i*24;
    c.fillStyle=t.color; c.beginPath(); c.arc(tx+7,y,6,0,6.29); c.fill();
    
    for(let e=0;e<cols;e++){
      const v=t.ends[e];
      rr(c,tx+22+cw*e+1,y-10,cw-2,20,4);
      c.fillStyle=e===G.end-1?"rgba(56,189,248,0.45)":"rgba(20,60,95,0.75)"; c.fill();
      text(c,v===null||v===undefined?"·":String(v),tx+22+cw*e+cw/2,y,12.5,v>0?"#fde68a":"#cbd5e1","center",900);
    }
  });
  // Bottom-left: house reading + commentary
  panel(c,36,518,392,188);
  text(c,G.phaseTitle,58,544,19,"#ffffff","left",900);
  wrapText(c,G.phaseHint,58,568,350,13,"#bae6fd",600,2);
  rr(c,58,600,348,42,10); c.fillStyle="rgba(8,47,73,0.92)"; c.fill();
  c.strokeStyle="rgba(125,211,252,0.5)"; c.stroke();
  text(c,"HOUSE NOW",72,613,10.5,"#7dd3fc","left",900);
  text(c,G.houseText.length>46?G.houseText.slice(0,46)+"…":G.houseText,72,631,13.5,"#ffffff","left",800);
  wrapText(c,"“"+G.commentary+"”",58,662,350,13.5,"#e0f2fe",600,2);
}

// Bottom middle/right: buttons + meters.
export function drawRightPanel(c,G){
  panel(c,440,518,804,188);
  for(const b of G.buttons){
    rr(c,b.x,b.y,b.w,b.h,11);
    c.fillStyle=b.active?"#0e7490":(b.hover?"rgba(30,90,140,0.95)":"rgba(13,55,88,0.92)"); c.fill();
    c.strokeStyle=b.active?"#22d3ee":"rgba(125,211,252,0.45)"; c.lineWidth=b.active?2.6:1.4; c.stroke();
    text(c,b.label,b.x+13,b.y+b.h/2-(b.sub?9:0),14.5,"#ffffff","left",900);
    if(b.sub) text(c,b.sub.length>44?b.sub.slice(0,44)+"…":b.sub,b.x+13,b.y+b.h/2+12,10.5,"#a5d8f5","left",600);
    if(b.right) text(c,b.right,b.x+b.w-11,b.y+b.h/2,13,"#fbbf24","right",900);
  }
  if(G.showMeters){
    const mx=462,mw=500,my=632;
    text(c,"WEIGHT  hog-to-hog "+G.weightSeconds.toFixed(1)+"s",mx,my,12,"#7dd3fc","left",900);
    text(c,Math.round(G.power*100)+"%",mx+mw,my,16,"#ffffff","right",900);
    const grad=c.createLinearGradient(mx,0,mx+mw,0);
    grad.addColorStop(0,"#38bdf8"); grad.addColorStop(0.5,"#22c55e"); grad.addColorStop(0.75,"#f59e0b"); grad.addColorStop(1,"#ef4444");
    rr(c,mx,my+11,mw,18,8); c.fillStyle="rgba(15,45,75,0.92)"; c.fill();
    if(G.power>0.01){ rr(c,mx,my+11,mw*Math.min(1,G.power),18,8); c.fillStyle=grad; c.fill(); }
    for(const [f,lab] of [[0.45,"GUARD"],[0.53,"DRAW"],[0.77,"HIT"]]){
      c.strokeStyle="#fff"; c.lineWidth=2; c.beginPath(); c.moveTo(mx+mw*f,my+8); c.lineTo(mx+mw*f,my+32); c.stroke();
      text(c,lab,mx+mw*f,my+42,10,"#e0f2fe","center",800);
    }
    const tx2=990,tw=232;
    text(c,"TURN (Q/E)",tx2,my,12,"#7dd3fc","left",900);
    text(c,G.spin<-0.15?"IN ←":G.spin>0.15?"OUT →":"STRAIGHT",tx2+tw,my,13.5,"#ffffff","right",900);
    rr(c,tx2,my+11,tw,13,7); c.fillStyle="rgba(15,45,75,0.92)"; c.fill();
    c.fillStyle="#a78bfa"; c.beginPath(); c.arc(tx2+tw*(0.5+G.spin/2.4),my+17.5,9,0,6.29); c.fill();
    c.strokeStyle="#fff"; c.lineWidth=2; c.stroke();
    text(c,"SWEEP",tx2,my+42,11,"#7dd3fc","left",900);
    rr(c,tx2+62,my+35,tw-62,13,7); c.fillStyle="rgba(15,45,75,0.92)"; c.fill();
    if(G.sweep.power>0.01){ rr(c,tx2+62,my+35,(tw-62)*G.sweep.power,13,7); c.fillStyle="#f59e0b"; c.fill(); }
  }
  text(c,"M mute · P pause · H help · F fast-forward",842,694,11,"#7ba7c4","center",600);
}

export function drawBanner(c,G){
  if(!G.banner) return;
  const a=Math.min(1,G.bannerT*3)*Math.min(1,Math.max(0,(G.bannerDur-G.bannerT)*2));
  c.globalAlpha=a;
  rr(c,300,252,680,100,18); c.fillStyle="rgba(6,32,54,0.95)"; c.fill();
  c.strokeStyle="#fbbf24"; c.lineWidth=3; c.stroke();
  text(c,G.banner,640,290,34,"#ffffff","center",900);
  if(G.bannerSub) text(c,G.bannerSub,640,326,16,"#bae6fd","center",700);
  c.globalAlpha=1;
}
export { rr, panel, text, FONT };
