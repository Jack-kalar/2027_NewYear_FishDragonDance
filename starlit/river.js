import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'
export {riverScene}
function riverScene(world,U,old){
 let state=6326
 const R=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*R()
 const root=group(world),quay=new T.TextureLoader().load('QUAY_ASSET')
 const houses=new T.TextureLoader().load('BANK_ASSET')
 houses.colorSpace=quay.colorSpace=T.SRGBColorSpace;houses.anisotropy=8;quay.anisotropy=6
 houses.wrapS=T.RepeatWrapping
 const wet=-6.04
 const opacity={value:0},shutter={value:new T.Matrix4()}
 const vtx=`varying vec2 st;varying vec3 pt;varying float dim;
 attribute float wash;
 void main(){pt=position;st=uv;dim=wash;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
 function sheet(shape,map,kind,order){
   let g=new T.BufferGeometry();attr(g,'position',shape.p);attr(g,'uv',shape.uv,2);attr(g,'wash',shape.w,1);g.setIndex(shape.ix)
   let m=new T.ShaderMaterial({uniforms:{...U,map:{value:map},opacity,shutter},defines:{STYLE:kind},side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,vertexShader:vtx,fragmentShader:n2+`
   uniform sampler2D map;uniform float opacity,t,chill;
   uniform vec2 res;
   uniform mat4 shutter;
   varying vec2 st;varying vec3 pt;varying float dim;
   void main(){
    // Integrate the texture across a short exposure using the preceding camera pose.
    vec4 prev=shutter*vec4(pt,1.);
    vec2 pixels=(prev.xy/max(prev.w,.04)*.5+.5)*res-gl_FragCoord.xy;
    vec2 dx=dFdx(st),dy=dFdy(st);
    vec2 smear=(pixels.x*dx+pixels.y*dy)*min(1.,12./max(1.,length(pixels)));
    vec3 c=texture2D(map,st).rgb;
    if(dot(pixels,pixels)>.56){
      c+=textureGrad(map,st+.4*smear,dx,dy).rgb+textureGrad(map,st-.4*smear,dx,dy).rgb;
      c+=textureGrad(map,st+.2*smear,dx,dy).rgb+textureGrad(map,st-.2*smear,dx,dy).rgb;
      c*=.2;
    }
    float d=length(pt-cameraPosition);
    float alpha=opacity;
    #if STYLE==0 || STYLE==2
     float sky=smoothstep(.351,.426,st.y)*(1.-smoothstep(.007,.023,c.r+1.1*c.g));
     alpha*=(1.-sky)*(1.-smoothstep(.501,.574,st.y));
     #if STYLE==0
      alpha*=1.-smoothstep(.149,.183,abs(st.x-.5));
     #else
      alpha*=smoothstep(160.6,171.,-pt.z)*(1.-smoothstep(287.,304.,-pt.z));
     #endif
    #elif STYLE==1
     alpha*=1.-smoothstep(.36,.451,st.y);
     alpha*=smoothstep(.007,.027,c.r+c.g+c.b)+.06;
     alpha*=(1.-smoothstep(132.,159.,-pt.z))*smoothstep(39.,51.,-pt.z);
     alpha=clamp(alpha,0.,1.);
    #elif STYLE==4
     alpha*=1.-smoothstep(.571,.68,st.y);
     if(st.y>.49)alpha*=smoothstep(.013,.046,c.r+c.g+c.b);
     alpha*=1.-smoothstep(159.,181.,-pt.z);
    #endif
    float torch=.91+.055*sin(t*4.+pt.x*2.+pt.z)+.094*ns(st*197.+t*.67);
    c*=.59*torch*dim;
    #if STYLE==0
     c*=.92;
    #endif
    float haze=.12+.76*smoothstep(46.,259.,d);
    c+=vec3(.001,.004,.012)*haze+vec3(.002,.009,.036)*chill*(.33+ns(pt.xz*.068));
    c+=vec3(.002,.004,.009)*smoothstep(69.,253.,d);
    gl_FragColor=vec4(c,alpha);
   }`})
   let mesh=put(root,new T.Mesh(g,m));mesh.renderOrder=order;mesh.frustumCulled=false
 }
 function grid(na,nb,fn){
  let p=[],uv=[],w=[],ix=[]
  for(let j=0;j<=nb;j++)for(let i=0;i<=na;i++){
   let [x,y,z,s,f,light=1]=fn(i/na,j/nb);p.push(x,y,z);uv.push(s/1672,1.-f/941);w.push(light)
   let k=j*(na+1)+i
   if(i&&j)ix.push(k-na-2,k-na-1,k,k,k-1,k-na-2)
  }
  return {p,uv,w,ix}
 }
 // Perspective-correct texture coordinates keep the distant river and banks continuous.
 const zero=98,F=1690,H=10.65,half=30.5,last=304
 const waterline=569
 const start=zero+F*half/824
 sheet(grid(1,1,(a,b)=>[(a-.5)*420,wet+b*95,-last,836+(a-.5)*420*F/(last-zero),waterline+(H-b*95)*F/(last-zero),.92]),quay,0,-66)
 for(let side of [-1,1]){
  const downstream=grid(165,36,(a,b)=>{
    let z=lerp(start,last,a),d=z-zero,dy=lerp(0,38,b)
    return [side*half,wet+dy,-z,836+side*half*F/d,waterline+(H-dy)*F/d,.99]
  })
  sheet(downstream,quay,2,-61)
  // Behind the projecting balconies a distant tier of roof ridges breaks the skyline.
  const skyline=grid(144,9,(a,b)=>{
    let z=lerp(39,159,a)
    let x=side*(23+S(52,163,z)*11)
    return [x,wet+5.4+b*11.8,-z,836+side*lerp(727,106,a),604-b*159,.79]
  })
  sheet(skyline,old,1,-62)
  // Quay, promenade, two storeys, awnings, ridge and an uneven roofline.
  const cross=[[0,661,0],[1.42,590,0],[1.87,566,0],[1.87,565,1.02],[3.5,495,1.02],[3.56,489,.37],[4.21,467,1.12],[5.82,392,1.12],[5.96,382,.25],[6.91,316,1.45],[7.88,245,2.03]]
  let rows=grid(463,cross.length-1,(a,b)=>{
    let z=lerp(29,182,a),width=16.2+14.3*S(52,167,z)
    let [h,v,out]=cross[Math.round(b*(cross.length-1))]
    let level=S(1.86,4.,h)
    let shift=.13*cos(z*.47)+.39*sin(z*.224+side)
    let x=side*(width+out+shift*level)
    let y=wet+h*(1.+.055*sin(z*.571)-.063*cos(z*.187+side))+.026
    return [x,y,-z,1672*(side*(z/52.8+.19*side)),v/778*941,.74+.19*sin(z*.52+side)]
  })
  sheet(rows,houses,4,-60)
 }
 // Survey points along the photographed arch intrados and the road crest.
 const arches=[[550,613,692],[623,673,685],[684,773,673],[790,908,661],[923,1011,673],[1024,1075,684],[1088,1150,691]]
 const deck=x=>650.4+36.1*(1-exp(-(((x-846)/225)**2)))
 const arch=x=>{
   for(let [a,b,h] of arches)if(a<x&&x<b)return 714.5-(714.5-h)*sqrt(1-((x-a)*2/(b-a)-1)**2)
   return 715
 }
 const X=x=>1.2873+(x-850.16)*(47/1072.5),Y=y=>6.2957-(y-434.24)*(47/1072.5),Z=-56.5
 sheet(grid(740,1,(a,b)=>{
  let x=491+723*a,y=lerp(arch(x),deck(x),b)
  return [X(x),Y(y),Z,x,y]
 }),old,3,-48)
 const stone=[],pig=[],tri=[]
 function face(a,b,c,d,color){
   let k=stone.length/3;tri.push(k,k+1,k+2,k+2,k+3,k)
   for(let p of [a,b,c,d]){stone.push(...p);pig.push(...color)}
 }
 function block(x,y,z,w,h,d,c){
   let a=x-w,b=x+w,f=z+d,g=z-d
   face([a,y,f],[a,y+h,f],[b,y+h,f],[b,y,f],c)
   face([a,y+h,g],[a,y+h,f],[b,y+h,f],[b,y+h,g],c.map(v=>v*1.92))
   for(let i of [a,b])face([i,y,f],[i,y+h,f],[i,y+h,g],[i,y,g],c.map(v=>v*.62))
 }
 const lamp=[],tones=[],radii=[]
 const dot=(x,y,z,w,tint)=>{lamp.push(x,y,z);tones.push(...tint);radii.push(w,R()*tau)}
 const amber=[1.5,.49,.074],pearl=[2.12,1.2,.52],brass=[.11,.043,.014]
 // Timber hulls, lattice windows, tiled awnings and hanging lamps.
 const boats=[[.41,-88,.77,-.17],[-6.53,-135,.87,.15],[7.68,-169,.84,-.12],[-3.04,-213,.68,-.1]]
 for(let [x,z,s] of boats){
   const wood=[.024,.009,.005],tile=[.019,.015,.019],gold=[.52,.148,.018]
   function beam(i,h,j,a,b,d,c){block(x+i*s,wet+h*s,z+j*s,a*s,b*s,d*s,c)}
   function local(i,h,j){return [x+i*s,wet+h*s,z+j*s]}
   for(let seg=-16;seg<16;seg++){
     let row=k=>{
       let p=k/16,w=1.26-.88*p**6,y=.56+.49*p**6
       return [local(-w,y,4.6*p),local(w,y,4.6*p),local(w*.72,0,4.46*p),local(-w*.72,0,4.46*p)]
     }
     let a=row(seg),b=row(seg+1)
     for(let i of [0,1,3])face(a[i],b[i],b[(i+1)%4],a[(i+1)%4],i?wood:[.079,.032,.009])
     if(seg===15)face(...b,wood)
     if(seg%2===0)for(let p of a.slice(0,2))dot(...p,3.4,amber)
   }
   beam(0,.58,0,.98,1.42,2.66,wood)
   for(let side of [-1,1]){
     for(let j=0;j<6;j++){
       let u=(j-2.5)*.85
       beam(side,.94,u,.012,.84,.354,[.53+R()*.49,.16,.024])
       beam(side*1.03,1.48,u,.017,.047,.354,wood)
       beam(side*1.03,.94,u,.017,.84,.022,wood)
     }
     for(let i=0;i<12;i++){
       let edge=(k,j)=>local(side*k*.1,2.49-.51*(k/12)**.78,j*3.08)
       face(edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1),i%2?tile:[.041,.028,.021])
     }
     beam(side*1.2,1.94,0,.04,.064,3.13,gold)
     for(let j of [-2.6,0,2.6]){
       beam(side*1.17,1.65,j,.092,.29,.113,[1.33,.047,.005])
       dot(...local(side*1.17,1.78,j+.12),18.4,[1.86,.198,.009])
       dot(...local(side*1.17,1.79,j+.13),4.8,pearl)
     }
   }
   for(let u of [-.59,0,.59]){
     beam(u,.97,2.67,.218,.81,.019,[.583,.17,.032])
     beam(u,1.44,2.7,.218,.054,.025,wood)
     beam(u,.97,2.7,.019,.81,.025,wood)
   }
   beam(0,2.46,0,.069,.067,3.15,brass)
   for(let side of [-1,1]){
     beam(side*.93,.69,3.13,.033,.32,.62,wood)
     beam(side*.93,.98,3.1,.033,.054,.65,gold)
     beam(side*1.2,2.02,.0,.064,.046,3.23,brass)
     for(let j of [-2.3,-.9,.9,2.3])beam(side*.85,2.09,j,.016,.031,.11,[.38,.109,.012])
   }
   beam(0,.81,3.73,.78,.063,.048,brass)
   beam(0,.57,3.93,.69,.038,.064,wood)
   for(let i=-12;i<=12;i++)dot(...local(i/10,2.5-.51*(abs(i)/12)**.78,3.12),2.53,amber)
 }
 for(let x=491;x<1214;x++){
   let y=Y(deck(x)),u=X(x),v=X(x+1),v2=Y(deck(x+1)),a=Y(arch(x)),b=Y(arch(x+1))
   face([u,y,Z],[v,v2,Z],[v,v2,Z-3],[u,y,Z-3],[.083,.052,.036])
   face([u,a,Z],[v,b,Z],[v,b,Z-3],[u,a,Z-3],[.018,.009,.006])
   face([u,y,Z-3],[v,v2,Z-3],[v,b,Z-3],[u,a,Z-3],[.038,.019,.009])
   for(let dz of [.08,2.92]){
    face([u,y+.42,Z-dz],[v,v2+.42,Z-dz],[v,v2+.49,Z-dz],[u,y+.49,Z-dz],brass)
    if(x%7===0)dot(u,y+.51,Z-dz,2.4,amber)
    if(x%14===0)block(u,y-.026,Z-dz,.056,.625,.061,brass)
   }
   if(x%3===0)dot(u,a+.022,Z+.012,1.76,pearl)
   if(x%63===30)for(let dz of [.14,2.82]){
     let f=Z-dz
     block(u,y,f,.034,1.12,.034,[.021,.011,.005])
     block(u,y+1.12,f,.135,.216,.144,[1.05,.062,.006])
     block(u,y+1.338,f,.146,.055,.156,brass)
     dot(u,y+1.22,f+.165,27,[1.64,.16,.019]);dot(u,y+1.22,f+.177,6,pearl)
   }
 }
 for(let s of [1,-1])for(let i=0;i<236;i++){
   let z=rand(36,194),x=s*(16.02+S(52,167,z)*14.25)
   dot(x,wet+rand(.5,2.74),-z,rand(1.3,4.42),i%4?amber:[1.51,.057,.009])
 }
 const boatMotion=`uniform float t;
 vec3 afloat(vec3 p){
   `+boats.map(([x,z,s,v])=>`if(abs(p.z - ${z.toFixed(3)})<4.65 && abs(p.x - ${x.toFixed(3)})<1.45){
      p.z+=${v.toFixed(3)}*(t-18.);p.y+=.021*sin(t*2.74+p.x);}`).join('\n')+`
   return p;
 }`
 const g=new T.BufferGeometry();attr(g,'position',stone);attr(g,'pigment',pig);g.setIndex(tri)
 const span=put(root,new T.Mesh(g,new T.ShaderMaterial({
  uniforms:{...U,opacity},side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  vertexShader:boatMotion+`attribute vec3 pigment;varying vec3 colorV,w;
  void main(){colorV=pigment;w=afloat(position);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:n2+`uniform float opacity;varying vec3 colorV,w;
  void main(){float grout=step(.06,fract(w.x*2.74))*step(.05,fract(w.z*3.5));
    gl_FragColor=vec4(colorV*(.58+.25*grout+.52*ns(w.xz*65.)),opacity);}`
 })));span.renderOrder=-49
 const lamps=dots(root,{...U,opacity},{position:[lamp],tint:[tones],size:[radii,2]},boatMotion+`
  uniform vec2 res;uniform float opacity;attribute vec2 size;attribute vec3 tint;varying vec3 col;
  void main(){vec4 view=modelViewMatrix*vec4(afloat(position),1.);
   gl_Position=projectionMatrix*view;
   col=tint*opacity*(.71+.18*cos(4.*t+size.y));gl_PointSize=max(1.,size.x*(res.y/900.)*clamp(44./max(.01,-view.z),.46,5.));}`,glow)
 lamps.renderOrder=-46
 // Short wind waves break up the vertical gold reflections. Local highlights follow shell cues.
 const geo=new T.PlaneGeometry(120,287.5)
 let river=put(root,new T.Mesh(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{...U,opacity,city:{value:quay},bank:{value:houses}},
  vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:n2+`
  varying vec3 w;uniform float opacity,chill,t;uniform sampler2D city,bank;
  void main(){
    vec2 p=w.xz;vec3 r=w-cameraPosition;float depth=-r.z;
    float z=-w.z;
    float a=ns(p*vec2(.76,3.44)+vec2(-.43,.81)*t);
    float b=ns(p*vec2(2.11,9.81)+vec2(.31,1.33)*t+2.57*a);
    float c=ns(p*vec2(5.69,27.13)-vec2(.18,2.14)*t);
    float l=.53*b+.32*c+.15*a;
    float k=smoothstep(52.,167.,z);
    float halfWidth=mix(16.2,30.5,k);
    float shore=abs(p.x)/halfWidth;
    float v=max(67.,z-98.);
    float u=1690.*p.x/v;
    float y=569.+10.65*1690./v;
    vec2 uv=vec2(.5+u/1672.,1.-y/941.);
    float far=smoothstep(140.,254.,z);
    float lobe=smoothstep(.518,.906,l);
    float mist=smoothstep(221.,302.,z);
    float fore=1.-smoothstep(114.,275.,z);
    uv+=vec2(.033,.013)*(l-.5)*(1.-smoothstep(211.,304.,z));
    vec3 col=texture2D(city,uv,-.74).rgb*(.316+.173*far)*mix(.67+.61*b,1.,mist);
    float hit=clamp((sign(r.x)*halfWidth-cameraPosition.x)/r.x,1.,17.);
    float hitZ=depth*hit-cameraPosition.z;
    float height=(hit-1.)*(cameraPosition.y-w.y);
    float a1=height+(.28+height*.53)*(b-.49)+2.4*(l-.5);
    vec2 m=vec2(sign(r.x)*hitZ/52.8+.19+(a-.5)*.032,.15+a1*.064);
    vec3 twin=texture2D(bank,m,-.51).rgb;
    float ref=smoothstep(.14,.93,shore);
    float shine=pow(max(.0,l-.18),5.)*(.07+ref*2.12);
    vec3 surface=vec3(.001,.004,.011)*(.61+l)+
       vec3(1.,.336,.042)*shine*(1.25+.81*sin(2.43*p.x+1.9*a+.29*t));
    surface+=twin*(.126+lobe*.45)*(1.-smoothstep(3.,10.,height))*(1.-smoothstep(91.,258.,hitZ));
    surface+=vec3(1.,.293,.076)*pow(max(0.,cos(p.x*1.04+a*1.1)),7.)*pow(l,7.)*ref*2.11;
    col=mix(col,surface,fore);
    col+=vec3(.001,.004,.012)*far+vec3(.002,.004,.009)*mist;
    float under=smoothstep(-57.,-48.,p.y);
    float arc=pow(abs(cos((p.x-.72+.8*(l-.5))*.736)),12.);
    col+=vec3(1.,.37,.116)*arc*pow(l,6.)*3.27*under;
    col+=mix(vec3(.04,.24,.89)*pow(l,5.)*.13,vec3(.002,.009,.036)*(.33+ns(p*.068)),mist)*chill;
    float falls=smoothstep(23.,26.3,t);
    vec3 rbow=.5+.5*cos(vec3(1.,3.,5.)+p.x*.43+(l-.5)*3.);
    col+=falls*rbow*pow(l,6.)*.26*(1.-smoothstep(220.,304.,z));
    ${boats.map(([x,z,s,v])=>`{
      vec2 q=(p-vec2(${x},${z.toFixed(1)}+${v}*(t-18.)))/${s};
      float d=length(q*vec2(.94,.22));
      float wave=abs(abs(q.x)-1.11-.25*abs(q.y));
      float wake=(1.-smoothstep(.0,.45,wave))*(1.-smoothstep(2.,11.,abs(q.y)));
      col*=.34+.66*smoothstep(.81,1.86,d);
      col+=vec3(.083,.127,.148)*wake*l*l;
      float offset=abs(q.x+q.y*r.x/depth+1.91*(b-.5));
      float lamp=(1.-smoothstep(.6,1.96,offset))*smoothstep(-2.,4.,q.y)*(1.-smoothstep(4.,18.,q.y));
      col+=vec3(1.,.265,.039)*lamp*(.028+pow(l,5.)*2.91);
    }`).join('\n')}
    gl_FragColor=vec4(col,opacity*(1.-smoothstep(halfWidth-.18,halfWidth+.08,abs(p.x))));
  }`
 })),0,wet,-160.25)
 river.rotation.x=-PI*.5;river.renderOrder=-64
 return (t,eye)=>{
  opacity.value=S(11.91,14.27,t);root.visible=t>11.91
  if(root.visible){
    eye.updateMatrixWorld()
    shutter.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  }
 }
}
