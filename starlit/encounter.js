import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'

// Longitude runs from the barbels to the trailing edge. The core follows measured
// dorsal and ventral contours. The fin membranes articulate outside this envelope.
export function encounter(root,U){
 const groupFish=group(root),image=new T.TextureLoader().load('KOI_STILL')
 image.anisotropy=8
 const u={...U,image:{value:image},head:{value:V()},pose:{value:V()},split:{value:0}}
 const common=n2+`
  uniform float t,split;uniform vec3 head,pose;uniform sampler2D image;
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  vec3 swim(vec3 p){
    float s=p.x;
    float phase=t*4.25-s*7.4;
    float fin=smoothstep(.042,.153,abs(p.y));
    float wave=(.27+.73*smoothstep(.2,.91,s));
    float rear=smoothstep(.62,.91,s);
    float beat=sin(phase);
    p.z+=s*wave*.192*beat;
    p.y+=s*.061*sin(phase*.64);
    p.yz=rot(.154*sin(t*3.32-4.*s)+fin*.31*beat)*p.yz;
    p.x-=wave*s*.082*beat*beat;
    p.x+=fin*.037*cos(phase)*sin(s*9.);
    p.y+=fin*(.009+.022*rear)*sin(phase+19.*p.y);
    // An arc-length integral keeps the turn travelling from snout to tail.
    float len=p.x,heading=pose.y-3.06*smoothstep(57.96,59.26,t-.92*s);
    p.xz=rot(heading)*vec2(0.,p.z);
    for(int j=0;j<6;j++){
      float k=(float(j)+.5)/6.;
      float yaw=pose.y-3.06*smoothstep(57.96,59.26,t-.92*s*k);
      p.xz+=vec2(cos(yaw),sin(yaw))*(len/6.);
    }
    p.xy=rot(pose.z)*p.xy;
    return head+p*pose.x;
  }`
 const ring=[[0,.493,.535],[.022,.435,.573],[.061,.361,.606],[.117,.309,.63],[.179,.277,.635],[.257,.245,.64],[.342,.239,.638],[.434,.266,.629],[.531,.32,.591],[.624,.364,.556],[.683,.36,.57],[.716,.336,.596]]
 function profile(x){
   let j=1;while(j<ring.length-1&&x>ring[j][0])j++
   let a=ring[j-1],b=ring[j],k=(x-a[0])/(b[0]-a[0])
   return [lerp(a[1],b[1],k),lerp(a[2],b[2],k)]
 }
 const p=[],uv=[],ix=[]
 function lattice(n,m,fn){
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     const k=p.length/3,[x,f,z]=fn(i/n,j/m)
     p.push(x,(.524-f)*.5,z);uv.push(x,1.-f)
     if(i&&j)ix.push(k-n-2,k-n-1,k,k,k-1,k-n-2)
   }
 }
 lattice(130,56,(a,b)=>{
  let x=.716*a,[top,bottom]=profile(x),phi=tau*b
  return [x,lerp(top,bottom,.5+.5*sin(phi)),(bottom-top)*.185*cos(phi)*S(0,.04,x)*S(.716,.65,x)]
 })
 for(let fin=0;fin<2;fin++)lattice(131,26,(a,b)=>{
   let x=.716*a,[top,bottom]=profile(x)
   let f=fin?lerp(bottom-.001,1,b):lerp(0,top+.001,b)
   return [x,f,(fin?1:-1)*.008*sin(x*31)*sin(b*PI)]
 })
 lattice(68,42,(a,b)=>[.716+.284*a,b,.023*a*sin(b*11+2*a)])
 // Near and far pectoral fins, swept backward from the gill covers.
 for(let side of [1,-1])lattice(36,26,(a,b)=>{
   let x=.183+.128*b+.108*(a-.5)*sin(PI*b)
   return [x,.586+.288*b,side*(.045+.088*b+.013*sin(PI*a))]
 })
 let g=new T.BufferGeometry()
 attr(g,'position',p);attr(g,'uv',uv,2);g.setIndex(ix)
 const mesh=put(groupFish,new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,
 vertexShader:common+`
 varying vec3 pos;varying vec2 st;
 void main(){pos=swim(position);st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
 fragmentShader:common+`
 varying vec3 pos;varying vec2 st;
 void main(){
   vec4 tex=texture2D(image,st);
   if(tex.a<.16)discard;
   float d=1.-st.x-split+.212*(ns(st*66.)-.5);
   if(d<-.01)discard;
   vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
   float edge=pow(1.-abs(n.z),2.);
   float silk=max(smoothstep(.63,.79,st.x),smoothstep(.175,.31,abs(st.y-.543)));
   float glint=pow(max(0.,cos(st.x*43.+st.y*19.+3.85*t+1.76*ns(st*82.))),16.);
   vec3 c=pow(tex.rgb,vec3(2.3))*(.63+.23*n.y+.32*silk);
   c+=vec3(.81,.44,.114)*(.23*edge+glint*.46*ns(st*67.)+3.8*(1.-smoothstep(.0,.081,d)));
   c+=vec3(1.,.48,.13)*(.15+.08*sin(t*5.+st.x*26.))*silk;
   float fade=smoothstep(49.93,50.62,t);
   c*=.91+.11*sin(1.73*t+st.x*3.7);
   gl_FragColor=vec4(c,tex.a*(1.-silk*.22)*fade);
 }`})))
 mesh.frustumCulled=false;mesh.renderOrder=42
 let P=[],A=[],B=[]
 for(let j=0;j<25740;j++){
   let x=R(),y=R()
   P.push(x,(.524-y)*.5,rand(-.061,.061))
   A.push(x,1.-y,R());B.push(R(),R(),R())
 }
 let flakes=dots(groupFish,u,{position:[P],a:[A],b:[B]},common+`
 attribute vec3 a,b;uniform vec2 res;varying vec3 col;
 void main(){
   vec3 p=swim(position);
   float launch=1.-a.x;
   float age=max(.0,split-launch);
   float dust=step(.76,b.y);
   float trail=age+dust*.117*a.z;
   p+=vec3((b.x-.47)*139.,(b.y-.36)*65.-23.*age,(b.z-.51)*49.)*trail;
   p.y-=13.*trail*trail;
   float contact=exp(-pow(abs(launch-split)*14.,2.));
   float flick=.5+.5*cos(17.*t+63.*b.z);
   float show=smoothstep(49.98,50.73,t)*(1.-smoothstep(61.,62.12,t));
   float alpha=texture2D(image,a.xy).a;
   col=vec3(1.77,.73,.138)*alpha*show*(dust*.34+contact*1.48+smoothstep(.0,.14,age)*1.61)*flick;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=max(1.,(1.+2.68*b.x+1.96*contact)*res.y/865.);
 }`,glow,{depthTest:false})
 flakes.renderOrder=45
 let pearl=dots(groupFish,u,{position:[[.07,.076,.047]]},common+`
 uniform vec2 res;varying vec3 col;
 void main(){
   gl_Position=projectionMatrix*modelViewMatrix*vec4(swim(position),1.);
   col=vec3(2.38,1.25,.27)*smoothstep(50.,50.51,t)*(1.-smoothstep(.87,1.,split))*(1.+.38*cos(8.*t));
   gl_PointSize=res.y*(.046+.056*exp(-abs(t-58.63)*9.));
 }`,glow,{depthTest:false})
 pearl.renderOrder=47
 let rays=[],tints=[]
 for(let i=0;i<4170;i++){
   rays.push(R(),R(),R());tints.push(R(),R(),R())
 }
 let coins=dots(root,U,{position:[rays],a:[tints]},`
 attribute vec3 a;uniform vec2 res;uniform float t;varying vec3 col;
 void main(){
   float q=smoothstep(58.41+a.x*1.2,61.36+a.z*.8,t);
   vec3 p=vec3(12.,-10.,0.)+vec3((position.x-.5)*161.,(position.y-.7)*39.,15.*position.z)*q;
   p.y+=q*6.*sin(position.z*37.+t*1.31);
   float stay=step(position.z,.048);
   p=mix(p,vec3(14.2,-30.,0.)+(position-.5)*vec3(6.,2.5,1.),stay*q);
   float flick=.5+.5*cos(12.*t+41.*position.x);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=(1.2+3.8*a.y)*res.y/912.;
   col=vec3(1.5,.66,.096)*q*flick*smoothstep(58.66,60.46,t)*(1.-smoothstep(61.79,62.23,t));
 }`,glow)
 coins.renderOrder=51
 return t=>{
  groupFish.visible=t>=49.92&&t<62.17;coins.visible=t>=58.35&&t<62.21
  if(!groupFish.visible)return
  let turn=S(57.98,59.88,t),depart=S(58.53,61.68,t)
  let fly=S(50,55.6,t),near=S(52.2,57.14,t)
  let z=-34+34*fly-41*depart
  let x=(43.1-32.4*near)*(1.-z/125)-10.5*sin(turn*PI)+34.*depart
  let y=(11.2+9.1*S(50.,52.38,t)-45.7*S(52.55,57.11,t))*(1.-z/125)
        +.68*sin(3.36*t)+12.4*sin(turn*PI)+6.31*turn-7.54*depart
  u.head.value.set(x,y,z)
  u.pose.value.set(8+36*S(49.94,53.21,t)+34*S(52.94,56.94,t)-34.*depart,
    -.042-.68*(1.-S(50.,52.74,t))+.087*sin(t*2.69)*(1.-near),
    -.14+.71*S(51.91,55.76,t)-.55*turn+.077*sin(t*2.44))
  u.split.value=-.14+1.28*S(58.86,61.82,t)
 }
}
