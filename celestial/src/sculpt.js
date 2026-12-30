import * as T from 'three';
const {sin,cos,PI,sqrt,abs,pow}=Math;
const TAU=PI*2,V=(x,y,z)=>new T.Vector3(x,y,z);
let seed=872331;
function R(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const sat=t=>Math.max(0,Math.min(1,t)),smooth=t=>sat(t)**2*(3-2*sat(t));
function spline(values,t){
 const u=sat(t)*(values.length-1),i=Math.floor(u),k=u-i;
 const b=values[i],a=values[Math.max(0,i-1)],c=values[Math.min(values.length-1,i+1)],d=values[Math.min(values.length-1,i+2)];
 return b+.5*k*((c-a)+k*((2*a-5*b+4*c-d)+k*(3*b-a-3*c+d)));
}
const rgb=hex=>typeof hex==='number'?new T.Color(hex).toArray():hex;
function mix(a,b,q){return a.map((x,i)=>x+(b[i]-x)*q)}
// Sections are merged into a single indexed mesh per optical material.
class Model {
 constructor(){this.xyz=[];this.index=[];this.uv=[];this.tint=[];this.fx=[]}
 surface(nx,ny,sample,c,fx=0){
  const start=this.xyz.length/3;
  if(typeof c==='number')c=rgb(c);
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
   const u=i/nx,v=j/ny;
   const p=sample(u,v);
   this.xyz.push(p[0],p[1],p[2]);
   this.uv.push(u,v);
   const color=typeof c==='function'?c(u,v,p):c;
   this.tint.push(...color);this.fx.push(fx);
   if(i&&j){
    let a=start+i*(ny+1)+j;
    this.index.push(a-ny-2,a-1,a,a-ny-2,a,a-ny-1);
   }
  }
 }
 oval(center,size,c,fx=0,tilt=0,yaw=0,n=24){
  this.surface(n,n*2,(u,v)=>{
   const a=(u-.5)*PI,b=v*TAU,x=size[0]*cos(a)*cos(b),y=size[1]*sin(a),z=size[2]*cos(a)*sin(b);
   const X=x*cos(tilt)-y*sin(tilt);
   return [center[0]+X*cos(yaw)+z*sin(yaw),center[1]+y*cos(tilt)+x*sin(tilt),center[2]+z*cos(yaw)-X*sin(yaw)];
  },c,fx);
 }
 // Sections specified as [longitudinal position, height, vertical radius, lateral radius].
 loft(sections,c,fx=0,steps=85,sides=80,profile=null){
  const rows=[0,1,2,3].map(i=>sections.map(row=>row[i]));
  const pos=(u,v)=>{
   let [x,y,h,w]=rows.map(row=>spline(row,u)),a=TAU*v;
   let p=[x,y+h*sin(a),w*cos(a)];
   return profile?profile(p,u,a):p;
  };
  this.surface(steps,sides,pos,c,fx);return pos;
 }
 tube(path,radii,c,fx=0,steps=28,radial=9,flat=1,groove=0){
  const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)));
  const radiiFn=typeof radii==='function'?radii:t=>Math.max(.0002,spline(radii,t));
  let n=V(0,0,1),b=V(0,0,0),origin,r;
  this.surface(steps,radial,(u,v)=>{
   if(v===0){
    origin=curve.getPoint(u);
    let dir=curve.getTangent(u);
    if(abs(n.dot(dir))>.998)n.set(0,1,0);
    n.addScaledVector(dir,-n.dot(dir)).normalize();b.crossVectors(dir,n).normalize();r=radiiFn(u);
   }
   let a=TAU*v,s=r*(1+groove*cos(a*5+u*4));
   return origin.clone().addScaledVector(n,cos(a)*s*flat).addScaledVector(b,sin(a)*s).toArray();
  },c,fx);
 }
 geometry(){
  let g=new T.BufferGeometry();
  for(let [attr,a,n] of [['position',this.xyz,3],['uv',this.uv,2],['pigment',this.tint,3],['part',this.fx,1]])g.setAttribute(attr,new T.Float32BufferAttribute(a,n));
  g.setIndex(this.index);g.computeVertexNormals();return g;
 }
}
const shared=`
 uniform float clock,beast,shine;
 varying vec3 worldN,eyeV,raw,paint,worldP;
 varying vec2 coord;
 varying float id;
 mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
`;
const distort=`
 vec3 curvePoint(vec3 p,float partID,vec2 uv0){
   float x=p.x;
   if(beast<.5){
     float f=clamp((x+2.1)/5.94,0.,1.1);
     float sway=clock*2.27-f*5.8;
     float tail=f*f*(1.54*sin(sway)+.39*sin(sway*.51-1.));
     if(partID>1.5&&partID<3.5){
       float flex=uv0.x*uv0.x;
       p.y+=flex*(.148*sin(2.9*clock+uv0.y*3.-3.*uv0.x)+.05*sin(6.*clock+9.*uv0.y));
       p.z+=flex*(.146*cos(uv0.y*8.+clock*2.45-uv0.x*3.));
       if(partID>2.5)p.zy=turn(sign(p.z)*.21*sin(3.1*clock+uv0.x*3.4))*p.zy;
     }
     if(x< -3.38&&p.y<-.175)p.y-=.024*sin(clock*3.6)*smoothstep(3.38,3.54,-x);
     p.x-=f*f*f*(.16+.095*pow(cos(sway),2.));
     p.z+=tail;
     p.y+=f*f*(.41+.36*cos(sway*.68))+.05*sin(clock*1.48+x*1.18);
   }else{
     if(partID>10.5){float anchor=partID>11.5?12.1:4.02;
       p.y+=(x-anchor)*.135*sin(clock*2.1+anchor*.39);
       x=anchor;
     }
     if(x<-.31&&p.y<-.456){
       float jaw=clamp((-x-.31)*.64,0.,1.)*smoothstep(.46,.59,-p.y);
       p.y-=jaw*.124*sin(clock*2.04);
     }
     float q=max(0.,x-.05);
     float u=smoothstep(0.,4.9,q);if(partID>6.5&&partID<8.5&&partID!=7.25)u*=.23;
     float a=clock*1.45-q*.823;
     float b=clock*1.09-q*.72+.4;
     float y=1.51*sin(a)+.56*sin(.41*q+clock*.47);
     float z=2.52*cos(b)-1.98;
     if(partID>6.5&&partID<7.5){
       p.y+=uv0.x*uv0.x*(.198*sin(4.*uv0.x+clock*2.3+p.z)+.11*sin(clock*3.+p.x*5.));
       p.z+=uv0.x*uv0.x*.21*sin(clock*2.4+p.y*3.);
     }
     if(partID>7.5&&partID<8.5){
       p.y+=uv0.x*.37*cos(clock*2.4+uv0.x*6.);
       p.z+=uv0.x*.22*sin(clock*2.7+uv0.x*7.);
     }
     float h=u*.75;
     p.xy=vec2(x,0.)+turn(-h*.67*cos(a))*vec2(p.x-x,p.y);
     p.x-=h*.42*sin(b)*p.z;
     p.y+=u*y;
     p.z+=u*z;
   }
   return p;
 }
`;
const vert=shared+distort+`
 attribute vec3 pigment;
 attribute float part;
 void main(){
   raw=position;id=part;coord=uv;paint=pigment;
   vec3 q=curvePoint(position,part,uv);
   float e=.005;
   vec3 tx=curvePoint(position+vec3(e,0,0),part,uv)-q;
   vec3 ty=curvePoint(position+vec3(0,e,0),part,uv)-q;
   vec3 tz=curvePoint(position+vec3(0,0,e),part,uv)-q;
   vec3 m=mat3(cross(ty,tz),cross(tz,tx),cross(tx,ty))*normal;
   worldN=normalize(mat3(modelMatrix)*m);
   worldP=(modelMatrix*vec4(q,1.)).xyz;
   eyeV=cameraPosition-worldP;
   gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
 }`;
const noise=`
 float hash(vec2 p){return fract(52.982*sin(dot(p,vec2(31.417,81.736)))*118.127);}
 float grain(vec2 p){
  vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float lumps(vec2 p){return grain(p)*.57+.25*grain(p*2.27)+.12*grain(p*4.67)+.06*grain(p*11.85);}
`;
const frag=shared+noise+`
 // Curved scalloped plates, bevelled along the free edge and grooved at the root.
 vec4 scales(vec2 uv){
    float row=floor(uv.y);
    vec2 q=vec2(uv.x+mod(row,2.)*.5,fract(uv.y)-.5);
    q.x+=.73*q.y*q.y;
    vec2 cell=floor(vec2(q.x,row));
    q.x=fract(q.x);
    float cut=length(vec2(q.x-.11,q.y*1.1));
    float aa=min(.2,fwidth(uv.x)*.68+fwidth(uv.y)*.5);
    float edge=(1.-smoothstep(.022,.065+aa,abs(cut-.798)));
    float recess=1.-smoothstep(.05,.146+aa,abs(cut-.85));
    float striae=sin(cut*66.+grain(uv*6.)*2.)*.035;
    float body=.82+.21*q.x-.36*recess+striae+.18*(hash(cell)-.5);
    return vec4(q.x-.4,q.y,body,edge);
 }
 void main(){
  vec3 v=normalize(eyeV),n=normalize(worldN);
  if(dot(n,v)<0.)n=-n;
  vec3 col=paint;
  vec2 skin=vec2(raw.x+.12*raw.z,raw.y+.38*raw.z);
  float rough=.36,metal=.23,glow=0.,alpha=1.,edge=0.;
  float f=grain(skin*116.);
  if(id>.5&&id<1.5){
    float m=lumps(skin*2.65);
    float h=raw.y;
    float spot=sin(3.87*raw.x+.65*cos(h*5.)+m*3.)*.38+.19*cos(raw.x*7.+raw.z*3.)+.37*h+.68*m;
    float mask=smoothstep(.246,.356,spot);
    col=mix(vec3(1.,.837,.633)*(.9+.19*m),vec3(.935,.016,.003)*(.62+.58*m),mask);
    col*=.83+.15*f+.072*sin(25.*raw.y+grain(skin*9.)*7.);
    col=mix(vec3(.97,.747,.539)*(.88+.16*m),col,smoothstep(-3.52,-3.16,raw.x+.15*m+.32*h));
    float border=-1.9-.39*pow(abs(h+.04),1.58);
    float scaleMix=smoothstep(border-.027,border+.05,raw.x);
    vec4 sc=scales(vec2(37.*coord.x,32.*coord.y));
    col*=mix(1.,sc.z,scaleMix);
    edge=sc.w*scaleMix;
    col+=edge*vec3(.235,.147,.046);
    n=normalize(n+vec3(-sc.x*.28,sc.y*.33,.02)*scaleMix);
    rough=.29;
  }else if(id>1.5&&id<3.5){
    float u=coord.x,w=coord.y;
    float streak=w*(id>2.5?28.:51.)+.23*sin(6.*u+12.*w);
    float rib=pow(.5+.5*cos(streak*6.2832),5.);
    float micro=.52+.48*cos(37.7*streak);
    float rim=smoothstep(.93,1.,u)+smoothstep(.47,.499,abs(w-.5));
    col=mix(col,vec3(1.4,.91,.43),rib*.81+.13*micro);col*=.4+.55*micro+.46*rib;
    col+=rim*.62*vec3(1.,.44,.17);rough=.44;
    alpha=clamp(.74+.15*micro+.28*rib-.41*u+.28*rim,.16,1.);
    glow=.028+rim*.19+rib*.14;
  }else if(id>3.5&&id<4.5){
    metal=.83;rough=.26;
  }else if(id>4.5&&id<5.5){
    glow=.86;rough=.2;
  }else if(id>5.5&&id<6.5){
    vec4 sc=scales(coord*vec2(98.,22.));
    float belly=smoothstep(.56,.725,-sin(6.283185*coord.y));
    float plate=fract(coord.x*88.);
    col=col*sc.z*.75+sc.w*vec3(1.,.46,.047);
    col=mix(col,vec3(.82,.325,.052)*(.6+.7*plate)*smoothstep(0.,.09,plate),belly);
    n=normalize(n+vec3(-sc.x*.4,sc.y*.4,0.)*(1.-belly));
    metal=.68;edge=sc.w;
  }else if(id>6.5&&id<8.5){
    float strands=pow(.5+.5*cos(6.283*coord.y*9.+coord.x*2.),6.);
    metal=.68;col*=.65+strands*.41+.47*coord.x;
    glow=.08+.35*pow(coord.x,4.);
  }else if(id>10.5){
    float v=smoothstep(.0,.22,-raw.y);
    float strength=1.-smoothstep(1.14,1.62,-raw.y);
    vec4 sc=scales(coord*vec2(16.,10.));
    col=mix(col,col*sc.z+.76*sc.w*vec3(1.,.51,.13),strength*v);
    metal=.59;
  }else if(id>8.5){
    rough=.19;metal=.43;
  }
  float micro=f*.09;
  vec3 key=normalize(vec3(-.54,.84,.52)),side=normalize(vec3(.58,.29,-.92));
  float diff=pow(clamp(dot(n,key)*.65+.36,0.,1.),1.54);
  float rim=pow(max(0.,1.-max(.0,dot(n,v))),3.);
  vec3 r=reflect(-v,n);
  float glint=pow(max(.0,dot(r,key)),mix(186.,42.,rough));
  vec3 sky=vec3(.005,.065,.077)+smoothstep(.13,.95,r.y)*vec3(.82,.84,.96);
  sky+=vec3(1.,.56,.22)*pow(max(.0,dot(r,normalize(vec3(-1.,.4,.4)))),14.)*2.8;
  sky+=vec3(.23,1.11,1.31)*pow(max(.0,dot(r,side)),9.)*2.;
  sky+=vec3(1.,.38,.08)*smoothstep(.86,.99,cos(16.*r.y+2.*r.x))*(.32+.61*metal);
  float shineLine=pow(max(0.,sin(2.7*raw.x+clock*1.57+raw.y*1.9)),12.)*.73;
  vec3 diffuse=col*(mix(vec3(.051,.058,.118),vec3(.96,.96,.94),diff)+vec3(.14,.34,.37)*max(0.,dot(n,side)));
  vec3 finalCol=mix(diffuse,col*(.367+.51*diff+sky*1.19),metal);
  finalCol+=sky*(.036+.18*rim)+glint*vec3(1.,.91,.72)*1.25;
  finalCol+=rim*mix(vec3(1.,.395,.103),vec3(.097,.735,.95),smoothstep(-.24,.35,n.y))*(.55+.54*metal);
  finalCol+=col*glow+edge*shineLine*vec3(.66,.405,.19)+col*vec3(.68,.15,.02)*shine;
  if(beast>.5){
    float occ=.81+.19*clamp(.5+raw.y*.9,0.,1.);
    if(id>6.5&&id<7.5)occ*=.7+.7*coord.x;
    if(id>3.5&&id<4.5)occ*=.78+.33*lumps(skin*12.);
    if(id<4.5&&raw.y<.13&&raw.x<-.3)occ*=.62;
    if(id<4.5||id>5.5)finalCol*=occ*vec3(.58,.49,.387);
    if(id>8.5&&id<10.5)finalCol*=.054;
    if(id>3.5&&id<4.5&&raw.y>.06&&raw.x<0.){
      float fleck=grain(raw.xy*128.);
      finalCol*=.84+.21*fleck;
    }
    if(id>5.5&&id<6.5)finalCol+=edge*vec3(.06,.062,.02);
   }else if(id<4.5)finalCol*=id<1.5?.68:.49;gl_FragColor=vec4(finalCol,alpha);
 }`;
function craft(model,uniforms,transparent=false){
 const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms,side:T.DoubleSide,transparent,depthWrite:!transparent});
 mat.forceSinglePass=true;
 const o=new T.Mesh(model.geometry(),mat);o.frustumCulled=false;return o;
}
export { T,R,TAU,V,rgb,mix,sat,smooth,Model,craft,distort,noise };
