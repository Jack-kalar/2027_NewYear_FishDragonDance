import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'
export {shells,guide}
function shells(world,U){
 const g=new T.BufferGeometry(),P=[],A=[],B=[]
 for(let i=0;i<634;i++){
  let a=R()*tau,z=rand(-1,1),r=sqrt(1-z*z),v=i%5?rand(.84,1.08):rand(.42,.64),age=rand(.73,1.26),phase=R(),c=R()
  for(let j=0;j<124;j++){
    let lag=j<3?0:j<48?rand(.001,.194):rand(.194,1.62)
    P.push(v*cos(a)*r,v*sin(a)*r,z*v)
    A.push(lag,age,phase,c)
    B.push(R(),R(),R())
  }
 }
 attr(g,'position',P);attr(g,'a',A,4);attr(g,'b',B)
 let pool=[]
 function reset(){pool.forEach(({p})=>p.visible=false);U.hot.value.set(0,0,0)}
 function explode(age,x,y,z,scale,tone=[1,.47,.105],life=3.74,energy=1,blur=0){
  if(age<0||age>life*1.5+1||energy<.001)return
  let id=pool.find(m=>!m.p.visible)
  if(!id){
   let u={...U,info:{value:new T.Vector4()},color:{value:V()}}
   let shader=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
   attribute vec4 a;attribute vec3 b;uniform vec2 res;uniform vec3 color;uniform vec4 info;varying vec3 col;varying float blur;
   void main(){
    float s=info.x,life=info.y,off=a.x;blur=info.w;
    float t=s-off-.035*b.x;
    if(t<0.||s>life*a.y+.88){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;col=vec3(0.);return;}
    vec3 q=position*(1.-exp(-t*1.62));
    q.y-=.044*t*t+.052*t*off+.033*off*off;
    q.x+=.019*t*t+.014*off+sin(a.z*129.+3.*t)*t*.013;
    q+=(b-.5)*.028*(.14+off*1.5);
    vec4 p=modelViewMatrix*vec4(q,1.);
    float heat=exp(-off*2.31);
    float k=smoothstep(life*a.y+.46,life*a.y*.64,s-.52*off);
    float tw=.52+.48*sin(s*(23.+b.x*12.)+a.z*633.);
    col=mix(color*vec3(.98,.47,.21),color,.15+.85*heat);
    col=mix(col,vec3(1.,.854,.567),smoothstep(.68,.97,a.w)*heat);
    col*=info.z*k*(.28+.98*tw)*(.26+.97*b.z)*(1.72*heat+.42)*(off<.0001?4.1:.93)*(1.-blur*.91);
    gl_Position=projectionMatrix*p;
    float size=(1.2+2.36*b.y+(off==0.?4.6:0.))*(.72+.28*heat)+blur*21.;
    gl_PointSize=clamp(size*res.y/910.*clamp(26./-p.z,.57,4.2),1.,128.);
   }`,fragmentShader:`varying vec3 col;varying float blur;void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);gl_FragColor=vec4(col*(exp(-6.*r)+blur*.36*smoothstep(.76,.27,r)),1.);}`})
   let p=put(world,new T.Points(g,shader));p.frustumCulled=false;id={p,u};pool.push(id)
  }
  id.p.visible=true;id.p.position.set(x,y,z);id.p.scale.setScalar(scale)
  id.u.info.value.set(age,life,energy,blur);id.u.color.value.fromArray(tone)
 }
 return {reset,explode}
}
function guide(world,U){
 let P=[],A=[]
 for(let i=0;i<3600;i++){
  let d=i?R()**1.85:0
  P.push(d,rand(-1,1),rand(-1,1));A.push(R(),R(),R())
 }
 let trail=new Array(40).fill(0).map(()=>V()),amp={value:0}
 let m=dots(world,{...U,trail:{value:trail},amp},{position:[P],a:[A]},`
  attribute vec3 a;uniform vec2 res;uniform float t,amp;uniform vec3 trail[40];varying vec3 col;varying float star;
  void main(){
    float s=position.x;float u=s*38.;
    vec3 p=mix(trail[int(u)],trail[int(u)+1],fract(u));
    star=1.-step(.000001,s);
    vec2 q=position.yz*(.004+.026*s)*pow(a.z,2.)*s;
    p.xy+=vec2(.5625,1.)*(q+.008*s*vec2(cos(t*4.-s*7.),sin(t*6.+s*9.)));
    float flick=.58+.42*sin(t*11.+124.*a.y);
    col=vec3(1.,.48,.108)*amp*(star>.5?2.1:flick*.72*(1.-s));
    gl_Position=vec4(p.xy*2.,0.,1.);gl_PointSize=max(1.,res.y/900.*(star>.5?81.*sqrt(amp):1.+a.x*3.23));
  }`,`
  varying float star;varying vec3 col;
  void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
    float a=exp(-6.*r*r);
    if(star>.5){float q=exp(-abs(p.x)*190.)*exp(-abs(p.y)*4.)+exp(-abs(p.y)*170.)*exp(-abs(p.x)*5.);
    a=(exp(-7.*r)+exp(-54.*r*r)*.49+1.42*q+12.*exp(-390.*r*r))*smoothstep(1.,.71,r);}
    gl_FragColor=vec4(col*a,1.);
  }`,{depthTest:false})
 m.renderOrder=200
 return (time,path,gain,duration=.86)=>{
  m.visible=gain>.002;amp.value=max(0,gain)
  if(m.visible)for(let j=0;j<40;j++){let [x,y]=path(time-duration*j/39);trail[j].set(x,y,0)}
 }
}
