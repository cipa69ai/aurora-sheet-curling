// AURORA SHEET — skip AI. The AI does not cheat: it plays the same physics you do.
// For each candidate shot (draws to spots in the house, guards, take-outs on your
// counting stones, freezes, raises) it simulates the delivery on a cloned sheet,
// scores the resulting position the way a skip would, and picks the best — then
// adds aim/weight error scaled by the skip's skill, so club skips miss like club
// skips and Aurora-class skips barely miss at all.
import { SHEET, simulate, scoreEnd, distToTee, inHouse, inGuardZone, clamp } from "./physics.js";

function evaluatePosition(stones, team, ctx){
  const foe = 1-team;
  const res = scoreEnd(stones);
  let v = 0;
  if(res.team === team) v += 2.6 * res.points;
  else if(res.team === foe) v -= 2.6 * res.points;
  // Shot stone and second shot are worth real value even before counting.
  const live = stones.filter(s=>!s.removed).sort((a,b)=>distToTee(a)-distToTee(b));
  live.slice(0,4).forEach((s,i)=>{
    const w = [1.1,0.55,0.3,0.15][i];
    if(inHouse(s)) v += (s.team===team ? w : -w);
  });
  // Guards protecting counting stones, and centre guards generally.
  for(const s of stones){
    if(s.removed) continue;
    if(inGuardZone(s)){
      const centre = 1 - Math.min(1, Math.abs(s.x)/1.6);
      v += (s.team===team ? 0.34 : -0.34) * (0.4+centre);
    }
    if(s.team===foe && inHouse(s)) v -= 0.12; // their stones in the house are a problem
    if(s.team===team && inHouse(s)) v += 0.12;
  }
  // With hammer and stones running out, blanking is fine; without, chase points.
  if(ctx && ctx.lastStone && res.team===-1) v += ctx.hasHammer ? 0.5 : -0.8;
  if(ctx && ctx.stealRisk && res.team===foe) v -= 0.6;
  return v;
}

function candidates(stones, team, ctx){
  const foe = 1-team;
  const list = [];
  const add = (kind, angle, weight, spin, label)=>list.push({kind, angle, weight, spin, label});
  const aimAt = (x,y)=>Math.atan2(x, y);
  // Draws: button, top four, back eight, corners — both turns.
  const drawSpots = [[0,22],[0,22.7],[0.75,21.3],[-0.75,21.3],[0.9,22.4],[-0.9,22.4],[0,21.0],[1.25,22.1],[-1.25,22.1]];
  for(const [x,y] of drawSpots) for(const spin of [-0.85,0.85]){
    // Aim wide of the target to allow for curl: offset opposite the turn.
    add("draw", aimAt(x - spin*0.55, y), Math.sqrt(Math.max(0.2,(y)/22))*1.0, spin, "Draw");
  }
  // Guards: centre and corner, protecting the house.
  for(const [x,y] of [[0,19.5],[0.55,20.0],[-0.55,20.0],[0,18.9],[1.0,20.2],[-1.0,20.2]])
    for(const spin of [-0.7,0.7])
      add("guard", aimAt(x - spin*0.45, y), Math.sqrt(y/22)*0.995, spin, "Guard");
  // Take-outs and freezes on opponent stones; raises on own guards.
  for(const s of stones){
    if(s.removed) continue;
    if(s.team===foe && (inHouse(s) || inGuardZone(s))){
      for(const spin of [-0.55,0.55]){
        add("takeout", aimAt(s.x - spin*0.35, s.y), Math.sqrt(s.y/22)*1.16, spin, "Take-out");
        add("takeout", aimAt(s.x - spin*0.35, s.y), Math.sqrt(s.y/22)*1.28, spin, "Peel");
        if(inHouse(s)) add("freeze", aimAt(s.x - spin*0.5, s.y-0.42), Math.sqrt((s.y-0.42)/22)*1.0, spin, "Freeze");
      }
    }
    if(s.team===team && inGuardZone(s)){
      for(const spin of [-0.6,0.6])
        add("raise", aimAt(s.x - spin*0.4, s.y), Math.sqrt(s.y/22)*1.1, spin, "Raise");
    }
  }
  // Hit-and-roll: clip their stone and roll to the button side.
  const foeBest = stones.filter(s=>!s.removed && s.team===foe && inHouse(s))
    .sort((a,b)=>distToTee(a)-distToTee(b))[0];
  if(foeBest) for(const side of [-1,1])
    add("takeout", aimAt(foeBest.x + side*0.3, foeBest.y), Math.sqrt(foeBest.y/22)*1.16, side*0.7, "Hit & roll");
  return list;
}

// Choose a shot. ctx: {stonesLeft, hasHammer, end, endsTotal, scoreDiff}
export function chooseShot(stones, team, ice, skip, skillMul, ctx, rnd){
  const foe = 1-team;
  const before = evaluatePosition(stones, team, ctx);
  const cands = candidates(stones, team, ctx);
  let best = null;
  for(const c of cands){
    const drawV = Math.sqrt(2*1.55*ice.speed*22);
    const v = drawV * c.weight;
    const sim = simulate(stones, { team, x:0, vx:Math.sin(c.angle)*v, vy:Math.cos(c.angle)*v, spin:c.spin }, ice, 14);
    // Hog-line violation in simulation = wasted stone.
    let value = evaluatePosition(sim.stones, team, ctx);
    if(!sim.thrown.hitSomething && sim.thrown.y < SHEET.hogY) value -= 3;
    if(sim.thrown.removed) value -= 0.95;
    if(inHouse(sim.thrown)) value += 0.55;
    // Brave skips prefer the aggressive line when values are close.
    if(c.kind==="takeout") value += skip.nerve*0.12;
    if(c.kind==="guard" && ctx && ctx.stonesLeft>5) value += 0.08;
    value += (rnd()-0.5) * 0.05;
    if(!best || value > best.value) best = { ...c, value, gain: value-before };
  }
  // Execution error: angle and weight wobble by skill.
  const err = skip.skill * skillMul;
  const gauss = ()=>(rnd()+rnd()+rnd()-1.5)/1.5;
  best.angle += gauss() * err * 0.028;
  best.weight *= 1 + gauss() * err * 0.045;
  best.spin = clamp(best.spin + gauss()*err*0.15, -1.2, 1.2);
  best.label = best.label || "Draw";
  return best;
}
export { evaluatePosition };
