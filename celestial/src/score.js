import {iron,shells} from './fire.js';
function music(){
 let ctx,bus,hiss,enabled=false,muted=false;
 function tone(pitch,strength,duration,drop=0){
  if(!enabled)return;
  let start=ctx.currentTime,source=ctx.createOscillator(),volume=ctx.createGain();
  source.type=drop?'sine':'triangle';source.frequency.setValueAtTime(pitch,start);
  if(drop)source.frequency.exponentialRampToValueAtTime(drop,start+duration*.6);
  volume.gain.setValueAtTime(.0001,start);
  volume.gain.linearRampToValueAtTime(strength,start+.008);
  volume.gain.exponentialRampToValueAtTime(.0001,start+duration);
  source.connect(volume);volume.connect(bus);source.start();source.stop(start+duration+.04);
 }
 function impact(metal=false){
   if(!enabled)return;
   tone(metal?168:105,.47,.96,33);
   let start=ctx.currentTime,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain();
   source.buffer=hiss;filter.type=metal?'bandpass':'lowpass';
   filter.frequency.setValueAtTime(metal?4400:1630,start);
   filter.frequency.exponentialRampToValueAtTime(metal?733:221,start+1.31);
   volume.gain.setValueAtTime(.355,start);
   volume.gain.exponentialRampToValueAtTime(.0001,start+1.75);
   source.connect(filter);filter.connect(volume);volume.connect(bus);source.start(start);source.stop(start+1.8);
 }
 function set(on){
   if(!window.AudioContext)return;
   if(!ctx&&on){
    ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=.51;
    const verb=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.92),ctx.sampleRate);
    for(let i=0;i<2;i++){
     const ch=ir.getChannelData(i);
     for(let j=0;j<ch.length;j++)ch[j]=(Math.random()*2-1)*(1-j/ch.length)**3;
    }
    verb.buffer=ir;
    const wet=ctx.createGain();wet.gain.value=.32;
    bus.connect(verb);verb.connect(wet);wet.connect(ctx.destination);
    bus.connect(ctx.destination);
    hiss=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    let data=hiss.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   }
   enabled=on;if(ctx)on?ctx.resume():ctx.suspend();
   const btn=document.getElementById('music');
   btn.querySelector('use').setAttribute('href',on?'#soundOn':'#soundOff');
   btn.title=on?'静音':'开启声音';btn.setAttribute('aria-label',btn.title);
 }
 function step(a,b){
  if(!enabled)return;
  const n=Math.floor(b/.43);
  if(n!==Math.floor(a/.43)){
    const notes=[196,220,247,293.66,329.63,392,440,493.88,587.33,659.25,784];
    const scores=[[3,5,8,7,6,-1,5,3,4,5,7,8,10,9,7,5],[0,3,4,3,5,6,7,5,4,3,2,4,7,8,9,10],[8,-1,7,5,3,-1,4,6,5,-1,3,4,5,-1,3,0]];
    const id=scores[b<6?0:b<21?1:2][n%16];
    if(id>=0){tone(notes[id],.143,1.95);tone(notes[id]*2,.037,1.08);tone(notes[id]*3,.014,.5)}
    if(n%4===0)tone(n%8?110:98,.11,3.6);
    if(n%2===0&&b>5.4&&b<19)tone(154,.22,.56,61);
  }
  if(iron.some(t=>a<t&&b>=t))impact(true);
  if(shells.some(([t])=>a<t&&b>=t))impact();
 }
 return {step,impact,start(){if(!muted)set(true)},pause(){if(enabled)ctx.suspend()},toggle(){muted=enabled;set(!enabled);if(enabled)tone(587.33,.12,1.4)}};
}
export {music};
