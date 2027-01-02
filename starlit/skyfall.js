import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'

// Spherical cap and its scalloped edge are shared by every bell. The streamers follow
// the earlier position of the crown with increasing delay towards their tips.
export function shoal(root,U){
 const parent=group(root)
 const bloom=`
 uniform float t;uniform vec2 res;
 attribute vec4 home,life;
 varying vec3 col;
 vec3 drift(float age,float k){
    return vec3((sin(age*1.26+k)-sin(k))*1.87+.37*age,0.,2.2*sin(k+age*.96));
 }
 vec3 jelly(vec3 shape,vec3 seed){
   float launch=life.x,age=t-launch;
   float h=clamp(age/life.y,0.,1.);
   float reach=1.-pow(1.-h,1.3);
   float fill=smoothstep(.04,1.18,age);
   float r=home.w,phase=life.z;
   float beat=sin(3.54*age+phase);
   float theta=shape.x+.12*age+.13*sin(age+phase);
   float v=shape.y;
   float kind=shape.z;
   float down=kind>1.5?v:0.;
   float fall=max(0.,t-42.55);
   float height=mix(-38.,home.y,reach)+fill*1.12*beat-8.6*fall*fall;
   float ext=(.145+.855*fill)*(.933+.074*beat)*(1.-.65*smoothstep(42.28,43.21,t));
   float len=kind>1.5?(.69+.37*seed.x):sin(v*1.57);
   float along=kind>1.5?1.:v;
   float radius=ext*len*(1.+.033*cos(theta*12.)+.018*sin(6.*theta+age));
   radius*=1.-.53*pow(along,13.)*(.45-.36*beat);
   float y=.714*cos(1.57*along)*(1.04-.18*beat)+.069*sin(9.*theta+.15*age)*pow(along,4.);
   float twirl=phase+theta+age*1.7-6.2*down;
   float trail=down*(1.24+seed.z*1.81);
   y-=trail;
   vec3 offset=vec3(radius*cos(theta),y,radius*sin(theta));
   offset.y+=.14*offset.x*sin(phase+.82*age)+.29*offset.z;
   offset.x+=down*(.16*cos(twirl)+.16*sin(twirl*2.2));
   offset.z+=down*.27*sin(twirl*1.7);
   vec3 p=vec3(home.x,height,home.z)+r*offset+drift(age-.7*trail,phase);
   p.y+=.63*sin(phase+t);
   float w=smoothstep(0.,.37,age)*(1.-smoothstep(42.39+seed.y*.46,43.64+seed.x*.66,t));
   float pulse=.71+.29*sin(t*12.6+53.*seed.y);
   vec3 pink=mix(vec3(1.24,.17,.21),vec3(.83,.22,.61),life.w);
   vec3 light=mix(pink,vec3(1.27,.76,.33),.19+.6*pow(along,5.));
   float rim=pow(along,14.);
   float seam=pow(max(.0,cos(12.*theta-1.36*along-.24*age)),21.);
   if(kind<1.5){
     float heat=exp(-41.*dot(offset.xz,offset.xz));
     col=(light*(.19+.86*rim+.27*seam+.14*cos(theta*6.))+vec3(1.,.53,.16)*heat)*w*pulse;
     if(kind>.5)col*=1.97;
   }else{
     float wave=fract(.66*t+seed.x*16.-down);
     float k=.55+4.1*pow(1.-wave,18.);
     col=vec3(1.61,.67,.152)*k*(.44+pulse*.86)*w*(1.-.96*down);
     if(kind>2.5){
       p.xz+=(seed.xy-.5)*r*(.08+.41*down);p.y-=seed.z*down*r*.79;
       col*=2.6*pow(pulse,4.);
     }
   }
   return p;
 }`
 for(let band=0;band<3;band++){
   let count=[12,36,72][band],p=[],seed=[],home=[],life=[]
   let density=[1,.52,.32][band]
   function add(a,b,c,x=R(),y=R(),z=R()){p.push(a,b,c);seed.push(x,y,z)}
   for(let j=0;j<1650*density;j++)add(rand(0,tau),sqrt(R()),0)
   for(let j=0;j<481*density;j++)add(tau*R(),1.-.046*R(),1)
   for(let i=0;i<16;i++)for(let j=0;j<44*density;j++)add(i*tau/16,j/(44*density),1)
   for(let k=0;k<18;k++){
    let x=R(),z=R()
    for(let j=0;j<88*density;j++)add(k*tau/18,j/(88*density),2,x,R(),z)
   }
   for(let j=0;j<370*density;j++)add(R()*tau,R(),3)
   for(let j=0;j<count;j++){
      let step=[6,9,12][band],row=Math.floor(j/step),col=j%step
      let x=((col+.5+rand(-.28,.28))/step-.5)*[144,151,156][band]
      let y=[38,30,26][band]-row*[28,14,9.6][band]+rand(-3.78,3.78)
      let z=[rand(17,38),rand(-46,-1),rand(-115,-54)][band]
      let d=(125-z)/125
      let radius=[rand(4.15,6.37),rand(2.25,3.53),rand(1.02,1.94)][band]
      let launch=[33.36+j*.12,35.02+2.51*(1.-abs(x)/81)+row*.27,39.+j*.022][band]
      if(!band&&j===1){x=-36;y=21;radius=8.31;launch=33.68}
      if(!band&&j===4){x=37;y=12;radius=7.29}
      home.push(x*d,y*d,z,radius*d)
      life.push(launch,[8.8,42.37-launch,42.65-launch][band],rand(0,tau),R())
   }
   let g=new T.InstancedBufferGeometry()
   attr(g,'position',p);attr(g,'salt',seed)
   for(let [k,a] of [['home',home],['life',life]])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(a),4))
   g.instanceCount=count
   let m=put(parent,new T.Points(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:bloom+`
    attribute vec3 salt;
    void main(){
     vec3 p=jelly(position,salt);
     vec4 v=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*v;
     float size=position.z<.5?4.35:position.z<1.5?2.08:position.z<2.5?1.91:3.81;
     float s=clamp(1.5*home.w*125./(-v.z*6.),.59,1.38);
     gl_PointSize=max(1.,size*res.y/930.*s*(.69+salt.y*.67));
    }`,fragmentShader:glow})))
   m.frustumCulled=false;m.renderOrder=22-band
 }
 return t=>{parent.visible=t>=33.25&&t<44.82}
}
export function gate(root,U){
 let p=[],k=[],s=[]
 // Curved blue plumes spreading out from a crown. Dense cores and fragmented tails.
 function dot(a,h,type,r,phase,seed){p.push(a,h,type);k.push(r,phase,seed);s.push(R(),R(),R())}
 for(let i=0;i<1180;i++){
   let a=(i+R())/1180*PI,phase=R(),r=R(),seed=R(),kind=i%5===0?1:0
   let n=kind?177:117
   for(let j=0;j<n;j++)dot(a,(j+R())/n,kind,r,phase,seed)
   for(let j=0;j<39;j++)dot(a,rand(0,1),2,r,phase,seed)
 }
 for(let i=0;i<23000;i++)dot(R()*PI,R(),3,R(),R(),R())
 const stream=[],info=[],drift=[]
 // Short symmetrical fountains on the crown and tall falling tracer strands under it.
 for(let j=0;j<411;j++){
   let a=PI*(j+.49)/411,tilt=rand(-.94,.94),width=rand(.35,1.1),offset=R(),n=207
   let reach=8.5+R()**2*20.5+18.*abs(cos(a))
   for(let i=0;i<n;i++){
    stream.push(a,i/n,reach)
    info.push(tilt,width,offset)
    drift.push(R(),R(),R())
   }
 }
 const jets=dots(root,U,{position:[stream],detail:[info],salt:[drift]},`
 uniform float t;uniform vec2 res;attribute vec3 detail,salt;varying vec3 col;
 void main(){
   float h=position.y,a=position.x,w=cos(a),v=sin(a),u=detail.z;
   float begin=43.67+1.57*pow(1.-abs(2.*a/3.14159-1.),.91);
   float age=t-begin;
   float rise=clamp(h/.38,.0,1.);
   float fall=max(.0,(h-.38)/.62);
   float x=w*(56.+u*5.7+rise*7.5)+detail.x*fall*1.26;
   float y=-29.+(59.+5.4*u)*pow(v,.82)+sin(rise*3.14159)*(.71+v*.45)*(5.+6.*u);
   y-=fall*fall*position.z;
   float end=48.05+detail.y+u*1.17;
   float tail=max(t-end,0.);
   y-=tail*tail*11.;
   vec3 p=vec3(x,y,(u-.5)*6.)+(salt-.5)*(.11+.16*h);
   p.x+=.43*fall*fall*sin(t+2.*a);
   float pulse=pow(1.-fract(t*.77-h+u),11.);
   float flick=.6+.4*sin(23.*t+salt.x*26.);
   float vis=smoothstep(-.03,.14,age-1.64*h)*(1.-smoothstep(0.,1.96,tail));
   float hot=exp(-16.*abs(age-1.64*h));
   vec3 c=vec3(.015,.16,1.29)+vec3(.14,.68,1.71)*(hot+pulse);
   col=c*vis*detail.y*(.9+2.8*hot+2.33*pulse)*flick*(1.-.69*fall);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=max(1.,(1.85+1.44*salt.y+1.32*hot)*res.y/821.);
 }`,glow)
 jets.renderOrder=8
 let mesh=dots(root,U,{position:[p],feature:[k],salt:[s]},`
 uniform vec2 res;uniform float t;attribute vec3 salt,feature;varying vec3 col;
 void main(){
   float a=position.x,h=position.y,kind=position.z;
   float amp=feature.x,u=feature.y,phase=feature.z;
   float begin=43.75+1.57*pow(1.-abs(2.*a/3.14159-1.),.91);
   float age=t-begin;
   float end=48.14+u*2.87+sin(a)*.64;
   float q=sin(a),w=cos(a);
   float tendril=step(.5,kind);
   float arc=kind<.5?(.34+.66*amp):.18;
   float r=61.+11.*u+1.3*sin(a*13.+.2*t);
   float sweep=h*(19.+18.*u)*arc;
   float lift=sin(h*3.14159)*arc*(9.+8.*phase);
   float lengthFall=(11.+amp*amp*35.)*(1.-.28*q);
   float release=smoothstep(47.,51.,t);
   float drop=h*h*(kind<.5?18.+amp*51.:lengthFall);
   float shift=max(t-end,0.);
   vec3 at=vec3(w*(r+sweep)+.48*sin(t+phase*51.+h*6.)+2.45*h*h,
     -29.+(63.+u*8.)*pow(q,.83)+lift-drop-3.9*release*h-8.1*shift*shift,
     (u-.5)*17.+h*(phase-.5)*18.);
   float ember=step(1.5,kind);
   at+=(salt-.5)*(.18+h*.36+ember*(.71+3.81*h));
   float f=age-(.47+1.34*amp)*h;
   float flash=exp(-abs(f)*19.);
   float shimmer=.56+.44*cos(21.*t+u*138.+salt.y*5.);
   float fade=smoothstep(-.03,.12,f)*(1.-smoothstep(.0,1.36,shift));
   float fire=pow(1.-fract(.66*t+u*2.-h),17.);
   vec3 ice=mix(vec3(.005,.058,1.48),vec3(.041,.24,1.84),salt.z);
   col=mix(ice,vec3(.87,1.64,2.1),.16*shimmer+.43*flash+.37*fire);
   col*=.56*fade*shimmer*(1.13-.93*h)*(.37+2.3*fire+2.85*flash+.42*tendril);
   if(kind>2.5){
    at.y+=h*1.8;col*=1.2*pow(shimmer,4.);
   }
   gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
   gl_PointSize=max(1.,(.92+1.83*salt.x+1.4*ember+flash*2.46)*res.y/890.);
 }`,glow)
 mesh.renderOrder=7
 return t=>jets.visible=mesh.visible=t>43.61&&t<53.33
}
