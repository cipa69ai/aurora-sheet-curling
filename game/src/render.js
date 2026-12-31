// AURORA SHEET — renderer. Top-down championship sheet: pebbled ice, painted house
// rings, granite stones with coloured handles, brush trail while sweeping, full
// scoreboard with ends/hammer/stones, aim line with curl preview and weight meter.
import { SHEET, distToTee } from "./physics.js";

export const W = 1280, H = 720;
export const SHEET_RECT = { x: 438, y: 14, w: 404, h: 692 };
const WORLD = { x0:-3.05, x1:3.05, y0:-2.6, y1:34.1 };
export function wx(x){ return SHEET_RECT.x + (x-WORLD.x0)/(WORLD.x1-WORLD.x0)*SHEET_RECT.w; }
export function wy(y){ return SHEET_RECT.y + SHEET_RECT.h - (y-WORLD.y0)/(WORLD.y1-WORLD.y0)*SHEET_RECT.h; }
export function wScale(){ return SHEET_RECT.w/(WORLD.x1-WORLD.x0); }
export function screenToWorld(px,py){
  return { x: WORLD.x0 + (px-SHEET_RECT.x)/SHEET_RECT.w*(WORLD.x1-WORLD.x0),
           y: WORLD.y0 + (SHEET_RECT.y+SHEET_RECT.h-py)/SHEET_RECT.h*(WORLD.y1-WORLD.y0) };
}
const FONT = "'Segoe UI', system-ui, sans-serif";
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function panel(c,x,y,w,h,fill){ rr(c,x,y,w,h,14); c.fillStyle=fill||"rgba(8,30,48,0.88)"; c.fill();
  c.strokeStyle="rgba(140,210,240,0.35)"; c.lineWidth=1.5; c.stroke(); }
function text(c,s,x,y,size,color,align,weight){ c.fillStyle=color||"#eaf6ff"; c.font=(weight||700)+" "+size+"px "+FONT;
  c.textAlign=align||"left"; c.textBaseline="middle"; c.fillText(s,x,y); }

// Deterministic pebble speckle so the ice looks the same every frame.
const pebbles=[]; { let seed=1234567; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
  for(let i=0;i<900;i++) pebbles.push([rnd(),rnd(),rnd()]); }
const crowdDots=[]; { let seed=987654; const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
  const cols=["#f59e0b","#38bdf8","#f472b6","#a3e635","#e2e8f0","#fb7185","#facc15"];
  for(let i=0;i<260;i++) crowdDots.push([rnd(),rnd(),cols[i%cols.length]]); }

export function drawBackdrop(c,G){
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,"#06182b"); g.addColorStop(0.55,"#0a2a44"); g.addColorStop(1,"#051220");
  c.fillStyle=g; c.fillRect(0,0,W,H);
  // Aurora ribbons
  for(let band=0;band<3;band++){
    c.beginPath();
    for(let x=0;x<=W;x+=16){
      const y=26+band*22+Math.sin(x*0.006+G.time*0.35+band*1.7)*16+Math.sin(x*0.017+G.time*0.6)*6;
      x===0?c.moveTo(x,y):c.lineTo(x,y);
    }
    c.strokeStyle=["rgba(45,255,190,0.20)","rgba(80,200,255,0.16)","rgba(190,120,255,0.13)"][band];
    c.lineWidth=13-band*3; c.stroke();
  }
  // Crowd banks left/right edges
  for(const [fx,fy,col] of crowdDots){
    const left=fx<0.5, x=left?8+fx*36:W-44+ (fx-0.5)*72, y=90+fy*560;
    c.fillStyle=col; c.globalAlpha=0.5; c.beginPath(); c.arc(x,y,3.1,0,6.29); c.fill();
  }
  c.globalAlpha=1;
}

export function drawSheet(c,G){
  const A=G.arena, R=SHEET_RECT, s=wScale();
  // Boards + ice
  rr(c,R.x-10,R.y-8,R.w+20,R.h+16,18); c.fillStyle=A.crowd; c.fill();
  c.strokeStyle=A.accent; c.lineWidth=2.5; c.stroke();
  const ice=c.createLinearGradient(R.x,R.y,R.x+R.w,R.y+R.h);
  ice.addColorStop(0,A.ice); ice.addColorStop(0.5,"#f4fbff"); ice.addColorStop(1,A.ice2);
  rr(c,R.x,R.y,R.w,R.h,12); c.fillStyle=ice; c.fill();
  c.save(); rr(c,R.x,R.y,R.w,R.h,12); c.clip();
  // Pebble speckle + skate sheen bands
  c.fillStyle="rgba(90,150,190,0.20)";
  for(const [fx,fy,fr] of pebbles){ c.beginPath(); c.arc(R.x+fx*R.w,R.y+fy*R.h,0.8+fr*1.3,0,6.29); c.fill(); }
  for(let i=0;i<5;i++){ c.fillStyle="rgba(255,255,255,0.10)";
    c.fillRect(R.x+ (i*97+G.time*4)%(R.w+80)-40, R.y, 26, R.h); }
  // Sheet markings
  const line=(x1,y1,x2,y2,col,w)=>{c.strokeStyle=col;c.lineWidth=w||2;c.beginPath();c.moveTo(wx(x1),wy(y1));c.lineTo(wx(x2),wy(y2));c.stroke();};
  line(-SHEET.halfWidth,-2.4,-SHEET.halfWidth,33.9,A.line,3);
  line(SHEET.halfWidth,-2.4,SHEET.halfWidth,33.9,A.line,3);
  line(0,-2.4,0,33.9,"rgba(43,110,166,0.45)",2);                       // centre line
  line(-SHEET.halfWidth,SHEET.hogY,SHEET.halfWidth,SHEET.hogY,"#d62828",5); // hog line
  line(-SHEET.halfWidth,SHEET.teeY,SHEET.halfWidth,SHEET.teeY,"rgba(43,110,166,0.6)",2); // tee line
  line(-SHEET.halfWidth,SHEET.backY,SHEET.halfWidth,SHEET.backY,A.line,3);  // back line
  line(-SHEET.halfWidth,6.4,SHEET.halfWidth,6.4,"rgba(43,110,166,0.35)",2);
  text(c,"HOG LINE",wx(-2.3),wy(SHEET.hogY)-11,11,"#b91c1c","left",800);
  text(c,"BACK LINE",wx(2.3),wy(SHEET.backY)+12,11,A.line,"right",800);
  // Free-guard zone shading
  c.fillStyle="rgba(245,158,11,0.10)";
  c.fillRect(wx(-SHEET.halfWidth),wy(SHEET.teeY),SHEET.halfWidth*2*s,wy(SHEET.hogY)-wy(SHEET.teeY));
  text(c,"FREE GUARD ZONE",wx(0),wy(24.2),11,"rgba(146,90,0,0.75)","center",800);
  // House rings: 12ft blue, 8ft white, 4ft red, button white
  const hx=wx(0), hy=wy(SHEET.teeY);
  const ring=(r,col)=>{c.beginPath();c.arc(hx,hy,r*s,0,6.29);c.fillStyle=col;c.fill();};
  ring(1.83,"#2563eb"); ring(1.22,"#ffffff"); ring(0.61,"#dc2626"); ring(0.15,"#ffffff");
  c.beginPath();c.arc(hx,hy,1.83*s,0,6.29);c.strokeStyle="rgba(10,40,80,0.5)";c.lineWidth=2;c.stroke();
  text(c,"12",hx+1.55*s,hy,13,"#ffffff","center",900);
  text(c,"8",hx+0.92*s,hy,12,"#2563eb","center",900);
  text(c,"4",hx+0.4*s,hy,11,"#ffffff","center",900);
  // Hack at delivery end
  c.fillStyle="#334155"; rr(c,wx(-0.32),wy(0.15),0.64*s,10,4); c.fill();
  text(c,"HACK",wx(0),wy(-0.55),11,A.line,"center",800);
  // Arena name painted on ice
  c.save(); c.translate(wx(-2.05),wy(14)); c.rotate(-Math.PI/2);
  text(c,(A.name+" · "+A.city).toUpperCase(),0,0,17,"rgba(20,70,110,0.4)","center",900); c.restore();
  c.restore();
}

export function drawBrushTrail(c,G){
  // Swept path: warm, glossy streaks where the brooms have been.
  for(const p of G.brushTrail){
    const a=Math.max(0,0.5-p.age*0.16);
    c.fillStyle="rgba(255,190,80,"+a+")";
    c.beginPath(); c.ellipse(wx(p.x),wy(p.y),13,7,p.rot||0,0,6.29); c.fill();
    c.strokeStyle="rgba(255,255,255,"+(a*0.9)+")"; c.lineWidth=1.4;
    for(let i=-2;i<=2;i++){ c.beginPath();
      c.moveTo(wx(p.x)-11,wy(p.y)+i*3.2); c.lineTo(wx(p.x)+11,wy(p.y)+i*3.2+(p.sway||0)); c.stroke(); }
  }
  // Stone trails (faint carved lines)
  for(const st of G.stones){
    if(st.removed||!st.trail||st.trail.length<2) continue;
    c.strokeStyle=st.team===0?"rgba(225,29,72,0.28)":"rgba(2,132,199,0.28)"; c.lineWidth=3;
    c.beginPath(); st.trail.forEach((p,i)=> i?c.lineTo(wx(p.x),wy(p.y)):c.moveTo(wx(p.x),wy(p.y))); c.stroke();
  }
}

export function drawStone(c,st,G,highlight){
  if(st.removed) return;
  const x=wx(st.x), y=wy(st.y), r=SHEET.stoneR*wScale();
  const col=G.teams[st.team].color;
  c.fillStyle="rgba(15,40,70,0.30)"; c.beginPath(); c.ellipse(x+3,y+5,r*1.02,r*0.9,0,0,6.29); c.fill();
  const g=c.createRadialGradient(x-r*0.35,y-r*0.4,r*0.15,x,y,r);
  g.addColorStop(0,"#fdfefe"); g.addColorStop(0.55,"#c9d6e2"); g.addColorStop(1,"#7d93a8");
  c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,6.29); c.fill();
  c.strokeStyle="#54687c"; c.lineWidth=1.6; c.stroke();
  // Running band + coloured handle, rotated by the stone's spin angle
  c.beginPath(); c.arc(x,y,r*0.72,0,6.29); c.strokeStyle="rgba(90,115,140,0.55)"; c.lineWidth=2; c.stroke();
  c.save(); c.translate(x,y); c.rotate(st.angle);
  c.fillStyle=col; rr(c,-r*0.62,-r*0.2,r*1.24,r*0.4,r*0.2); c.fill();
  c.fillStyle="rgba(255,255,255,0.85)"; c.beginPath(); c.arc(0,0,r*0.17,0,6.29); c.fill();
  c.fillStyle=col; c.beginPath(); c.arc(r*0.45,0,r*0.13,0,6.29); c.fill();
  c.restore();
  if(highlight){ c.beginPath(); c.arc(x,y,r+5+Math.sin(G.time*6)*1.6,0,6.29);
    c.strokeStyle="#fbbf24"; c.lineWidth=3; c.stroke(); }
  if(st.counting){ c.beginPath(); c.arc(x,y,r+3.5,0,6.29);
    c.strokeStyle="rgba(250,204,21,0.95)"; c.lineWidth=2.6; c.setLineDash([5,4]); c.stroke(); c.setLineDash([]); }
}

// Two sweepers with brooms working in front of the moving stone.
export function drawSweepers(c,G){
  const st=G.delivery; if(!st||st.removed) return;
  const sp=Math.hypot(st.vx,st.vy); if(sp<0.15) return;
  const nx=st.vx/sp, ny=st.vy/sp, px=-ny, py=nx;
  const sweeping=G.sweep.active;
  for(const side of [-1,1]){
    const sway=sweeping?Math.sin(G.time*22+side*2)*0.16:Math.sin(G.time*3+side)*0.03;
    const bx=st.x+nx*0.55+px*side*0.42+px*sway, by=st.y+ny*0.55+py*side*0.42+py*sway;
    const X=wx(bx), Y=wy(by), col=G.teams[st.team].color;
    // body
    c.fillStyle=col; c.beginPath(); c.ellipse(X,Y,10,13,0,0,6.29); c.fill();
    c.fillStyle="#f2c79b"; c.beginPath(); c.arc(X,Y-13,6.5,0,6.29); c.fill();
    c.fillStyle="#123a52"; c.beginPath(); c.arc(X,Y-15.5,6.5,Math.PI,0); c.fill(); // cap
    // broom to the ice in front of the stone
    const hx2=wx(st.x+nx*0.34+px*sway*1.6), hy2=wy(st.y+ny*0.34+py*sway*1.6);
    c.strokeStyle="#8a5a2b"; c.lineWidth=3.4; c.beginPath(); c.moveTo(X,Y+4); c.lineTo(hx2,hy2); c.stroke();
    c.save(); c.translate(hx2,hy2); c.rotate(Math.atan2(hy2-Y,hx2-X)+Math.PI/2);
    c.fillStyle=sweeping?"#f59e0b":"#d97706"; rr(c,-13,-4,26,8,3); c.fill(); c.restore();
    if(sweeping){ c.fillStyle="rgba(255,220,150,0.8)";
      for(let i=0;i<3;i++){ c.beginPath(); c.arc(hx2+(Math.random()-0.5)*26,hy2+(Math.random()-0.5)*12,2,0,6.29); c.fill(); } }
  }
  // Skip standing at the house calling the line
  const sx=wx(2.75), sy=wy(SHEET.teeY+0.6);
  c.fillStyle=G.teams[st.team].color; c.beginPath(); c.ellipse(sx,sy,10,14,0,0,6.29); c.fill();
  c.fillStyle="#f2c79b"; c.beginPath(); c.arc(sx,sy-14,6.5,0,6.29); c.fill();
  c.strokeStyle="#8a5a2b"; c.lineWidth=3; c.beginPath(); c.moveTo(sx-4,sy+6); c.lineTo(sx-16,sy+24); c.stroke();
}

export function drawAim(c,G){
  if(G.phase!=="aim" && G.phase!=="charge") return;
  const st=G.aimStone; if(!st) return;
  // Predicted curl path
  if(G.previewPath && G.previewPath.length>1){
    G.previewPath.forEach((p,i)=>{
      if(i%2) return;
      const a=0.95-i/G.previewPath.length*0.65;
      c.fillStyle="rgba(225,29,72,"+a+")";
      c.beginPath(); c.arc(wx(p.x),wy(p.y),i===G.previewPath.length-1?7:4.2,0,6.29); c.fill();
      c.strokeStyle="rgba(255,255,255,"+a+")"; c.lineWidth=1.2; c.stroke();
    });
    const end=G.previewPath[G.previewPath.length-1];
    c.strokeStyle="#e11d48"; c.lineWidth=2.6;
    c.beginPath(); c.arc(wx(end.x),wy(end.y),13,0,6.29); c.stroke();
    text(c,"RESTS HERE",wx(end.x)+18,wy(end.y),12,"#9f1239","left",900);
  }
  // Broom target marker where the skip holds the brush
  const tx=wx(G.aimTarget.x), ty=wy(G.aimTarget.y);
  c.strokeStyle="#f59e0b"; c.lineWidth=3;
  c.beginPath(); c.moveTo(tx-13,ty); c.lineTo(tx+13,ty); c.moveTo(tx,ty-13); c.lineTo(tx,ty+13); c.stroke();
  c.beginPath(); c.arc(tx,ty,17,0,6.29); c.stroke();
  text(c,"BROOM",tx+22,ty-12,11,"#92400e","left",900);
}

function stonePips(c,x,y,team,G){
  for(let i=0;i<8;i++){
    const thrown=i<G.stonesThrown[team];
    c.beginPath(); c.arc(x+i*21,y,8,0,6.29);
    c.fillStyle=thrown?"rgba(120,150,175,0.35)":G.teams[team].color; c.fill();
    c.strokeStyle="rgba(255,255,255,0.7)"; c.lineWidth=1.2; c.stroke();
    if(!thrown){ c.fillStyle="#fff"; c.beginPath(); c.arc(x+i*21,y,2.6,0,6.29); c.fill(); }
  }
}

export function drawLeftPanel(c,G){
  panel(c,56,14,368,692);
  text(c,"AURORA SHEET",240,44,30,"#ffffff","center",900);
  text(c,"CHAMPIONSHIP CURLING",240,72,13,"#7dd3fc","center",800);
  text(c,G.arena.name+" · "+G.arena.city+" · "+G.modeLabel,240,94,13,"#bae6fd","center",700);
  // End / hammer banner
  rr(c,76,112,328,52,12); c.fillStyle="rgba(14,80,120,0.85)"; c.fill();
  c.strokeStyle="#38bdf8"; c.lineWidth=1.6; c.stroke();
  text(c,"END "+Math.min(G.end,G.endsTotal)+" / "+G.endsTotal,96,138,24,"#ffffff","left",900);
  const ham=G.teams[G.hammer];
  text(c,"HAMMER: "+(G.hammer===0?"YOU":ham.short),384,128,15,"#fbbf24","right",900);
  text(c,"last stone advantage",384,150,11.5,"#fde68a","right",600);
  // Team cards
  G.teams.forEach((t,i)=>{
    const y=178+i*96;
    rr(c,76,y,328,84,12); c.fillStyle=i===G.turnTeam&&G.phase!=="over"?"rgba(30,90,140,0.95)":"rgba(10,40,66,0.8)"; c.fill();
    c.strokeStyle=t.color; c.lineWidth=i===G.turnTeam?3:1.6; c.stroke();
    c.fillStyle=t.color; c.beginPath(); c.arc(104,y+26,13,0,6.29); c.fill();
    c.fillStyle="#fff"; c.beginPath(); c.arc(104,y+26,4.5,0,6.29); c.fill();
    text(c,t.name,126,y+20,18,"#ffffff","left",900);
    text(c,t.sub,126,y+42,12.5,"#a5d8f5","left",600);
    text(c,String(t.score),384,y+30,40,"#ffffff","right",900);
    if(G.hammer===i) text(c,"HAMMER",384,y+58,11,"#fbbf24","right",900);
    stonePips(c,92,y+66,i,G);
    text(c,(8-G.stonesThrown[i])+" stones left",384,y+66,11.5,"#a5d8f5","right",700);
  });
  // Scoreboard by ends
  const sy=382;
  text(c,"SCOREBOARD",76,sy,14,"#7dd3fc","left",900);
  const cols=G.endsTotal, cw=Math.min(34,(328-86)/cols);
  text(c,"",76,sy+24,12,"#fff");
  for(let e=0;e<cols;e++) text(c,String(e+1),76+86+cw*e+cw/2,sy+24,12,"#a5d8f5","center",800);
  text(c,"TOT",76+86+cw*cols+16,sy+24,12,"#fbbf24","center",900);
  G.teams.forEach((t,i)=>{
    const y=sy+48+i*30;
    c.fillStyle=t.color; c.beginPath(); c.arc(86,y,7,0,6.29); c.fill();
    text(c,t.short,100,y,13,"#ffffff","left",800);
    for(let e=0;e<cols;e++){
      const v=t.ends[e];
      rr(c,76+86+cw*e+1.5,y-12,cw-3,24,5);
      c.fillStyle=e===G.end-1?"rgba(56,189,248,0.4)":"rgba(20,60,95,0.7)"; c.fill();
      text(c,v===null||v===undefined?"·":String(v),76+86+cw*e+cw/2,y,14,v>0?"#fde68a":"#cbd5e1","center",900);
    }
    text(c,String(t.score),76+86+cw*cols+16,y,17,"#ffffff","center",900);
  });
  // Live house reading
  const hy2=sy+118;
  rr(c,76,hy2,328,58,12); c.fillStyle="rgba(8,47,73,0.9)"; c.fill();
  c.strokeStyle="rgba(125,211,252,0.5)"; c.stroke();
  text(c,"HOUSE NOW",92,hy2+16,12,"#7dd3fc","left",900);
  text(c,G.houseText,92,hy2+40,16.5,"#ffffff","left",800);
  // Commentary
  text(c,"COMMENTARY",76,hy2+84,12,"#7dd3fc","left",900);
  wrapText(c,G.commentary,76,hy2+106,328,15,"#e0f2fe",600,3);
}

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

export function drawRightPanel(c,G){
  panel(c,862,14,362,692);
  text(c,G.phaseTitle,1043,42,21,"#ffffff","center",900);
  wrapText(c,G.phaseHint,886,70,314,14,"#bae6fd",600,2);
  // Shot type buttons (rects owned by main, drawn here)
  for(const b of G.buttons){
    rr(c,b.x,b.y,b.w,b.h,11);
    c.fillStyle=b.active?"#0e7490":(b.hover?"rgba(30,90,140,0.95)":"rgba(13,55,88,0.9)"); c.fill();
    c.strokeStyle=b.active?"#22d3ee":"rgba(125,211,252,0.45)"; c.lineWidth=b.active?2.6:1.4; c.stroke();
    text(c,b.label,b.x+14,b.y+b.h/2-(b.sub?9:0),15.5,"#ffffff","left",900);
    if(b.sub) text(c,b.sub,b.x+14,b.y+b.h/2+12,11.5,"#a5d8f5","left",600);
    if(b.right) text(c,b.right,b.x+b.w-12,b.y+b.h/2,14,"#fbbf24","right",900);
  }
  if(G.showMeters){
    const my=470;
    text(c,"WEIGHT  (hog-to-hog "+G.weightSeconds.toFixed(1)+"s)",886,my,13,"#7dd3fc","left",900);
    // Weight meter with draw/guard/takeout zones
    const mx=886,mw=314;
    const grad=c.createLinearGradient(mx,0,mx+mw,0);
    grad.addColorStop(0,"#38bdf8"); grad.addColorStop(0.45,"#22c55e"); grad.addColorStop(0.72,"#f59e0b"); grad.addColorStop(1,"#ef4444");
    rr(c,mx,my+14,mw,22,8); c.fillStyle="rgba(15,45,75,0.9)"; c.fill();
    rr(c,mx,my+14,mw*Math.min(1,G.power),22,8); c.fillStyle=grad; c.fill();
    for(const [f,lab] of [[0.45,"GUARD"],[0.53,"DRAW"],[0.77,"HIT"]]){
      c.strokeStyle="#fff"; c.lineWidth=2; c.beginPath(); c.moveTo(mx+mw*f,my+11); c.lineTo(mx+mw*f,my+39); c.stroke();
      text(c,lab,mx+mw*f,my+50,10.5,"#e0f2fe","center",800);
    }
    text(c,Math.round(G.power*100)+"%",mx+mw,my-2,17,"#ffffff","right",900);
    // Curl / turn selector readout
    const cy=my+82;
    text(c,"TURN",886,cy,13,"#7dd3fc","left",900);
    text(c,G.spin<-0.15?"IN-TURN  curls left":G.spin>0.15?"OUT-TURN  curls right":"STRAIGHT",1200,cy,14.5,"#ffffff","right",900);
    rr(c,mx,cy+12,mw,14,7); c.fillStyle="rgba(15,45,75,0.9)"; c.fill();
    c.fillStyle="#a78bfa"; const cx=mx+mw*(0.5+G.spin/2.4);
    c.beginPath(); c.arc(cx,cy+19,10,0,6.29); c.fill();
    c.strokeStyle="#fff"; c.lineWidth=2; c.stroke();
    text(c,"Q",mx+4,cy+42,11,"#a5d8f5","left",800);
    text(c,"E",mx+mw-4,cy+42,11,"#a5d8f5","right",800);
    // Sweep meter
    const swy=cy+66;
    text(c,"SWEEPING",886,swy,13,"#7dd3fc","left",900);
    text(c,G.sweep.active?"HARD! line straightens, stone runs":"hold SPACE / wiggle mouse",1200,swy,12,"#fde68a","right",800);
    rr(c,mx,swy+10,mw,16,8); c.fillStyle="rgba(15,45,75,0.9)"; c.fill();
    if(G.sweep.power>0.01){ rr(c,mx,swy+10,mw*G.sweep.power,16,8); c.fillStyle="#f59e0b"; c.fill(); }
  }
  text(c,"M mute · P pause · H help · F fast-forward",1043,690,11.5,"#7ba7c4","center",600);
}

export function drawBanner(c,G){
  if(!G.banner) return;
  const a=Math.min(1,G.bannerT*3)*Math.min(1,Math.max(0,(G.bannerDur-G.bannerT)*2));
  c.globalAlpha=a;
  rr(c,300,300,680,104,18); c.fillStyle="rgba(6,32,54,0.94)"; c.fill();
  c.strokeStyle="#fbbf24"; c.lineWidth=3; c.stroke();
  text(c,G.banner,640,338,36,"#ffffff","center",900);
  if(G.bannerSub) text(c,G.bannerSub,640,376,17,"#bae6fd","center",700);
  c.globalAlpha=1;
}
export { rr, panel, text, FONT };
