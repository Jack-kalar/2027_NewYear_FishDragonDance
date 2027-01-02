import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'

import {shoal,gate} from './skyfall.js'
import {encounter} from './encounter.js'
import {loong} from './loong.js'
import {blueTears} from './bluetears.js'
import {lights} from './lights.js'
import {guide,shells} from './embers.js'

function full(parent,uniforms,code,order){
 const mesh=put(parent,new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms,depthTest:false,depthWrite:false,transparent:true,
 vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:n2+'varying vec2 u; uniform float t,chill;'+code})))
 mesh.frustumCulled=false;mesh.renderOrder=order
 return mesh
}
function take(poster,src,begin,end,play,refresh){
 const photo=new T.TextureLoader().load(poster)
 const sampler={value:photo}
 const v=document.createElement('video')
 v.muted=true;v.playsInline=true;v.preload='auto'
 let active=false
 if(src){
  v.src=src
  const film=new T.VideoTexture(v)
  v.onloadeddata=()=>{sampler.value=film;if(active)refresh()}
  v.onseeked=()=>{film.needsUpdate=true;if(active)refresh()}
 }
 function sync(t){
   active=t>=begin&&t<end
   if(!active||!src){if(!v.paused)v.pause();return}
   if(!Number.isFinite(v.duration))return
   let sec=(t-begin)/(end-begin)*(v.duration-.042)
   if(!v.seeking&&Math.abs(sec-v.currentTime)>(play()?.16:.032))v.currentTime=sec
   if(play()&&v.paused&&sec<v.duration-.07){
    v.playbackRate=(v.duration-.042)/(end-begin);v.play().catch(()=>{})
   }
 }
 return {sync,sampler,pause:()=>{active=false;v.pause()}}
}
export function festival(scene,U,cam,play,refresh){
 const root=group(scene),rise=shoal(root,U),blue=gate(root,U),fish=encounter(root,U),dragon=loong(root,U),tears=blueTears(root,U),fleet=lights(root,U)
 const burst=shells(root,U),star=guide(root,U)
 const down=take('TELESCOPE_STILL','LOWER_TAKE',30.9,33.48,play,refresh)
 const hand=take('PALM_STILL','REACH_TAKE',53.68,62.24,play,refresh)
 const square=new T.TextureLoader().load('SQUARE_STILL')
 const crowd=document.createElement('video'),src='AUDIENCE_TAKE'
 const crowdSampler={value:square}
 if(src){
  crowd.playbackRate=.85;crowd.muted=true;crowd.playsInline=true;crowd.loop=true;crowd.src=src
  const film=new T.VideoTexture(crowd)
  crowd.onloadeddata=()=>{crowdSampler.value=film}
  crowd.onseeked=()=>{film.needsUpdate=true}
 }
 const flash={value:0},tilt={value:0},dx={value:0}
 const front=full(root,{...U,map:crowdSampler,flash,tilt,dx},`
 uniform sampler2D map;uniform float flash,tilt,dx;
 void main(){
   vec2 s=(u-.5)*.945+.5+vec2(dx,tilt);
   s.y+=.0017*sin(t*.94);
   float arrive=smoothstep(33.08,33.48,t);
   float depart=smoothstep(53.68,54.18,t);
   float back=smoothstep(61.74,62.24,t);
   float holeOut=smoothstep(71.05,71.90,t)*(1.-smoothstep(72.95,73.55,t));
   float blur=clamp((1.-arrive)+depart*(1.-smoothstep(54.22,54.85,t))+(1.-back)*smoothstep(61.52,61.74,t)+holeOut*.85,0.,1.)*.026;
   vec3 col=texture2D(map,clamp(s,.0,1.)).rgb;
   if(blur>.0001){
     for(int i=1;i<=16;i++){
       float a=2.4*float(i);
       col+=texture2D(map,s+vec2(.5625*cos(a),sin(a))*blur*sqrt(float(i)/16.)).rgb;
     }
     col/=17.;
   }
   float peak=max(col.r,max(col.g,col.b));
   float barrier=.143+.076*pow(abs(s.x-.5)*2.,3.);
   float skyFloor=mix(.008,.036,smoothstep(.24,.36,s.y));
   float mask=max(1.-smoothstep(barrier-.023,barrier+.02,s.y),smoothstep(skyFloor,skyFloor+.034,peak));
   mask=max(mask,1.-smoothstep(.092,.106,length((s-vec2(.110,.216))*vec2(1.42,1.))));
   mask=max(mask,1.-smoothstep(.058,.072,length((s-vec2(.370,.154))*vec2(1.52,1.))));
   mask=max(mask,1.-smoothstep(.048,.062,length((s-vec2(.722,.152))*vec2(1.56,1.))));
   mask=max(mask,1.-smoothstep(.066,.082,length((s-vec2(.796,.148))*vec2(1.55,1.))));
   vec3 lit=pow(col,vec3(2.15))*.63;
   float rim=(.23+.86*peak)*(1.-smoothstep(.19,.59,peak));
   float glow=1.+.042*sin(t*3.+s.x*47.);
   lit*=glow;
   lit+=pow(col,vec3(.84))*vec3(.068,.27,.89)*chill*.76;
   lit+=vec3(.004,.034,.091)*chill*rim;
   lit+=flash*(col*vec3(.45,.56,.64)+vec3(.012,.016,.026));
   float fire=smoothstep(33.,41.,t)*(1.-smoothstep(42.,44.,t))+.96*smoothstep(61.5,66.5,t)*(1.-smoothstep(69.5,73.2,t))+.42*smoothstep(78.2,83.,t)*(1.-smoothstep(96.,101.,t));
   lit+=vec3(.112,.048,.019)*fire*rim*(.54+.42*sin(6.*s.x+t));
   float night=1.-.69*smoothstep(99.,102.,t);
   float presence=arrive*(1.-depart+back)*(1.-holeOut);
   gl_FragColor=vec4(lit,mask*presence*night);
 }`,94)
 const close=full(root,{...U,arm:hand.sampler,scope:down.sampler},`
 uniform sampler2D arm,scope;
 void main(){
   vec2 uv=(u-.5)*.997+.5;
   bool before=t<34.;
   float dissolve=before?smoothstep(33.08,33.48,t):max(1.-smoothstep(53.68,54.18,t),smoothstep(61.74,62.24,t));
   float softness=.026*dissolve;
   vec3 c=before?texture2D(scope,uv).rgb:texture2D(arm,uv).rgb;
   if(softness>.0001){
    for(int j=1;j<=18;j++){
      float a=float(j)*2.4;
      vec2 q=uv+vec2(.5625*cos(a),sin(a))*softness*sqrt(float(j)/18.);
      c+=before?texture2D(scope,q).rgb:texture2D(arm,q).rgb;
    }
    c/=19.;
   }
   c=pow(c,vec3(2.12))*.61;
   float wipeGlow=before?(1.-smoothstep(30.9,31.32,t)):0.;
   c+=vec3(.18,.032,.006)*wipeGlow*(.4+.9*c);
   float light=smoothstep(54.1,56.8,t)*(1.-smoothstep(60.4,62.2,t));
   float pulseGold=1.+.14*sin(t*4.5)+.34*exp(-pow((t-58.65)*1.45,2.));
   float palmGlow=exp(-3.4*distance(uv,vec2(.52,.35)));
   float faceGlow=exp(-4.9*distance(uv,vec2(.30,.63)));
   c+=vec3(.092,.036,.006)*light*pulseGold*(palmGlow+.58*faceGlow)*(.52+2.9*c);
   gl_FragColor=vec4(c,1.-dissolve);
 }`,-66)
 // The lens passes a red silk lantern hanging under the eaves on the descent from the river.
 const lantern=full(scene,U,`
 void main(){
  float d=t-30.90;
  vec2 p=(u-.5)*vec2(1.778,1.);
  p.x+=d*6.66;p.y+=.13-.68*d;
  p=mat2(.973,.231,-.231,.973)*p;
  float r=length(p*vec2(.8,.71));
  float s=asin(clamp(p.x*.696,-.99,.99));
  float paper=neb(p*21.+2.);
  float ribs=pow(abs(cos(s*22.)),14.);
  float h=1.-smoothstep(.62,1.1,r);
  vec3 c=mix(vec3(.063,.002,.002),vec3(1.31,.029,.004),h);
  c+=vec3(1.6,.24,.016)*exp(-r*r*5.);
  c*=.47+.16*paper+.22*ribs;
  c*=1.-.21*smoothstep(.28,.79,abs(p.y));
  float hem=1.-smoothstep(.005,.034,abs(abs(p.y)+.14*p.x*p.x-.72));
  c+=vec3(.9,.27,.08)*hem;
  gl_FragColor=vec4(c,1.-smoothstep(1.,1.18,r));
 }`,250)
 const specs=[],C=[]
 for(let i=0;i<5600;i++){
   specs.push(rand(-140,140),rand(-62,104),rand(-131,47))
   C.push(R(),R(),R())
 }
 let fine=dots(root,U,{position:[specs],seed:[C]},`
 uniform vec2 res;uniform float t;attribute vec3 seed;varying vec3 col;
 void main(){
  float warm=smoothstep(51.,54.,t)*(1.-smoothstep(73.,75.,t));
  float show=max(.13,.63*warm);
  vec3 p=position+vec3(3.*sin(t*.56+seed.x*54.),mod(t*(.3+seed.z*1.37),40.)-20.,0.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  col=mix(vec3(.38,.63,1.),vec3(1.42,.62,.098),warm)*show*pow(seed.y,4.)*(.51+.49*cos(t*4.+seed.z*67.));
  gl_PointSize=max(1.,(1.5+seed.z*3.9)*res.y/900.);
 }`,glow)
 fine.renderOrder=16
 const fall=t=>[.341-.119*S(29,30.97,t)+.015*sin(5.*t),.256-.63*S(29.17,31.35,t)]
 function pause(){down.pause();hand.pause();crowd.pause()}
 function fx(t){
   lantern.visible=abs(t-30.9)<.449
   root.visible=t>=30.9
   down.sync(t);hand.sync(t)
   front.visible=t>=33.08&&(t<54.22||t>=61.74)
   if(src){
    if(front.visible&&play()){
     if(crowd.paused){
      if(crowd.duration>0)crowd.currentTime=(max(0,t-33.08)*.85)%crowd.duration
      crowd.play().catch(()=>{})
     }
    }
    else if(!crowd.paused)crowd.pause()
   }
   if(!root.visible)return
   let strike=pulse(t,43,.36)
   let lift=S(33.28,41.5,t),sway=S(62.2,65.1,t)*S(73.2,70.2,t)
   let holeStrength=S(68.95,70.75,t)*(1-S(72.95,73.60,t))
   let tunnelSpeed=S(71.05,72.70,t)*(1-S(72.95,73.50,t))
   let blueBloom=S(73.15,73.72,t)*(1-S(77.75,79.25,t))
   U.flashGold.value=bell(t,73.12,.32)*.84
   dx.value=.003*sin(t*.96)+sway*.018*cos((t-65.)*.92)
   tilt.value=-.022+.043*lift+.011*sin(t*.73)*sway-.043*S(78.5,87,t)
   flash.value=strike*1.47+U.flashGold.value*.75+.42*(pulse(t,73.32,.28)+pulse(t,73.76,.28)+pulse(t,74.32,.30))
   cam.position.set(1.55*sin(t*.69)*sway,.3*sin(t*.78),125-24*tunnelSpeed)
   cam.rotation.set((tilt.value-.015)*.71+.012*strike*sin((t-43)*44.),-dx.value*.96,.0018*sin(t*.66)+sway*.018*sin(t*1.31)+.21*tunnelSpeed*sin((t-71.0)*1.8))
   if(t<33.48||t>52.36&&t<62.25){
    let match=S(33.08,33.48,t)*S(53.68,52.36,t)+S(61.74,62.24,t)
    cam.rotation.set(cam.rotation.x*match,cam.rotation.y*match,cam.rotation.z*match)
    cam.position.x*=match;cam.position.y*=match
   }
   cam.fov=43.602818+1.5*sway*sin(t*1.27)+25*tunnelSpeed;cam.updateProjectionMatrix()
   cam.updateMatrixWorld()
   if(holeStrength>.001||tunnelSpeed>.001){
    const hp=V(0,14,-22).project(cam)
    U.warp.value.set(hp.x*.5+.5,hp.y*.5+.5,holeStrength,tunnelSpeed)
   }else U.warp.value.set(.5,.61,0,0)
   burst.reset()
   U.heat.value=.39*S(33,39,t)*S(44,42,t)+strike*1.82
   U.chill.value=.13+.72*S(43.3,45.5,t)*S(54,49.2,t)+.13*sway+.95*blueBloom
   U.hot.value.set(0,.03,.025+.045*sway+.21*strike)
   U.hue.value.setRGB(.99,.42,.12);U.focus.value=0;U.aperture.value=1.4
   close.visible=t<33.48||t>=53.68&&t<62.24
   for(let [a,x,y,r] of [[43,-1,24,83],[43.18,-49,17,43],[43.28,54,13,47]])
     burst.explode(t-a,x,y,-6,r,[1,.77,.48],1.94,1.28)
   // Keep celebration explosions timed cleanly to the 5 blessings after the Blue Tears finale (t >= 78.2s)
   if(t>78.2&&t<104){
     const s=t-3
     const shellCues=[
       [75.4,-79,33,17,0,.47],[76.3,80,32,14,1,.32],
       [79.35,73,36,19,1,.36],[80.6,-81,28,16,0,.44],
       [83.35,-72,36,18,2,.52],[84.9,80,35,20,2,.52],
       [87.4,78,34,15,1,.38],[88.9,-76,31,15,0,.32],
       [91.45,-78,34,22,0,.67],[92.05,79,34,21,1,.61],
       [93.6,-46,44,12,1,.37],[93.95,53,44,13,0,.43]
     ]
     for(let [time,x,y,size,color,energy] of shellCues){
       const age=s-time
       if(age>=0&&age<3.7){
         const rgb=[[1,.47,.09],[1,.123,.035],[.09,.54,1]][color]
         burst.explode(age,x,y,-3,size,rgb,1.88,energy)
         flash.value+=energy*.19*pulse(s,time,.25)
       }
     }
   }
   rise(t);blue(t);fish(t);dragon(t);tears(t);fleet(t)
   let glint=S(48.02,48.37,t)*S(50.54,50.04,t)
   star(t,a=>[lerp(.059+.018*sin(a*3.21),.243,S(48.78,50.16,a)),lerp(.043+.018*cos(a*3.21),.11,S(48.84,50.24,a))],glint*(.34+1.78*bell(t,48.63,.116)+1.62*bell(t,49.05,.114)),.37)
 }
 return {fx,fall,pause}
}
