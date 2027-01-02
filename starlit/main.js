import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'
import cut from './cut.cjs'
import {optics} from './optics.js'
import {shells,guide} from './embers.js'
import {horizon,sprinkle,rain,drift,send} from './sky.js'
import {meteors} from './meteors.js'
import {ruyi} from './cloud.js'
import {fly as glide,flightTrail} from './flight.js'
import {festival} from './festival.js'
import {sound} from './sound.js'
const $=s=>document.querySelector(s),body=document.body,track=$('#scrub'),video=$('video')
const note=$('#error')
function err(str){note.textContent=str;note.hidden=false}
let gl
try{gl=optics($('canvas'))}catch(e){err('请用开启硬件加速的 Edge 或 Chrome 打开。');throw e}
const {lens,U}=gl,scene=group(gl.scene),fireworks=shells(scene,U),star=guide(scene,U),city=horizon(scene,U),dust=sprinkle(scene,U),rainfall=rain(scene,U),shards=drift(scene,U),audio=sound(),launch=send(scene,U)
const rainstorm=meteors(scene,U),silk=ruyi(scene,U)
const {intro,sourceIn,trim,duration:END}=cut
const ACT=16,previousLens=lens.clone()
track.max=END
const timecode=v=>String(Math.floor(v/60)).padStart(2,'0')+':'+String(Math.floor(v%60)).padStart(2,'0')
if(cut.film)document.querySelector('[data-at="96"]').remove()
const show=festival(gl.scene,U,lens,()=>running,()=>{if(!running&&mode!=='home'&&t+trim>=30.9)sky(t+trim)})
function trail(t){
 if(t>ACT)return flightTrail(t)
 let a=S(7.1,9.26,t),b=S(9.58,10.96,t),c=S(11.31,14.36,t)
 return [.023+.103*a-.116*b+.165*c+.11*S(14.36,16.4,t)*sin((t-14.3)*2.4),.061+.124*a-.203*b+.032*sin(t*3.7)+.139*c]
}
function sky(t){
 U.t.value=t
 U.warp.value.set(.5,.57,0,0)
 U.flashGold.value=0
 scene.visible=t<30.9
 show.fx(t)
 if(!scene.visible){gl.render();return}
 fireworks.reset();launch(t)
   let expand=S(11.19,13.91,t),fly=S(11,18,t),sway=1-S(10.7,12.25,t)
   let moved=43.5*((max(0,t-10.89)/5.11)**1.55)
   lens.position.set(.16*sin(t*1.54)+1.7*fly,2.76+4.41*fly,34-moved)
   lens.rotation.set(.103+.061*S(8.6,11.26,t)-.128*fly-.074*S(14.4,16.4,t)+sway*(.004*sin(t*4)+.002*cos(t*6.04)),-.046+.004*sin(t*3.31)-.031*S(8.68,10.27,t)+.101*fly,.001+fly*.091*sin(t*1.12))
   if(t>ACT)glide(lens,t)
   else lens.fov=32
   lens.updateProjectionMatrix()
   U.aperture.value=.438+expand*.868
   U.focus.value=.39*(1-S(5,5.52,t))+.15*bell(t,5.79,.109)
   fireworks.explode(t-5.71,1.31,6.81,0,7.36,[1,.459,.091],3.02,.85)
   fireworks.explode(t-10.98,3.31,8.98,-6,8.4,[1,.502,.098],5.48,.76)
   fireworks.explode(t-13.61,-5.7,8,-12.7,5.24,[.056,.405,1],3.48,S(13.62,14.47,t)*.83)
   fireworks.explode(t-14.68,7.7,7.4,-17.2,6.44,[.055,.37,1],3.7,.79)
   U.heat.value=pulse(t,5.71,.71)+.92*pulse(t,10.98,.57)
   U.hot.value.set(.04,.047,.061+.44*U.heat.value);U.hue.value.setRGB(1,.335,.098)
   U.chill.value=.3*S(13.04,16,t)
   if(t>=29)star(t,show.fall,S(29,29.37,t),.57)
 else star(t,trail,S(22.82,22.41,t)*S(7.13,8.22,t)*(.74+.25*sin(t*3)+1.47*bell(t,9.22,.103)+1.67*bell(t,9.62,.103)+1.72*bell(t,22.44,.106)))
 if(t>ACT+.014){
   glide(previousLens,t-1/80)
   previousLens.updateProjectionMatrix()
   city(t,previousLens)
 }else city(t,lens)
 U.hot.value.z*=1-S(16,17.35,t)
 U.chill.value*=1-.53*S(21.88,24.42,t)
 rainstorm(t);silk(t)
 if(t>21.77){
  let glow=S(21.77,24.58,t)
  U.hue.value.setRGB(.657,.133,.228)
  U.hot.value.set(0,.16,.183*glow)
 }
 rainfall.visible=t>=13.66&&t<17.98;shards.visible=t>=11&&t<16.46
 gl.render()
}
const tabs=[...document.querySelectorAll('[data-at]')]
let mode='home',running=false,t=0,clock=0,lastMove=0,high=false,id=0,muted=false,scrubbing=false,restore=false
function resize(){
 gl.resize(high)
 $('#quality').textContent=high?'超清':'高清'
 $('#quality').title='烟花渲染 '+U.res.value.x+' × '+U.res.value.y
 sky(Math.max(intro,t)+trim)
}
function label(el,text,href){el.setAttribute('aria-label',text);el.title=text;el.querySelector('use')?.setAttribute('href','#'+href)}
function ui(){
 track.value=t
 track.style.setProperty('--pos',(t/END*100)+'%')
 $('output').value=timecode(t)+'　/　'+timecode(END)
 let chapter=tabs.filter(el=>+el.dataset.at<=t).at(-1)
 for(let el of tabs)el.classList.toggle('chosen',el===chapter)
}
function showControls(){body.classList.remove('quiet');lastMove=performance.now()}
function view(value,seek=false){
 t=Math.min(END,Math.max(0,value));video.hidden=t>=intro
 const blend=t<intro?S(intro-.28,intro,t):1
 video.style.opacity=t<intro?(1-blend):0
 video.style.transform=t<intro&&blend>.001?`scale(${(1+.055*blend).toFixed(4)})`:''
 const words=$('#whisper')
 const line=t<intro?'放烟花了，快过来看看！':'它游过来了。'
 if(words.textContent!==line)words.textContent=line
 words.style.opacity=t<intro?S(0,.08,t)*S(1.96,1.76,t):S(55.95,56.20,t+trim)*S(58.08,57.72,t+trim)
 if(t<intro){
   show.pause()
   if(seek)video.currentTime=t+sourceIn
   if(blend>.001)sky(t+trim)
 }else{
   if(!video.paused)video.pause()
   sky(t+trim)
 }
 ui()
}
function pause(){
 running=false;video.pause();show.pause();audio.pause();cancelAnimationFrame(id)
 showControls();label($('#toggle'),'播放','play')
}
function loop(now){
 if(!running)return
 let next=(now-clock)/1000
 if(t<intro&&next<intro){
   let local=Math.max(0,video.currentTime-sourceIn),drift=next-local
   if(drift>.17){clock+=drift*1000;audio.play(local);next=local}
 }
 view(next)
 if(now-lastMove>1520)body.classList.add('quiet')
 if(t>=END){
   pause();mode=body.dataset.mode='end';label($('#toggle'),'重播','repeat')
   if(!cut.film){
     // Keep the meteor shower moving behind the final calligraphy.
     const arrival=now
     function afterglow(v){
       if(mode!=='end')return
       if(!document.hidden)sky(END+trim+(v-arrival)*.001)
       id=requestAnimationFrame(afterglow)
     }
     id=requestAnimationFrame(afterglow)
   }
   return
 }
 id=requestAnimationFrame(loop)
}
function start(val){
 pause();audio.init();mode=body.dataset.mode='play';running=true
 view(val,true)
 clock=performance.now()-val*1000
 audio.play(val)
 label($('#toggle'),'暂停','pause')
 body.classList.add('quiet')
 lastMove=performance.now()-5000
 if(val<intro){
  video.play().catch(e=>{if(e.name!=='AbortError'){pause();err('开场镜头未能解码，请用本机 Edge 或 Chrome 打开。')}})
 }
 id=requestAnimationFrame(loop)
}
function jump(val,play){
 if(play){start(val>=END?0:val);return}
 pause();mode=body.dataset.mode='play';view(val,true)
}
function toggle(){if(running)pause();else start(t>=END||mode==='home'?0:t)}
for(let el of tabs){let pos=Number(el.dataset.at);el.style.left=(pos/END*100)+'%';el.onclick=()=>start(pos)}
track.onpointerdown=()=>{restore=running;scrubbing=true;pause()}
track.oninput=()=>jump(+track.value,false)
function release(){if(!scrubbing)return;scrubbing=false;if(restore&&t<END)start(t)}
track.onpointerup=track.onpointercancel=track.onchange=release
$('#begin').onclick=$('#again').onclick=()=>start(0)
$('#whole').onclick=$('#both').onclick=()=>start(75.2)
$('#toggle').onclick=toggle
$('#audio').onclick=()=>{muted=audio.toggle();label($('#audio'),muted?'开启声音':'静音',muted?'mute':'sound');if(running&&!muted)audio.play(t)}
$('#quality').onclick=()=>{high=!high;resize()}
$('#expand').hidden=!document.fullscreenEnabled
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>{let on=!!document.fullscreenElement;label($('#expand'),on?'退出全屏':'全屏',on?'exit':'full')}
document.onvisibilitychange=()=>{if(document.hidden&&running)pause()}
document.onpointermove=showControls
document.onpointerdown=showControls
document.onclick=e=>{
 let btn=e.target.closest('button')
 if(btn){if(e.detail)btn.blur();return}
 if(e.target.closest('.ui'))return
 if(mode!=='end')toggle()
}
document.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.code==='Space'&&e.target.tagName!=='BUTTON')toggle()
 else if(e.code==='KeyM')$('#audio').click()
 else if(e.code==='KeyF')$('#expand').click()
 else if(e.code==='Home'){pause();mode=body.dataset.mode='home';view(0,true)}
 else if(e.code==='ArrowLeft'||e.code==='ArrowRight')jump(t+(e.code==='ArrowLeft'?-1:1),running)
 else return
 e.preventDefault()
}
video.currentTime=sourceIn
window.addEventListener('resize',resize)
resize()
for(let tick of [12.715,15.19,19.04,26.1,40,47,51,68,79,5])sky(tick)
ui()
