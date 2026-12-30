import {T,R,TAU} from './sculpt.js';
// An illuminated silhouette built only of spatial points. Far roof lines remain still
// while small processions of brighter lanterns wind between them.
function festival(scene,uniforms){
 let p=[],p2=[];
 const emit=(x,y,z,k,size,tint)=>{p.push(x,y,z);p2.push(k,size,tint,R())};
 const {sin,cos,abs,pow}=Math;
 function roof(x,y,z,w,k,top){
   let h=w*(top?.47:.29);
   for(let s of [-1,1]){
    for(let i=0;i<86;i++){
     let u=i/85;
     let a=top?u:.43+.57*u;
     let v=(1-u)**2*.91+.37*pow(u,7.);
     emit(x+s*w*a,y+h*v,z-.09*u,0,1.88,.78);
     emit(x+s*w*u,y+h*(.02+.32*u**8),z+.13,0,1.68,.44);
     if(i%4===0)for(let j=1;j<8;j++)emit(x+s*w*(u+(a-u)*j/7),y+h*v*j/7,z,1,1.41,.35);
    }
    emit(x+s*w,y+.37*h,z,0,4.3,.9);
    for(let i=0;i<6;i++){
     let a=(i+.5)*.122;
     for(let j=0;j<9;j++)emit(x+s*w*a,y-k*(j/10),z,1,2.15,.11+.32*R());
     if(i%2===1)emit(x+s*w*a,y-.13*k,z+.1,2,6.5,.13);
    }
   }
 }
 for(let j=0;j<42;j++){
   let x=(j-20.5)*.83,w=.36+.12*R();
   roof(x,.164+.18*R(),-1.+.9*R(),w,.242,false);
 }
 for(let i of [-1,1]){
   for(let j of [0,1]){
    let x=i*(j===0?6.85:11.5),z=j===0?0:-3.5,s=(i===1?1:.84)*(j===0?.835:1.11);
    for(let n=0;n<5;n++)roof(x,(.356+n*.322)*s,z,(.992-n*.082)*s,.256*s,n===4);
    for(let n=0;n<35;n++)emit(x,(1.887+n*.012)*s,z,0,1.6,.71);
    emit(x,s*2.29,z,0,6.3,.91);
   }
 }
 for(let j=0;j<8800;j++)emit((R()-.5)*37,.026+R()**2*.19,.96+R()*3.9,3,1.6+2.24*R(),R());
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('detail',new T.Float32BufferAttribute(p2,4));
 const dots=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec4 detail;uniform float clock;uniform vec4 mood;uniform vec2 res;
 varying vec3 glow;
 void main(){
   vec3 p=position;float t=clock;
   if(detail.x>2.5){
     p.x=mod(p.x+18.5+t*(detail.z>.55?.25:-.32),37.)-18.5;
     p.y+=.029*sin(t*2.+detail.w*18.)+.19*sin(.59*p.x+1.91*p.z+t*.14);
   }
   p.z-=9.;
   vec4 eye=modelViewMatrix*vec4(p,1.);
   vec4 vp=projectionMatrix*eye;
   vp.y=(mood.z*2.-1.)*vp.w+p.y*2.54+eye.x*.028*sin(t*.4);
   float aspect=res.x/res.y;
   vp.x*=min(1.,aspect*.667);
   gl_Position=vp;
   float l=.61+.36*sin(78.*detail.w+clock*1.94);
   vec3 c=mix(vec3(.86,.047,.006),vec3(1.44,.75,.221),detail.z);
   float power=detail.x<.5?.82:detail.x>1.5?1.24:.46;
   float size=detail.y*res.y/920.;
   gl_PointSize=max(1.,size);
   glow=c*power*l*min(1.,size*size)*( .5+.31*detail.w)*smoothstep(.046,.17,mood.z);
 }`,fragmentShader:`varying vec3 glow;void main(){vec2 q=gl_PointCoord*2.-1.;gl_FragColor=vec4(glow*exp(-4.1*dot(q,q)),1.);}`}));
 dots.frustumCulled=false;scene.add(dots);
}
export {festival};
