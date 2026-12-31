// AURORA SHEET — all sound is synthesised with WebAudio: granite rumble on pebble,
// the clack of a take-out, broom swish while sweeping, chimes for points, crowd swell.
let ctx = null, master = null, muted = false;
let rumbleGain = null, rumbleSrc = null, sweepGain = null;

export function initAudio(){
  if(ctx) { if(ctx.state==="suspended") ctx.resume(); return; }
  try{
    ctx = new (window.AudioContext||window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted?0:0.55; master.connect(ctx.destination);
    // Looping filtered noise = stone rumble + broom swish beds.
    const len = ctx.sampleRate*2, buf = ctx.createBuffer(1,len,ctx.sampleRate);
    const d = buf.getChannelData(0); let last=0;
    for(let i=0;i<len;i++){ const w=Math.random()*2-1; last=(last+0.04*w)/1.04; d[i]=last*3.2; }
    const mk=(freq,type)=>{ const src=ctx.createBufferSource(); src.buffer=buf; src.loop=true;
      const f=ctx.createBiquadFilter(); f.type=type; f.frequency.value=freq;
      const g=ctx.createGain(); g.gain.value=0; src.connect(f); f.connect(g); g.connect(master); src.start();
      return g; };
    rumbleGain = mk(240,"lowpass"); sweepGain = mk(2600,"bandpass");
  }catch(e){ ctx=null; }
}
export function setMuted(m){ muted=m; if(master) master.gain.value=m?0:0.55; }
export function isMuted(){ return muted; }
export function setRumble(level){ if(rumbleGain) rumbleGain.gain.setTargetAtTime(Math.min(0.5,level), ctx.currentTime, 0.08); }
export function setSweep(level){ if(sweepGain) sweepGain.gain.setTargetAtTime(Math.min(0.34,level), ctx.currentTime, 0.05); }
function tone(freq, dur, type, vol, slideTo, delay){
  if(!ctx) return; const t=ctx.currentTime+(delay||0);
  const o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type||"sine"; o.frequency.setValueAtTime(freq,t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol||0.2,t+0.012);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.05);
}
export function clack(force){
  if(!ctx) return; const v=Math.min(0.65,0.12+force*0.16);
  tone(1900+Math.random()*500,0.09,"triangle",v,700);
  tone(340,0.14,"sine",v*0.8,150);
}
export function release(){ tone(520,0.25,"sine",0.12,300); }
export function chargeTick(p){ tone(300+p*700,0.05,"square",0.045); }
export function scoreChime(points){
  for(let i=0;i<Math.min(6,points+1);i++) tone(523*Math.pow(1.335,i),0.5,"triangle",0.16,null,i*0.09);
}
export function crowdSwell(big){
  if(!ctx) return; const t=ctx.currentTime;
  const len=ctx.sampleRate*1.6, buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/len);
  const src=ctx.createBufferSource(); src.buffer=buf;
  const f=ctx.createBiquadFilter(); f.type="bandpass"; f.frequency.value=big?900:650; f.Q.value=0.6;
  const g=ctx.createGain(); g.gain.value=big?0.22:0.1;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
export function uiClick(){ tone(760,0.06,"triangle",0.08,520); }
export function fanfare(){ [523,659,784,1046,784,1046].forEach((f,i)=>tone(f,0.55,"triangle",0.18,null,i*0.14)); }
export function sadTrombone(){ [392,370,349,311].forEach((f,i)=>tone(f,0.5,"sawtooth",0.07,f*0.97,i*0.22)); }
