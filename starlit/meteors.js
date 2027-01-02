import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'
import {shot} from './flight.js'
export {meteors}
// One trajectory is used by a luminous core, a tapering streak, and cooling fragments.
const trajectory=`
uniform float t;uniform vec2 res;
vec3 atTime(vec3 p,vec4 course,float s){
 float age=max(s,0.);
 float dist=(1.-exp(-.419*age))/.419;
 return p+course.xyz*dist+vec3(.183*age*age,-1.83*age*age,.0);
}
vec3 tint(float x){
 return mix(vec3(.007,.088,1.14),vec3(.082,.638,1.48),x*x);
}
float intensity(float age,vec3 field,vec4 param){
 return smoothstep(16.,16.58,t)*smoothstep(.0,.093,age)*(1.-smoothstep(param.y*.43,param.y,age))
        *smoothstep(1.32,3.88,field.y)*param.z;
}`
function meteors(scene,U){
 const groupRain=group(scene)
 const origins=[],course=[],params=[],points=[],vel=[],marks=[],frag=[]
 function fire(p,v,time,life,light,s,size=1){
    const k=[s,life,light,size]
    const a=[...v,time];origins.push(...p);course.push(...a);params.push(...k)
    let count=Math.ceil(43+21*light)
    for(let j=0;j<count;j++){
     points.push(...p);vel.push(...a);marks.push(...k);frag.push(R()**1.33,R(),R(),R())
    }
 }
 // Slanting meteor bands in several depth planes placed along the actual flight path.
 for(let i=0;i<870;i++){
  let start=rand(15.57,22.26),[x,y,z]=shot(start)
  let side=i%2?1:-1
  let d=rand(13,61),width=d*rand(.085,.705)
  let s=rand(.51,1.06),slope=rand(.8,1.22)
  fire([x+side*width,y+d*rand(.115,.59),z-d],
   [-side*rand(3.8,10.5),-rand(5.4,12.9)*slope,rand(2.2,9.4)],
   start,rand(1.09,2.61),rand(.37,1.17)*S(22.41,21.38,start),s,rand(.71,1.53))
 }
 // Passing just off-axis, these streaks reach the near plane at different instants.
 for(let [time,side,alt] of [[16.91,-1,.86],[17.65,1,.56],[18.59,-1,.28],[19.22,1,.69],[20.18,-1,.42],[21.06,1,.81],[21.68,-1,.25],[22.03,1,.14]]){
   let [x,y,z]=shot(time)
   for(let i=0;i<24;i++){
    let dt=rand(.57,1.34),dist=(1-exp(-.419*dt))/.419
    let v=[-side*rand(2.4,6.47),rand(-10.4,-5.21),rand(3,11)]
    let p=[x+side*rand(.55,3.77),y+rand(-1.96,2.03)+alt+1.83*dt*dt,z+rand(-3.,2.)]
    fire(p.map((n,j)=>n-dist*v[j]),v,time-dt,dt+rand(.29,1.35),rand(.7,1.43),rand(.3,1.),rand(.92,1.81))
   }
 }
 // Blue peony shells also generate outward travelling stars. The third one opens ahead.
 const shells=[
  [16.71,-15,11,-56,11,129],[17.87,12,14,-74,14,153],
  [18.95,-14,8,-95,13,128],[19.98,-1.1,10.88,-99,12.4,226],
  [20.66,17,15.8,-125,11.7,127],[21.39,-24,17,-146,13.1,95]]
 for(let [time,x,y,z,speed,num] of shells){
  for(let i=0;i<num;i++){
   let a=tau*i*.618033989,d=rand(-1,1),r=sqrt(1-d*d),v=speed*rand(.71,1.17)
   fire([x,y,z],[v*r*cos(a),v*r*sin(a),v*d],time+rand(0,.072),rand(1.45,2.59),rand(.61,1.04),rand(.16,.95),rand(.66,1.18))
  }
 }
 let g=new T.InstancedBufferGeometry(),pos=[],indices=[]
 for(let i=0;i<=11;i++){
  let q=i===0?-.13:((i-1)/10)**1.5
  pos.push(q,-1,0,q,1,0)
  let k=i*2
  if(i)indices.push(k-2,k-1,k,k-1,k+1,k)
 }
 attr(g,'position',pos);g.setIndex(indices)
 for(let [k,a,n] of [['origin',origins,3],['course',course,4],['specs',params,4]])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(a),n))
 g.instanceCount=origins.length/3
 let body=put(groupRain,new T.Mesh(g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:trajectory+`
 attribute vec3 origin;attribute vec4 course,specs;
 varying vec3 energy;varying vec2 v;
 void main(){
  float age=t-course.w;
  v=position.xy;
  if(age<0.||age>specs.y+.47){gl_Position=vec4(2.,2.,2.,1.);energy=vec3(0.);return;}
  float q=max(v.x,0.);
  float sec=age-q*(.315+.145*specs.w);
  vec3 p=atTime(origin,course,sec);
  vec4 a=projectionMatrix*viewMatrix*vec4(p,1.);
  vec4 b=projectionMatrix*viewMatrix*vec4(atTime(origin,course,sec+.007),1.);
  vec2 dir=(b.xy*a.w-a.xy*b.w)*res;
  dir=length(dir)<1.e-6?vec2(0.,1.):normalize(dir);
  float nearScale=clamp(29./max(a.w,1.),.48,6.);
  float w=specs.w*(2.08+2.68*exp(-q*17.))*(1.-q*.92)*pow(nearScale,.72);
  w=max(.91,w*res.y/960.);
  a.xy+=2.*a.w/res*w*(vec2(-dir.y,dir.x)*v.y+dir*max(0.,-v.x)*8.);
  gl_Position=a;
  float vis=intensity(sec,p,specs)*smoothstep(1.02,4.86,a.w);
  energy=mix(tint(specs.x),vec3(.52,1.14,2.),.77*exp(-34.*q));
  energy*=vis*pow(1.-q,2.7)*(1.+2.15*exp(-24.*q))*(.81+.19*cos(sec*19.+specs.x*153.));
 }`,fragmentShader:`
 varying vec3 energy;varying vec2 v;
 void main(){
  float r=v.y*v.y+pow(max(-v.x,0.)*7.69,2.);
  gl_FragColor=vec4(energy*(.86*exp(-11.*r)+.14*exp(-3.6*r)),1.);
 }`})))
 body.frustumCulled=false
 dots(groupRain,U,{position:[points],course:[vel,4],specs:[marks,4],frag:[frag,4]},trajectory+`
  attribute vec4 course,specs,frag;varying vec3 col;
  void main(){
   float age=t-course.w;
   if(age<0.||age>specs.y+.91){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;col=vec3(0.);return;}
   float delay=frag.x*.98;
   float sec=age-delay;
   vec3 p=atTime(position,course,sec);
   p+=(frag.yzw-.5)*(.047+.91*delay);p.y-=delay*delay*1.69;
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;
   float scale=clamp(34./max(.5,-v.z),.51,4.6);
   gl_PointSize=clamp(res.y/920.*scale*(1.+2.11*frag.w),1.,38.);
   float vis=intensity(sec,p,specs)*smoothstep(.41,2.2,-v.z);
   float glint=.61+.39*sin(55.*sec+frag.w*200.);
   col=mix(tint(specs.x),vec3(.36,.67,1.34),frag.z)*vis*glint*(1.-frag.x)*.82;
  }`,glow)
 return t=>{
   groupRain.visible=t>16&&t<25.16
   if(groupRain.visible){
    let flash=0
    for(const event of shells)flash+=pulse(t,event[0],.36)*.63
    U.chill.value+=flash
   }
 }
}
