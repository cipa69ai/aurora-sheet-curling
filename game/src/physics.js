// AURORA SHEET — curling physics: friction, curl from rotation, stone collisions,
// sweeping (less friction, straighter line), hog/back lines and house scoring.
// World units are metres (length compressed for screen). Hack y=0, tee y=22, x in [-2.375, 2.375].
export const SHEET = {
  halfWidth: 2.375, hackY: 0, hogY: 15.5, teeY: 22, backY: 23.83,
  houseR: 1.83, stoneR: 0.19, guardZoneTop: 20.17, // free-guard zone: hog line to tee line
};
export const FRICTION = 1.55;      // m/s^2 deceleration on fresh pebble
export const CURL_ACCEL = 0.17;    // peak lateral acceleration from rotation
export const RESTITUTION = 0.92;   // granite-on-granite

let nextId = 1;
export function makeStone(team, x, y){
  return { id: nextId++, team, x, y, vx:0, vy:0, spin:0, angle:Math.random()*6.28,
           moving:false, removed:false, delivered:false, trail:[], hitSomething:false };
}
export function speedOf(s){ return Math.hypot(s.vx, s.vy); }

// Advance every stone by dt seconds. sweep = {active, stoneId, power 0..1} for the
// stone currently being swept: sweeping warms the ice, cutting friction and curl,
// so the stone runs farther and straighter — exactly what real sweeping does.
export function stepPhysics(stones, dt, ice, sweep, events){
  const sub = Math.max(1, Math.ceil(dt / 0.004));
  const h = dt / sub;
  for(let k=0;k<sub;k++){
    for(const s of stones){
      if(s.removed || !s.moving) continue;
      const sp = speedOf(s);
      if(sp <= 0.001){ s.moving=false; s.vx=s.vy=0; continue; }
      const swept = sweep && sweep.active && sweep.stoneId === s.id;
      const fric = FRICTION * ice.speed * (swept ? 1 - 0.38*sweep.power : 1);
      // Curl grows as the stone slows: lateral accel peaks late in the slide.
      const curlFactor = Math.min(1, 2.6 / (sp + 0.9)) * (swept ? 1 - 0.55*sweep.power : 1);
      const lat = CURL_ACCEL * ice.curl * s.spin * curlFactor;
      const px = s.vy/sp, py = -s.vx/sp; // right-hand perpendicular: +spin curls right
      s.vx += px * lat * h; s.vy += py * lat * h;
      const ns = Math.max(0, sp - fric*h);
      if(ns === 0){ s.vx=s.vy=0; s.moving=false; }
      else { const f = ns/sp; s.vx*=f; s.vy*=f; }
      s.x += s.vx*h; s.y += s.vy*h;
      s.angle += s.spin * h * 1.4;
      // Side lines: a stone that fully crosses is out of play.
      if(Math.abs(s.x) > SHEET.halfWidth + SHEET.stoneR*0.4 || s.y > SHEET.backY + 1.6 || s.y < -2.5){
        if(!s.removed){ s.removed=true; s.moving=false; if(events) events.push({type:"out", stone:s}); }
      }
    }
    collide(stones, events);
  }
  for(const s of stones){
    if(s.moving && speedOf(s) < 0.02){ s.moving=false; s.vx=s.vy=0; }
  }
}

function collide(stones, events){
  const R = SHEET.stoneR*2;
  for(let i=0;i<stones.length;i++){
    const a = stones[i]; if(a.removed) continue;
    for(let j=i+1;j<stones.length;j++){
      const b = stones[j]; if(b.removed) continue;
      let dx = b.x-a.x, dy = b.y-a.y;
      let d2 = dx*dx+dy*dy;
      if(d2 >= R*R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx/d, ny = dy/d;
      const overlap = (R-d)/2 + 0.0005;
      a.x -= nx*overlap; a.y -= ny*overlap;
      b.x += nx*overlap; b.y += ny*overlap;
      const rvx = b.vx-a.vx, rvy = b.vy-a.vy;
      const vn = rvx*nx + rvy*ny;
      if(vn < 0){
        const impulse = -(1+RESTITUTION)*vn/2;
        a.vx -= impulse*nx; a.vy -= impulse*ny;
        b.vx += impulse*nx; b.vy += impulse*ny;
        // Tangential grab: a glancing hit spins both stones.
        const tx = -ny, ty = nx, vt = rvx*tx + rvy*ty;
        a.spin = clamp(a.spin - vt*0.22, -1.6, 1.6);
        b.spin = clamp(b.spin + vt*0.22, -1.6, 1.6);
        a.moving = b.moving = true;
        a.hitSomething = b.hitSomething = true;
        if(events && Math.abs(vn) > 0.25) events.push({type:"hit", a, b, force:Math.abs(vn)});
      }
    }
  }
}
export function clamp(v, lo, hi){ return Math.max(lo, Math.min(hi, v)); }
export function distToTee(s){ return Math.hypot(s.x, s.y - SHEET.teeY); }
export function inHouse(s){ return !s.removed && distToTee(s) <= SHEET.houseR + SHEET.stoneR; }
export function inGuardZone(s){
  return !s.removed && s.y > SHEET.hogY && s.y < SHEET.teeY && !inHouse(s) &&
         Math.abs(s.x) <= SHEET.halfWidth;
}

// Score an end: only the team with the closest stone counts, one point per stone
// closer than the opponent's best. Returns {team, points, counting:[ids]}.
export function scoreEnd(stones){
  const live = stones.filter(inHouse).sort((a,b)=>distToTee(a)-distToTee(b));
  if(!live.length) return { team:-1, points:0, counting:[] };
  const winner = live[0].team;
  const oppBest = live.find(s=>s.team!==winner);
  const limit = oppBest ? distToTee(oppBest) : Infinity;
  const counting = live.filter(s=>s.team===winner && distToTee(s) < limit);
  return { team:winner, points:counting.length, counting:counting.map(s=>s.id) };
}
export function shotStone(stones, team){
  const live = stones.filter(s=>!s.removed && s.team===team).sort((a,b)=>distToTee(a)-distToTee(b));
  return live[0] || null;
}

// Simulate a delivery without touching the real stones (AI + aim preview).
export function simulate(stones, delivery, ice, seconds){
  const clones = stones.filter(s=>!s.removed).map(s=>({ ...s, trail:[], moving:false, vx:0, vy:0 }));
  const thrown = makeStone(delivery.team, delivery.x, SHEET.hackY);
  thrown.vx = delivery.vx; thrown.vy = delivery.vy; thrown.spin = delivery.spin;
  thrown.moving = true; thrown.delivered = true;
  const all = [...clones, thrown];
  const path = [{x:thrown.x, y:thrown.y}];
  let t = 0; const dt = 1/60;
  while(t < (seconds||14) && all.some(s=>s.moving)){
    stepPhysics(all, dt, ice, null, null);
    t += dt;
    if(path.length < 400 && (path.length===0 || Math.hypot(thrown.x-path[path.length-1].x, thrown.y-path[path.length-1].y) > 0.35))
      path.push({x:thrown.x, y:thrown.y});
  }
  return { stones: all, thrown, path };
}
// Delivery velocity for a target weight: weight 1.0 = draw that stops on the tee.
export function deliveryVelocity(angle, weight, ice){
  const drawV = Math.sqrt(2 * FRICTION * ice.speed * SHEET.teeY);
  const v = drawV * weight;
  return { vx: Math.sin(angle)*v, vy: Math.cos(angle)*v, speed:v, drawSpeed:drawV };
}
export function anyMoving(stones){ return stones.some(s=>s.moving && !s.removed); }
