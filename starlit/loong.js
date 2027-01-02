import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'

// A constant-distance spine lets the tail follow the turn made by the head.
// Each station stores the position, the up vector and the binormal in world space.
export function loong(root,U){
 const body=group(root),face=new T.TextureLoader().load('LOONG_STILL')
 face.anisotropy=8
 const curve=new T.CatmullRomCurve3([
 [41,-79,-41],[68,-34,-33],[48,-12,-24],[12,-4,-11],[-11,17,1],[-32,22,-2],
 [-57,10,-9],[-44,-12,-29],[-14,-9,-49],[28,18,-42],[56,12,-21],[51,-9,5],
 [19,-21,18],[-17,-16,12],[-37,6,0],[-26,29,-13],[3,36,-26],[30,25,-32],
 [34,2,-41],[14,-7,-38],[-14,4,-36],[-10,20,-30],[8,21,-26],[2,15,-23],[0,14,-22]
 ].map(p=>V(...p)),false,'catmullrom',.48)
 curve.arcLengthDivisions=1400
 const total=curve.getLength(),length=173,N=258
 const data=new Float32Array(N*12)
 const bones=new T.DataTexture(data,N,3,T.RGBAFormat,T.FloatType)
 bones.needsUpdate=true
 const u={...U,bones:{value:bones},map:{value:face},pos:{value:0},exit:{value:0}}
 const skin=`
 uniform sampler2D bones;uniform float t,pos,exit;
 vec3 get(float s,int n){
   float j=clamp(s*256.,0.,256.);
   return mix(texelFetch(bones,ivec2(int(j),n),0).xyz,texelFetch(bones,ivec2(int(j)+1,n),0).xyz,fract(j));
 }
 float show(float s){return smoothstep(-.074,.052,pos-s)*(1.-smoothstep(-.1,.08,exit-s));}
 float radius(float s){
   return (3.57+.64*sin(3.14159*s))*(1.-.95*pow(s,2.89))*(.28+.72*smoothstep(.077,.173,s));
 }
 vec3 spine(float s,float y,float z){return get(s,0)+get(s,1)*y+get(s,2)*z;}
 vec3 skull(float x,float y,float z){
   vec3 up=get(.018,1),side=get(.018,2);
   return get(.0,0)+normalize(cross(up,side))*x+up*y+side*z;
 }`
 function grid(nx,ny,vertex,frag,order){
   const g=new T.PlaneGeometry(1,1,nx,ny)
   const obj=put(body,new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:true,
    vertexShader:skin+`varying vec2 st;varying vec3 at;varying float fade;void main(){
      st=uv;`+vertex+`
      gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
    }`,fragmentShader:n2+`uniform sampler2D map;uniform float t;
      varying vec2 st;varying vec3 at;varying float fade;void main(){if(fade<.015)discard;`+frag+'}'})))
   obj.frustumCulled=false;obj.renderOrder=order
 }
 // Overlapping scalloped scales, gilded ridges and warm plated underside.
 grid(260,48,`
   float s=.087+.913*uv.x;
   float a=uv.y*6.283185;
   float r=radius(s);
   at=spine(s,cos(a)*r,sin(a)*r);
   fade=show(s);
 `,`
   float bottom=smoothstep(.19,.33,-cos(st.y*6.283185)-.43);
   vec2 tiles=st*vec2(84.,19.);
   float lat=fract(tiles.y)-.5;
   float edge=fract(tiles.x+.5*floor(tiles.y)+1.42*lat*lat);
   float shine=pow(edge,9.);
   float seed=hash(floor(tiles));
   vec3 base=mix(vec3(.003,.054,.064),vec3(.009,.184,.176),edge*.56+seed*.44);
   vec3 jade=base+vec3(1.04,.52,.092)*shine*(.27+.73*seed);
   vec3 gold=vec3(.64,.324,.087)*(.47+.49*fract(tiles.x*.72))+
         vec3(1.44,.96,.26)*pow(fract(tiles.x*.72),10.);
   vec3 n=normalize(cross(dFdx(at),dFdy(at)));
   float rim=pow(1.-abs(n.z),2.63);
   float wave=.56+.44*cos(34.*st.x-3.3*t+st.y*6.);
   vec3 c=mix(jade,gold,bottom)*(.54+.54*abs(n.z)+.33*wave);
   c+=vec3(1.29,.51,.092)*(rim*.57+shine*wave*.41+pow(st.x,8.));
   gl_FragColor=vec4(c,fade);
 `,33)
 // A tapered central skull fills the space between both cheeks when the dragon banks.
 grid(40,26,`
   float x=uv.x*18.9+.3;
   float a=uv.y*6.283185;
   float w=smoothstep(.0,.12,uv.x)*(.58+.42*smoothstep(.21,.62,uv.x));
   float y=w*3.45*cos(a)+.77;
   float z=w*3.41*sin(a);
   at=mix(skull(x,y,z),spine(x/173.,y,z),smoothstep(7.,16.,x));
   fade=show(.015);
 `,`
   float jaw=smoothstep(.08,.32,-cos(st.y*6.283185));
   float pattern=fract(19.*st.x+.43*cos(51.*st.y));
   vec3 gold=vec3(.76,.419,.153),green=vec3(.013,.112,.096);
   vec3 col=mix(green,gold,jaw)+gold*pow(pattern,7.)*.64;
   col+=vec3(1.4,.91,.28)*pow(1.-st.x,4.)*.57;
   gl_FragColor=vec4(col,fade);
 `,35)
 // Opposite cheek reliefs rotate with the skull, while the mane follows the neck.
 for(const cheek of [-1,1])grid(87,44,`
   float y=(.53-1.+uv.y)*19.9;
   float x=uv.x*39.8;
   float relief=4.*sqrt(max(0.,1.-pow(abs(uv.x-.33)*2.25,2.)-pow(abs(y)*.135,2.)));
   float side=${cheek}.;
   float localZ=(relief+.45+2.77*smoothstep(.27,.49,uv.x))*side;
   at=mix(skull(x,y,localZ),spine(x/173.,y,localZ),smoothstep(.207,.52,uv.x));
   at+=get(.0,1)*sin(t*4.4-uv.x*7.+st.y*8.)*.54*smoothstep(.52,.99,uv.x);
   float toward=dot(get(.035,2),normalize(cameraPosition-get(.03,0)))*side;
   fade=show(.015)*smoothstep(-.32,.03,toward);
 `,`
   vec4 c=texture2D(map,st);
   float a=c.a*fade*(1.-smoothstep(.64,.96,st.x)*smoothstep(.18,.35,.77-st.y));
   if(a<.06)discard;
   vec3 v=pow(c.rgb,vec3(2.07))*.87;
   v+=vec3(1.61,.78,.147)*pow(c.r,7.)*(.29+.31*ns(st*75.+t*.52));
   v+=vec3(2.1,.83,.045)*exp(-length((st-vec2(.26,.616))*vec2(1.,.5))*95.);
   gl_FragColor=vec4(v,a);
 `,39)
 // Swept dorsal streamers, fine barbels, a trailing tail fan and flying embers.
 let pts=[],feat=[],salt=[]
 function strand(s,q,n,kind,width){
  for(let i=0;i<n;i++){
   pts.push(s,q,i/n);feat.push(kind,width,R());salt.push(R(),R(),R())
  }
 }
 for(let i=0;i<630;i++)strand(rand(.065,.956),rand(-1,1),40,0,rand(.36,1.21))
 for(let i=0;i<113;i++)strand(rand(.091,.175),rand(-1,1),60,0,rand(.93,1.37))
 for(let i=0;i<193;i++)strand(rand(.86,.97),rand(-1,1),49,1,R())
 for(let side of [-1,1])for(let j=0;j<6;j++)strand(rand(.02,.032),side,371,2,j/6.)
 for(let i=0;i<40620;i++)strand(R(),R(),1,3,R())
 const trail=dots(body,u,{position:[pts],feature:[feat],salt:[salt]},skin+`
   uniform vec2 res;attribute vec3 feature,salt;varying vec3 col;
   void main(){
    float s=position.x,h=position.z,k=position.y,kind=feature.x,w=feature.y;
    float r=radius(s);
    float a=s*43.-t*5.;
    float fade=show(s);
    float size=2.15;
    vec3 p;
    if(kind<1.5){
      float f=kind<.5?1.:2.;
      float crest=r*(1.-k*k*.53)+w*(1.19+sin(4.93*h+a)*.57)*4.1*h;
      float y=kind<.5?crest:4.4*k*sin(3.14*h)+1.53*cos(a+6.*h);
      float along=s+min(1.-s,.083*f)*h;
      p=spine(along,y,(r+2.*h)*k);
      if(kind>.5)p+=normalize(get(.995,0)-get(.96,0))*h*(8.+w*8.);
      fade*=(1.-smoothstep(.39,1.,h))*(.34+.33*w);
    }else if(kind<2.5){
      p=skull(2.9-(20.+3.4*k)*h,.68-(7.4-3.9*k)*h+(1.04+1.93*h)*sin(9.1*h-t*2.42+1.11*k)+.19*w,2.1*k+3.1*h*k);
      fade*=1.-h*.88;
      size=1.47;
    }else{
      float theta=k*6.283185,d=fract(t*.47+salt.z);
      float m=r+9.3*d*d*salt.x;
      p=spine(s,m*sin(theta)-10.*d*d,m*cos(theta));
      float suck=smoothstep(69.1,71.7,t)*smoothstep(.0,.5,s+.2);
      vec3 holePos=vec3(0.,14.,-22.);
      vec3 rel=p-holePos;
      float sw=suck*3.8;
      rel.xy=mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*rel.xy;
      p=mix(p,holePos+rel*.22,suck*.85);
      fade*=(1.-d)*pow(w,2.)*.94*smoothstep(.043,.18,s);
      size=1.12+3.2*salt.y;
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=max(1.,size*res.y/920.);
    col=mix(vec3(1.42,.432,.041),vec3(2.1,1.33,.47),salt.x)*fade*(.64+.36*sin(t*17.+salt.z*29.));
   }`,glow,{depthTest:false})
 trail.renderOrder=43
 // Light collected from the spectators winds up to the first visible coils.
 const P=[],A=[]
 for(let i=0;i<20150;i++){P.push(R(),R(),R());A.push(R(),R(),R())}
 const whirl=dots(root,u,{position:[P],salt:[A]},skin+`
   uniform vec2 res;attribute vec3 salt;varying vec3 col;
   void main(){
    float a=smoothstep(61.8+position.z*2.6,65.2+salt.y*2.7,t);
    float k=position.x*6.283185;
    float r=(1.-a)*(13.+salt.z*53.);
    vec3 p=vec3(r*cos(k+a*5.6),-36.+salt.x*14.+24.*a,r*sin(k+a*5.6));
    p=mix(p,spine(position.y*.41,4.*sin(k),3.*cos(k)),a*a);
    p+=(salt-.5)*a*6.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    float flick=.55+.45*cos(t*12.+salt.z*58.);
    col=vec3(1.74,.71,.12)*flick*smoothstep(.0,.36,a)*(1.-smoothstep(.61,1.,a))*(1.-smoothstep(64.58,65.98,t));
    gl_PointSize=max(1.,(1.3+salt.y*4.)*res.y/900.);
   }`,glow)
 whirl.renderOrder=75
 const path=[]
 for(let i=0;i<1810;i++)path.push(i?R():0,R(),R())
 const orb=dots(root,u,{position:[path]},skin+`
   uniform vec2 res;varying vec3 col;
   void main(){
    float k=smoothstep(68.5,70.1,t);
    vec3 p=mix(skull(-15.,2.+sin(t*3.)*3.,0.),vec3(0.,14.,-22.),k);
    float delay=position.x;
    float age=t-.48*delay;
    float lift=smoothstep(61.48,62.97,age);
    vec3 point=vec3(15.72+31.*smoothstep(61.84,63.53,age),-31.22+22.*lift+2.14*sin(lift*4.7),0.);
    point.xy+=(position.yz-.5)*2.33*delay;
    p=mix(point,p,smoothstep(63.18,63.82,t));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    float head=1.-step(.00001,delay);
    float heat=exp(-abs(t-62.15)*8.)+.85*exp(-pow((t-69.85)*1.8,2.));
    float vanish=1.-smoothstep(70.1,71.2,t);
    gl_PointSize=res.y*mix(.0014+.0021*position.y,.048+heat*.085,head);
    col=vec3(2.8,1.57,.32)*smoothstep(60.81,61.67,age)*vanish*mix((1.-delay)*.35*(1.-smoothstep(62.96,63.75,t)),1.+heat,head);
   }`,glow,{depthTest:false})
 orb.renderOrder=104
 // Golden Black-Hole Gargantua Accretion Vortex & Relativistic Wormhole Traversal (t = 68.8 .. 74.1s)
 const vPos=[],vSeed=[]
 for(let i=0;i<28000;i++){
   const isTunnel=i>=18000?1:0
   vPos.push(R(),R(),isTunnel)
   vSeed.push(R(),R(),R())
 }
 const vortex=dots(root,U,{position:[vPos],seed:[vSeed]},`
   uniform vec2 res;uniform float t;attribute vec3 seed;varying vec3 col;
   void main(){
    float isTun=position.z;
    float form=smoothstep(68.8,70.65,t);
    float warp=smoothstep(70.95,72.85,t);
    float burst=smoothstep(72.85,73.95,t);
    vec3 center=vec3(0.,14.,-22.);
    vec3 p;
    float alpha=0.,sz=2.;
    vec3 hue=vec3(1.85,.92,.18);
    if(isTun<.5){
      // Tilted Gargantua golden accretion disk + gravitationally lensed Einstein arch!
      float radN=pow(position.x,.72);
      float baseR=9.5+radN*56.;
      float speed=(1.6+4.2*(1.-radN))*(1.+1.9*warp);
      float ang=position.y*6.283185+t*speed;
      float pullR=baseR*(1.-.42*smoothstep(69.8,72.0,t)*(1.-radN*.4))+(burst*125.*(.3+radN));
      bool arch=seed.z>.72;
      vec3 local;
      if(arch){
        float sr=10.2+radN*22.+burst*95.;
        float bendSign=seed.y>.5?1.:-1.;
        local=vec3(cos(ang)*sr,bendSign*(abs(sin(ang))*sr*.94+2.5),sin(ang)*sr*.35);
      }else{
        float tilt=.29;
        float thick=(seed.y-.5)*(.8+radN*5.2);
        vec3 disk=vec3(cos(ang)*pullR,thick,sin(ang)*pullR);
        local=vec3(disk.x,disk.y*cos(tilt)-disk.z*sin(tilt),disk.y*sin(tilt)+disk.z*cos(tilt));
      }
      float roll=.19*sin(t*.7)+.45*warp;
      local.xy=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*local.xy;
      p=center+local;
      p.z+=warp*warp*68.*(1.-radN*.5);
      float hot=exp(-radN*3.6);
      hue=mix(vec3(1.55,.48,.05),vec3(2.6,1.98,.96),hot*.75+seed.x*.25);
      float flick=.68+.32*sin(t*18.+seed.y*91.);
      alpha=form*(1.-smoothstep(73.15,74.05,t))*(.38+.85*hot)*flick;
      sz=1.35+3.4*seed.x+2.4*hot+2.2*warp;
    }else{
      // Hyperspace golden wormhole tunnel star-streaks rushing straight past the camera lens!
      float ang=position.y*6.283185+warp*1.8*(seed.z-.5);
      float zFlow=fract(position.x+(t-70.9)*(.62+1.25*warp));
      float rRing=10.+pow(seed.x,.55)*54.*(1.+.45*zFlow);
      float zPos=mix(-155.,118.,zFlow);
      p=vec3(cos(ang)*rRing,14.*(1.-zFlow*.75)+sin(ang)*rRing,zPos);
      p.xy+=burst*vec2(cos(ang),sin(ang))*70.;
      float near=smoothstep(-155.,20.,zPos)*(1.-smoothstep(95.,120.,zPos));
      hue=mix(vec3(1.68,.72,.10),vec3(2.65,2.15,1.25),seed.y);
      alpha=smoothstep(71.0,71.75,t)*(1.-smoothstep(73.0,73.75,t))*near*(.55+.75*seed.z);
      sz=1.8+4.8*seed.z+4.2*warp*zFlow;
    }
    vec4 vp=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*vp;
    float distScale=clamp(120./max(6.,-vp.z),.45,4.2);
    gl_PointSize=clamp(sz*distScale*res.y/960.,1.,42.);
    col=hue*alpha;
   }`,glow,{depthTest:false})
 vortex.renderOrder=106
 return t=>{
  orb.visible=t>60.8&&t<71.5
  body.visible=t>62.1&&t<72.6;whirl.visible=t>=62.08&&t<68
  vortex.visible=t>=68.75&&t<74.15
  if(!body.visible)return
  const head=total*clamp((t-62.78)/9.25)
  u.pos.value=(head-33)/length
  u.exit.value=-.13+1.36*S(69.85,72.4,t)
  const arr=[]
  for(let i=0;i<=N;i++){
    let x=head-length*i/256
    let p=x>0?curve.getPointAt(x/total):V(41,-79+x,-41)
    p.y+=1.32*sin(.083*x-2.1*t);p.z+=3.2*cos(.059*x+t)
    arr.push(p)
  }
  for(let i=0;i<N;i++){
    let p=arr[i],tangent=arr[i+1].clone().sub(p).normalize()
    // Bank into each dive before yawing, to prevent the mane snapping at the apex.
    let side=tangent.clone().cross(V(.0,1,-.27)).normalize()
    let up=side.clone().cross(tangent)
    for(let [k,v] of [p,up,side].entries())v.toArray(data,4*(i+N*k))
  }
  bones.needsUpdate=true
 }
}
