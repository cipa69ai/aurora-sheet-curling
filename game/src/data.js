// AURORA SHEET — data: arenas, championship skips, teams, practice targets.
export const ARENAS = [
  { id:"aurora", name:"Aurora Dome", city:"Tromsø", ice:"#dceef7", ice2:"#b9d9ec", line:"#2b6ea6", accent:"#19b8a6", crowd:"#123a52", pebble:0.5, speed:1.0, curl:1.0,
    blurb:"Northern lights over fresh pebble. The championship sheet." },
  { id:"glacier", name:"Glacier Hall", city:"Reykjavík", ice:"#e8f4f2", ice2:"#c2e2da", line:"#1d7a6b", accent:"#0ea47a", crowd:"#0f3d36", pebble:0.35, speed:1.06, curl:0.9,
    blurb:"Fast, keen ice under a basalt roof. Draw weight runs long." },
  { id:"midnight", name:"Midnight Rink", city:"Yellowknife", ice:"#d7e6f5", ice2:"#a9c4e4", line:"#33549e", accent:"#7c5cff", crowd:"#1b2450", pebble:0.65, speed:0.94, curl:1.15,
    blurb:"Heavy frost, big curl. The in-turn bites late and hard." },
  { id:"ember", name:"Ember Arena", city:"Sapporo", ice:"#f3ece0", ice2:"#e3d3b8", line:"#a65a2b", accent:"#e2571e", crowd:"#4a2a16", pebble:0.45, speed:1.02, curl:1.05,
    blurb:"Warm lights, honest ice, a loud home crowd." },
  { id:"polar", name:"Polar Station", city:"Longyearbyen", ice:"#eef7fb", ice2:"#cfe8f2", line:"#0e7490", accent:"#06b6d4", crowd:"#164e63", pebble:0.3, speed:1.1, curl:0.85,
    blurb:"The fastest sheet on Earth, 78 degrees north." },
  { id:"velvet", name:"Velvet Sheet Club", city:"Edinburgh", ice:"#e6eef7", ice2:"#bccfe6", line:"#5b3a8e", accent:"#c026d3", crowd:"#2e1a47", pebble:0.55, speed:0.97, curl:1.1,
    blurb:"Old stone, new brooms. Where the roaring game began." },
];

// 12 championship skips, weakest to strongest. skill = AI aim error (lower better),
// nerve = how often they choose the brave shot, style colours their stone handles.
export const SKIPS = [
  { name:"Pippa Frost",   team:"Frostbite CC",   country:"NOR", skill:0.34, nerve:0.2, color:"#38bdf8", motto:"First end, first lesson." },
  { name:"Marco Bianchi", team:"Dolomiti Stones",country:"ITA", skill:0.30, nerve:0.3, color:"#4ade80", motto:"We draw, we smile." },
  { name:"Yuna Sato",     team:"Sapporo Sweep",  country:"JPN", skill:0.27, nerve:0.35,color:"#fb7185", motto:"Quiet ice, loud finish." },
  { name:"Elias Berg",    team:"Berg & Broom",   country:"SWE", skill:0.24, nerve:0.4, color:"#facc15", motto:"Guards win weekends." },
  { name:"Nadia Petrova", team:"Neva Granite",   country:"EST", skill:0.21, nerve:0.45,color:"#a78bfa", motto:"Every stone has an address." },
  { name:"Callum Reid",   team:"Reid Rink",      country:"SCO", skill:0.19, nerve:0.5, color:"#60a5fa", motto:"Born on the sheet." },
  { name:"Sofia Lindqvist",team:"Aurora Elite",  country:"FIN", skill:0.16, nerve:0.55,color:"#2dd4bf", motto:"The curl is a promise." },
  { name:"Dae-Ho Kim",    team:"Han River CC",   country:"KOR", skill:0.14, nerve:0.6, color:"#f472b6", motto:"Take-outs are punctuation." },
  { name:"Ingrid Voss",   team:"Voss Vikings",   country:"NOR", skill:0.12, nerve:0.65,color:"#f87171", motto:"We come for the hammer." },
  { name:"Ren Takahashi", team:"Granite Ronin",  country:"JPN", skill:0.10, nerve:0.7, color:"#e2e8f0", motto:"One stone, one truth." },
  { name:"Freya Nilsen",  team:"Midnight Sun",   country:"SWE", skill:0.08, nerve:0.8, color:"#fbbf24", motto:"Blank ends bore me." },
  { name:"The Aurora Skip",team:"House of Aurora",country:"???",skill:0.055,nerve:0.9, color:"#19b8a6", motto:"Beat the sheet itself." },
];

export const PLAYER_TEAM = { name:"Your Rink", skip:"You", color:"#e11d48", handle:"#e11d48" };
export const DIFFICULTIES = [
  { id:"club",    name:"Club Night",   skillMul:1.7,  desc:"Friendly weight, honest misses" },
  { id:"league",  name:"League",       skillMul:1.15, desc:"A real club skip" },
  { id:"elite",   name:"Elite",        skillMul:0.8,  desc:"National-team sharp" },
  { id:"aurora",  name:"Aurora Class", skillMul:0.55, desc:"Nearly machine-true" },
];

export const SHOT_TYPES = [
  { id:"draw",    name:"DRAW",    key:"1", weight:1.0,  desc:"Slide it into the house and stop on the button" },
  { id:"guard",   name:"GUARD",   key:"2", weight:0.94, desc:"Park a protector in front of the house" },
  { id:"freeze",  name:"FREEZE",  key:"3", weight:0.985, desc:"Kiss an opponent stone and stay glued to it" },
  { id:"takeout", name:"TAKE-OUT",key:"4", weight:1.18, desc:"Peel their stone out of the house with pace" },
  { id:"raise",   name:"RAISE",   key:"5", weight:1.06, desc:"Tap your own guard back into scoring position" },
];

// 12 practice draw targets: land the stone inside the ring to score.
export const PRACTICE_TARGETS = [
  { name:"Button Basics",   x:0,    y:22.0,   r:0.9,  hint:"Dead weight to the tee" },
  { name:"Top Four",        x:0,    y:22.81, r:0.8,  hint:"A touch heavy, top of the 4-foot" },
  { name:"Back Eight",      x:0.7,  y:21.19, r:0.85, hint:"Through the port, settle back" },
  { name:"Corner Pocket",   x:-1.25,y:22.44, r:0.75, hint:"Wide ice, let it curl home" },
  { name:"Guard Post",      x:0,    y:19.36, r:0.8,  hint:"Short on purpose: the perfect guard" },
  { name:"Freeze Frame",    x:0.45, y:22.15, r:0.65, hint:"Feather weight, stop on a dime" },
  { name:"Split the House", x:-0.9, y:21.41, r:0.7,  hint:"Out-turn, ride the curl in" },
  { name:"Back Door",       x:0,    y:20.83, r:0.7,  hint:"All the way to the back line" },
  { name:"Tight Corner",    x:1.35, y:21.71, r:0.65, hint:"Bite the edge of the 12-foot" },
  { name:"Centre Guard",    x:0.2,  y:18.77, r:0.7,  hint:"Long guard, centre line" },
  { name:"Button or Bust",  x:0,    y:22.0,   r:0.45, hint:"Championship weight only" },
  { name:"Aurora Final",    x:-0.35,y:22.26,r:0.4,  hint:"The shot that wins the dome" },
];

export const COMMENTARY = {
  drawGood:["What a draw! Feathered onto the button.","Ice-cold touch. That stone is counting.","Perfect weight — the sweepers barely breathed."],
  takeout:["CRACK! Stone removed, house cleared.","Peel weight and it is GONE.","That is a statement take-out."],
  guard:["A guard goes up in front of the house.","Centre guard, textbook protection.","Now try to get past that."],
  miss:["Heavy! Through the house and gone.","Light — it dies before the rings.","That one never threatened."],
  score:["Points on the board!","The end is theirs.","Counting them up in the house."],
  blank:["Blank end — hammer stays where it is.","No score. The chess match continues."],
  hammer:["Last stone advantage: the hammer.","Hammer in hand for the final rock."],
};
export function pick(arr, rnd){ return arr[Math.floor(rnd()*arr.length)%arr.length]; }
