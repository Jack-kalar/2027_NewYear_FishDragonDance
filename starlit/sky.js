import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'
import {riverScene} from './river.js'
export {horizon,sprinkle,rain,drift,send}
function send(world,U){
 let p=[]
 for(let j=0;j<2200;j++)p.push(R()**2,R()*tau,R())
 const m=dots(world,U,{position:[p]},`
 uniform vec2 res;uniform float t;varying vec3 col;
 void main(){
  bool early=t<8.;
  float d=early?5.71-t:10.98-t;
  float h=position.x*.41;
  float k=d+h;
  float a=position.y;
  float flare=step(position.x,.022);
  vec3 v=early?vec3(1.31,6.81,0.):vec3(3.31,8.98,-6.);
  v.x-=k*.77+.12*sin(k*3.2);
  v.y-=k*(8.95+k*5.4)/(early?1.39:1.);
  v.z+=.9*k;
  v.xz+=vec2(cos(a),sin(a))*(.023+h*.81)*position.z;
  vec4 vp=modelViewMatrix*vec4(v,1.);
  gl_Position=projectionMatrix*vp;
  col=mix(vec3(1.,.28,.042),vec3(1.42,.93,.47),flare)*pow(1.-position.x,3.)*(.23+.18*cos(t*13.+a))*smoothstep(-.08,.1,d)*smoothstep(1.,.58,d);
  gl_PointSize=(1.+position.z*3.+flare*9.1)*res.y/960.;
 }`,glow)
 return t=>{m.visible=t<5.8||t>10.01&&t<11.1}
}
function horizon(world,U){
 const tex=new T.TextureLoader().load('RIVER_ASSET')
 tex.colorSpace=T.SRGBColorSpace
 // From the first glimpse through the golden shell, both acts share the same river.
 return riverScene(world,U,tex)
}
function sprinkle(root,U){
 let p=[],a=[]
 for(let i=0;i<12451;i++){
  p.push(rand(-63,63),rand(-4,52),rand(-108,-64))
  a.push(R(),R(),R())
 }
 let m=dots(root,U,{position:[p],seed:[a]},`
 uniform vec2 res;uniform float t;attribute vec3 seed;varying vec3 col;
 void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 float q=.48+.42*sin(8.*seed.z+1.63*t);
 col=mix(vec3(.41,.52,.74),vec3(.72,.38,.14),seed.x)*pow(seed.y,7.)*q*.71*smoothstep(3.,18.,position.y);
 gl_PointSize=max(1.,(1.+seed.x*2.51)*res.y/1080.);
 }`,glow)
 return m
}
function rain(world,U){
 const P=[],Q=[],fold=[]
 for(let i=0;i<301;i++){
   let x=rand(1.45,20)*(i%2?1:-1),y=rand(7,17.7),z=rand(-67,-15),start=rand(13.67,16.18),speed=rand(.46,1.03),phase=R()
   for(let j=0;j<175;j++){
    let a=R()**2
    P.push(x,y,z)
    Q.push(a,start,speed,phase)
    fold.push(R(),R(),R())
   }
 }
 const m=dots(world,U,{position:[P],q:[Q,4],f:[fold]},`
 uniform vec2 res;uniform float t;attribute vec4 q;attribute vec3 f;varying vec3 col;
 void main(){
   float dt=t-q.y;float h=dt-q.x*.55;
   vec3 p=position+vec3(-h*3.3,-h*(2.42+4.4*q.z),h*9.4);
   p+=(f-.5)*(.02+.22*q.x);
   vec4 v=modelViewMatrix*vec4(p,1.);
   float fog=clamp(35./-v.z,.43,2.41);
   float shimmer=sin(39.*t+12.*f.x);
   col=mix(vec3(.014,.237,1.26),vec3(.474,1.18,1.52),pow(1.-q.x,17.))*(1.-q.x)*(.39+.34*shimmer)*smoothstep(0.,.22,dt)*smoothstep(1.54,.76,dt)*smoothstep(0.,.13,h)*smoothstep(3.,7.,p.y);
   col*=.48+q.w*.89;
   gl_PointSize=max(1.,(2.+6.*pow(1.-q.x,5.)+f.y)*fog*res.y/980.);
   gl_Position=projectionMatrix*v;
 }`,glow)
 m.visible=false;return m
}
// Sparks which split off the main burst and coast past the lens.
function drift(world,U){
 let p=[],seed=[],tint=[]
 for(let i=0;i<300;i++){
  let a=R()*tau,r=rand(1.1,14.5),z=rand(-12,9.78),age=rand(.04,1.29)
  for(let j=0;j<79;j++){
   p.push(cos(a)*r,sin(a)*r,z)
   seed.push(R(),age,R(),R())
   tint.push(R(),R(),R())
  }
 }
 let m=dots(world,U,{position:[p],a:[seed,4],b:[tint]},`
 uniform vec2 res;uniform float t;attribute vec4 a;attribute vec3 b;varying vec3 col;
 void main(){
   float age=t-11.-a.y;
   float h=max(0.,age-.41*a.x);
   vec3 p=vec3(1.24,7.7,-6.)+position*(1.-exp(-h*1.31));
   p+=vec3(.186*h*h,-.413*h*h,.2*h)+(b-.5)*(.16+.61*a.x);
   vec4 v=modelViewMatrix*vec4(p,1.);
   float s=clamp(18./-v.z,.76,5.);
   float k=.59+.38*sin(36.*t+58.*a.w);
   col=vec3(1.,.354,.067)*k*smoothstep(.0,.43,age)*smoothstep(5.39,2.67,age)*(1.-a.x)*(.35+.82*a.z)*smoothstep(.1,1.42,-v.z);
   gl_PointSize=max(1.,(1.+a.z*3.4)*res.y/1080.*s);
   gl_Position=projectionMatrix*v;
 }`,glow)
 m.visible=false;return m
}
