import {T,sat,smooth} from './sculpt.js';
import {koi} from './koi.js';
import {dragon} from './long.js';
import {universe,haze} from './light.js';
import {fountains,wishes,iron} from './fire.js';
import {current} from './current.js';
import {festival} from './palace.js';
import {music} from './score.js';
const $=s=>document.querySelector(s);
const {sin,cos,PI}=Math,S=(a,b,t)=>smooth((t-a)/(b-a)),limit=(x,min,max)=>Math.max(min,Math.min(max,x));
const pad=x=>String(Math.floor(x)).padStart(2,'0');
function start(){
 const scene=new T.Scene(),clock={value:0},pulse={value:0},mood={value:new T.Vector4(1,0,.13,.13)};
 const lens=universe(scene,clock,mood),view=lens.view;
 const fish=koi(clock,pulse),long=dragon(clock,pulse);
 scene.add(fish,long);haze(scene,lens.base);festival(scene,lens.base);
 const vortex=current(scene,lens.base);
 const flames=fountains(scene,lens.base),stars=wishes(scene,lens.base),audio=music();
 const stages=[...document.querySelectorAll('[data-at]')],dialog=$('dialog'),letters=[...dialog.querySelectorAll('input')],slider=$('#scrub');
 const body=document.body,canvas=$('canvas'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let phrases=['山河锦绣','万事如意','新年快乐'];
 try{
  let items=JSON.parse(localStorage.getItem('luomen.2027'));
  if(Array.isArray(items)&&items.length===3&&items.every(x=>typeof x==='string'&&x.trim().length&&x.length<=6))phrases=items;
 }catch{}
 stars.set(phrases);
 let mode='home',t=0,elapsed=0,real=0,active=false,ultra=innerWidth>=1024&&!matchMedia("(pointer: coarse)").matches,dirty=true,last=performance.now(),lastUI=last,until=0;
 let held=false,prevPhase=-1,drag=null,dx=0,dy=0,goalX=0,goalY=0,scale=1,zoom=1,kind='fish',wantResume=false,previous=null;
 function frame(){
  let A=view.aspect,slim=A<=1;
  let now=mode==='play'?t:elapsed+1.35;
  clock.value=now;
  let u=mode==='play'?t:0;
  let close=S(0,2.36,u),cross=S(3.54,6.94,u),fire=S(9.68,11.45,u)*S(17.45,15.81,u),flight=S(16.34,19.95,u)*S(22.23,20.14,u);
  let pass=S(4.28,7.41,u),sail=S(9.27,13.19,u),exit=S(14.06,17.94,u);
  let format=slim?Math.min(1,A*.966):Math.min(1.08,A*.615);
  let inspect=mode==='study';
  view.position.set(0,0,13);view.rotation.set(0,0,0);
  mood.value.set(1-S(9.92,13.51,u),fire,.126+.041*close-.035*cross+.041*fire-.279*S(15.27,17.02,u)+.302*S(20.7,22.41,u),slim?0:.144-.17*close);
  if(!inspect){
   const glide=.45*close-.71*cross+1.3*fire;
   view.position.set(.6*sin(u*.93)*S(0,3,u)+dx*.91,glide+dy*.52,13-1.43*close+1.43*pass-.87*fire-11.95*flight);
   view.lookAt(.16*dx,2.6*flight-.011*fire,view.position.z-13);
   view.rotateZ(.082*sin(u*1.3)*S(0,3,u)*S(16.7,13,u)+.33*flight*sin(u*.84));
   fish.visible=u<6.6;
   let slide=slim?-.125*format:1.95*format;
   let start=(slim?1.017:1.145)*format;
   fish.position.set(slide+format*(.169*sin(now*.80)-(slim?.08:2.05)*close-10.32*cross),slim?-.41+1.02*close+5.68*cross:.17+.186*sin(now*.93)+.11*close+3.71*cross,2.27*cross);
   fish.rotation.set(-.061+.205*sin(now*.87),.153+.115*sin(now*.89)+.108*close-.63*cross,-.15+.187*cos(now*.89)-.276*cross);
   fish.scale.setScalar(start*(1+.052*close+.22*cross));
   long.visible=u>4.7&&u<18;
   if(long.visible){
    let size=(.717+.405*pass-.53*sail)*Math.min(1.04,A*(slim?.925:.75));
    let offset=A*(10.1*(1-pass)+(slim?.36:-.25)-(slim?1.65:2.03)*sail-9.84*exit);
    long.position.set(offset,(slim?.64:.22)+.411*sin(u*1.72)+.85*sail+2.96*exit,-1.26+.96*pass-1.76*sail+1.18*exit);
    long.rotation.set(.113+.157*sin(u*1.08),.33+(.51+.223*cos(1.8*u))*pass-.644*sail+.042*fire,-.124+.143*sin(.94*u)-.157*exit);
    long.scale.setScalar(size);
   }
  }else{
   long.visible=kind==='long';fish.visible=!long.visible;
   const o=long.visible?long:fish;
   const extent=long.visible?Math.min(1.08,A*.92):Math.min(1.32,A*1.02);
   o.position.set(long.visible?(slim?.32:-.48)*extent:0,.085*sin(now*.61),0);
   o.scale.setScalar(extent*zoom);
   o.rotation.order='YXZ';o.rotation.set(.20+dy,.29+dx+.115*sin(now*.51),-.018);
   mood.value.set(.65,0,.069,0);
  }
  vortex.visible=u>3.21&&u<7.4;
  pulse.value=fire*iron.reduce((sum,v)=>sum+Math.exp(-5*Math.abs(u-v)),0);
  flames.update(u,real,A);stars.update(u);
  lens.draw();
 }
 
 function resize(){
  let [w,h]=lens.sizeTo(ultra);
  $('#quality').textContent=ultra?'超清':'高清';$('#quality').setAttribute('aria-pressed',String(ultra));
  $('#quality').title='当前渲染 '+w+' × '+h+(ultra?'，切换高清':'，切换超清');dirty=true;
 }
 function update(){
   if(mode!=='play')return;
   const phase=stages.filter(el=>t>=+el.dataset.at).length-1;
   if(phase!==prevPhase){stages.forEach((el,i)=>el.classList.toggle('on',i===phase));prevPhase=phase}
   if(!held)slider.value=t;
   $('.track').style.setProperty('--p',(100*t/30)+'%');
   $('output').value='00:'+pad(t)+' / 00:30';
 }
 function wake(){body.classList.remove('quiet');lastUI=performance.now()}
 function change(next,run=false){
   wake();mode=body.dataset.mode=next;
   active=run;
   if(run)audio.start();else if(t<30||mode!=='play')audio.pause();
   $('#toggle use').setAttribute('href',t>=30?'#loop':active?'#pause':'#play');
   $('#toggle').setAttribute('aria-label',t>=30?'重播':active?'暂停':'播放');
   $('#opener').inert=mode!=='home';
   dirty=true;last=performance.now();update();
 }
 function reset(){
  goalX=goalY=dx=dy=0;scale=zoom=1;
  fish.rotation.order=long.rotation.order='XYZ';
 }
 function play(value,run=true){t=limit(value,0,30);reset();change('play',run&&t<30)}
 function toggle(){
  if(mode==='study'){leave();return}
  play(t>=30||mode==='home'?0:t,!active);
 }
 function study(id){
  if(mode!=='study')previous=[mode,t,active];
  kind=id;reset();
  $('#fish').classList.toggle('lit',kind==='fish');$('#long').classList.toggle('lit',kind==='long');
  change('study');
 }
 function home(){reset();t=elapsed=0;change('home')}
 function leave(){if(previous&&previous[0]==='play')play(previous[1],previous[2]);else home()}
 $('#begin').onclick=()=>play(0);$('#home').onclick=home;
 $('#toggle').onclick=toggle;
 stages.forEach(el=>{el.style.setProperty('--x',(+el.dataset.at/30*100)+'%');el.onclick=()=>play(+el.dataset.at)});
 slider.onpointerdown=()=>held=true;
 const release=()=>{held=false;last=performance.now()};
 slider.onpointerup=slider.onpointercancel=slider.onchange=release;
 slider.oninput=()=>play(+slider.value,active);
 $('#write').onclick=()=>{
  wantResume=active;
  if(active)change('play',false);
  letters.forEach((el,i)=>{el.value=phrases[i];el.setCustomValidity('')});
  dialog.showModal();
 };
 letters.forEach(el=>el.oninput=()=>el.setCustomValidity(el.value.trim()?'':'请输入祝福'));
 $('#cancel').onclick=()=>dialog.close();
 dialog.onclose=()=>{if(wantResume)change('play',true);wantResume=false};
 $('form').onsubmit=e=>{
  e.preventDefault();phrases=letters.map(el=>el.value.trim());
  try{localStorage.setItem('luomen.2027',JSON.stringify(phrases))}catch{}
  stars.set(phrases);wantResume=false;dialog.close();play(21.74);
 };
 $('#quality').onclick=()=>{ultra=!ultra;resize()};
 $('#music').onclick=audio.toggle;
 $('#meet').onclick=$('#long').onclick=()=>study('long');
 $('#examine').onclick=$('#fish').onclick=()=>study('fish');
 $('#restore').onclick=()=>{reset();dirty=true};
 $('#back').onclick=leave;
 if(!document.fullscreenEnabled)$('#full').hidden=true;
 $('#full').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();
 };
 document.onfullscreenchange=()=>{
   let on=!!document.fullscreenElement;
   $('#full use').setAttribute('href',on?'#fold':'#expand');
   $('#full').title=on?'退出全屏':'全屏';$('#full').setAttribute('aria-label',$('#full').title);
 };
 const touches=new Map();
 let pinch=null;
 const space=()=>{let [a,b]=[...touches.values()];return Math.max(.1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);
  if(touches.size===2){pinch={span:space(),value:scale};if(drag)drag.moved=true}
  if(e.isPrimary)drag={x:e.clientX,y:e.clientY,h:goalX,v:goalY,moved:false};
 };
 canvas.onpointermove=e=>{
   if(!touches.has(e.pointerId))return;
   touches.set(e.pointerId,[e.clientX,e.clientY]);
   if(pinch&&touches.size===2){
     if(mode==='study')scale=limit(pinch.value*space()/pinch.span,.43,1.72);
     return;
   }
   if(!drag||!e.isPrimary)return;
   let x=e.clientX-drag.x,y=e.clientY-drag.y;
   if(Math.hypot(x,y)>6)drag.moved=true;
   if(drag.moved){
    if(mode==='study'){
     goalX=drag.h+x/innerWidth*6.2;
     goalY=limit(drag.v+y/innerHeight*3.84,-1.32,1.32);
    }else{goalX=limit(x/innerWidth*4,-1,1);goalY=limit(y/innerHeight*4,-1,1)}
   }
 };
 canvas.onpointerup=e=>{
  touches.delete(e.pointerId);pinch=null;
  if(!e.isPrimary||!drag)return;
  if(!drag.moved&&mode!=='study'){
    const loc=new T.Vector3(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,0).unproject(view);
    let hit=loc.sub(view.position).normalize().multiplyScalar(12).add(view.position);
    if(mode==='play'&&t>21.4&&Math.abs(hit.x)<4.54)hit.y=3.37;
    flames.touch(real,hit.toArray());until=real+3.28;audio.impact(false);
  }
  drag=null;if(mode!=='study')goalX=goalY=0;
 };
 canvas.onpointercancel=e=>{touches.delete(e.pointerId);drag=pinch=null};
 canvas.onwheel=e=>{if(mode==='study')scale=limit(scale*Math.exp(-e.deltaY*.00124),.43,1.72)};
 if(matchMedia('(pointer: coarse)').matches)$('#tip').textContent='拖动旋转　双指缩放';
 document.addEventListener('pointermove',wake,{passive:true});
 document.addEventListener('pointerdown',wake,{passive:true});
 document.addEventListener('click',e=>{if(e.detail&&e.target.closest('button'))e.target.closest('button').blur()});
 document.addEventListener('keydown',e=>{
  wake();
  if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON')toggle();
  else if(e.code==='KeyF')$('#full').click();
  else if(e.code==='KeyM')audio.toggle();
  else if(e.code==='Home')home();
  else if(e.code==='Escape'&&mode==='study')leave();
  else if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
   if(e.target===slider)return;
   if(mode==='study')goalX+=(e.code==='ArrowRight'?1:-1)*.36;
   else play(t+(e.code==='ArrowRight'?2:-2),active);
  }else return;
  e.preventDefault();
 });
 document.onvisibilitychange=()=>{if(document.hidden&&active)change('play',false);last=performance.now()};
 window.addEventListener('resize',resize);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;$('#help').hidden=false});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 function loop(now){
  let dt=Math.max(0,(now-last)/1000);last=now;
  real+=dt;
  if(!dialog.open){
   if(active&&!held){
      let a=t;t=Math.min(30,t+dt);audio.step(a,t);update();dirty=true;
      if(now-lastUI>2450)body.classList.add('quiet');
      if(t>=30)change('play',false);
   }else if(mode!=='play'&&!motion.matches){elapsed+=dt;dirty=true}
  }
  if(Math.abs(goalX-dx)+Math.abs(goalY-dy)+Math.abs(scale-zoom)>.0001){
    let k=1-Math.exp(-dt*9.7);
    dx+=(goalX-dx)*k;dy+=(goalY-dy)*k;zoom+=(scale-zoom)*k;dirty=true;
  }
  if(dirty||real<until){frame();dirty=false}
  requestAnimationFrame(loop);
 }
 // Compile every optical pass before accepting the first play gesture.
 flames.update(11.7,0,1.7);stars.update(22.66);lens.draw();
 flames.update(17.6,0,1.7);lens.draw();
 resize();frame();last=performance.now();requestAnimationFrame(loop);
}
try{start()}catch(err){$('#help').hidden=false;console.error(err)}
