import {T,R} from './sculpt.js';
function current(world,base){
 const coords=[],jitter=[];
 for(let i=0;i<54900;i++){
   coords.push(R(),R(),R());
   jitter.push((R()+R()-1),(R()+R()-1),R());
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 g.setAttribute('jitter',new T.Float32BufferAttribute(jitter,3));
 const material=new T.ShaderMaterial({
  uniforms:base,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 jitter;
   uniform float clock;uniform vec2 res;
   varying vec3 glow;
   void main(){
    float t=clock-3.21;
    float flow=smoothstep(.0,1.47,t)*(1.-smoothstep(2.58,4.19,t));
    float u=fract(position.x+.44*t);
    float dir=step(.5,position.y);
    float arm=fract(position.y*2.);
    float band=floor(arm*15.)/15.;
    float w=u*1.6+(1.-flow)*.65;
    float angle=3.1415926*dir+6.28318*(.447*w+.186*t)+band*.23;
    float depth=1.98*sin(4.3*u+t)+.3*jitter.y;
    float loose=.033+.29*pow(jitter.z,6.);
    float r=(.13+u*3.61)*(1.01+.071*cos(t*6.-u*8.))+
      .33*band*sin(u*9.+t*1.7)+.19*sin(u*14.+band*3.+t*2.2)+jitter.x*loose;
    vec3 p=vec3(r*cos(angle),r*sin(angle),depth);
    p.x+=2.4*(1.-flow)*sin(t*1.64);
    p.y+=.42*cos(t*2.25);
    p.xy*=min(1.,res.x/res.y*.85);
    p.z+=3.11*(1.-flow);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    float size=1.02+1.68*position.z;
    if(position.z>.988)size*=2.78;
    gl_PointSize=clamp(size*res.y/1080.*(13./-eye.z),1.,24.);
    float pulse=.52+.41*cos(133.*jitter.z+3.66*t+17.*u);
    vec3 tint=dir>.5?vec3(.046,.712,1.16):vec3(1.53,.58,.083);
    glow=mix(tint,vec3(1.,.87,.61),.36*pow(arm,4.))*flow*flow*pulse*smoothstep(.01,.16,u)*(1.-smoothstep(.76,.999,u))*(.35+.46*position.z);
   }`,
  fragmentShader:`varying vec3 glow;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(glow*exp(-4.12*dot(p,p)),1.);}`
 });
 let swirls=new T.Points(g,material);swirls.frustumCulled=false;world.add(swirls);
 return swirls;
}
export {current};
