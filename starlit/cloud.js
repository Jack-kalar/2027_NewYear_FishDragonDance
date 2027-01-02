import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'
export {ruyi}
// The longest trails trace the silhouette. Smaller shells ignite inside their curls.
function ruyi(root,U){
 const parent=group(root)
 parent.position.set(0,23.77,-216)
 const pts=[],data=[],accel=[],tint=[]
 const spectrum=[[1.27,.024,.044],[1.38,.196,.017],[1.62,1.004,.094],[.02,.879,.25],[.003,.843,1.1],[.057,.183,1.5],[.536,.062,1.36]]
 const gold=[1.26,.613,.122],silver=[1.19,1.09,.79]
 const brush=(idx)=>spectrum[(idx+7)%7]
 const color=(a,b,z)=>a.map((x,i)=>lerp(x,b[i],z))
 function point(p,ignite,dust,size,vel,c){
  pts.push(...p);data.push(ignite,R(),dust,size);accel.push(...vel);tint.push(...c)
 }
 const normal=()=>R()+R()+R()-1.5
 function line(points,start,duration,radius,n,style){
   let path=new T.CatmullRomCurve3(points.map(([x,y],i)=>V(x,y,1.48*sin(i*.63+start))),false,'catmullrom',.45)
   path.arcLengthDivisions=520
  
   for(let i=0;i<n;i++){
    let u=(i+R())/n
    let p=path.getPointAt(u),d=path.getTangentAt(u)
    let k=rand(-1,1),j=Math.floor((k+1)*3.5),silk=style==='silk'
    let spread=silk?.7+.3*sin(u*PI):.43+.62*sin(u*PI)
    
    let bright=R(),drift=R()<.227
    let r=radius*spread*(k*.87+normal()*(drift?.88:.23))
    let x=p.x-d.y*r,z=p.z+normal()*radius*.93,y=p.y+d.x*r
    let c=gold
    if(silk)c=brush(j)
    else if(style==='rainbow')c=brush(Math.floor(u*7.97+start*6.8+k*.61))
    
    else if(style==='white')c=silver
    if(R()<.091)c=color(c,silver,.61)
    const ignite=start+duration*u+rand(-.06,.06)+.086*k
    let scale=drift?.62:1.
    let flare=bright>.987?2.76:bright>.87?1.46:.76
    point([x,y,z],ignite,drift?1:0,scale*flare*rand(.75,1.24),
          [normal()*.61,normal()*.73,normal()*.65],c)
   }
 }
 // Large upper rosette and its companion scrolls.
 const crest=[[-1,.34],[-3.5,.58],[-6,1.21],[-8.35,3.53],[-7.91,6.12],[-5.8,7.83],[-2.74,7.68],[-.98,6.48],[.94,8.52],[4.06,9.29],[6.71,8.34],[8.28,6.01],[8.1,3.74],[6.03,2.56],[3.87,2.87],[2.68,4.24],[3.37,5.64],[4.91,5.78],[5.58,4.94],[5.09,4.28]]
 const arch=[[-5.7,2.33],[-4.94,3.18],[-5.71,4.14],[-7.11,4.02],[-8.56,2.62],[-9.12,.72],[-7.47,-.67],[-3.13,-1.39],[1.26,-1.11],[5.87,.44],[10.27,2.07],[12.89,2.16],[15.14,.34],[15.1,-1.87],[12.76,-3.17],[11.02,-2.52],[11.05,-1.18],[12.36,-.89]]
 const curl=[[-22.83,-3.78],[-24.35,-4.82],[-26.56,-4.04],[-26.47,-1.69],[-24.48,-.16],[-21.02,.04],[-17.21,-1.29],[-12.1,-3.65],[-6.66,-5.17],[-1.1,-5.84],[4.07,-5.54],[9.39,-4.28],[14.97,-2.05],[19.79,-.41],[23.52,-.51],[25.32,-2.36],[24.79,-4.04],[22.64,-4.55],[21.83,-3.32],[22.29,-2.62]]
 const under=[[-31.2,-1.36],[-28.43,-.62],[-24.03,1.52],[-20.77,1.78],[-17.68,1.17],[-11.52,-1.57],[-6.69,-2.88],[-.56,-3.56],[4.95,-3.16],[10.34,-1.62],[15.49,.38],[20.83,1.34],[26.36,.36],[30.,1.51]]
 const lower=[[-21.33,-3.8],[-17.24,-4.57],[-11.21,-6.97],[-4.11,-8.43],[2.11,-8.45],[9.55,-6.74],[16.27,-4.07],[18.44,-3.69],[19.97,-4.54],[19.75,-5.61],[18.81,-5.74]]
 const coil=[[-.68,4.47],[-1.67,5.88],[-3.94,6.05],[-5.17,5.19],[-4.38,3.83],[-2.64,3.53],[-.66,4.47],[.77,5.87],[2.11,6.54]]
 const left=[[-10.78,.14],[-11.89,2.3],[-13.83,2.72],[-15.61,1.66],[-15.71,.19],[-14.52,-.67],[-13.11,-.23],[-13.46,.69]]
 const tail=[[6.43,1.44],[11.46,3.69],[15.66,4.54],[20.66,3.45],[24.96,3.11],[28.91,4.26],[31.44,6.18]]
 line(crest,22.42,1.93,.71,10900,'rainbow')
 line(crest,22.37,1.94,.136,3160,'gold')
 line(coil,23.48,1.29,.38,2770,'gold')
 line(arch,22.83,2.21,.48,5940,'rainbow')
 line(arch,22.84,2.19,.131,2030,'white')
 line(under.slice(0,9).reverse(),23.16,1.63,.292,3260,'gold')
 line(under.slice(8),23.17,1.78,.303,3240,'gold')
 line(curl.slice(0,10).reverse(),23.39,1.93,1.179,14800,'silk')
 line(curl.slice(9),23.42,2.08,1.179,14800,'silk')
 line(lower,24.42,1.46,.332,5510,'rainbow')
 line(left,23.92,1.12,.346,2800,'gold')
 line(tail,23.78,1.83,.286,3710,'rainbow')
 // Flickering micro-bursts, tapered gold rain and white-hot crackles above each stroke.
 for(let [x,y,start,r,n] of [[-5,6.78,22.98,2.2,116],[3.89,8.49,23.42,2.99,129],[11.82,1.84,24.38,2.37,116],[-16.49,-1.74,24.58,2.37,121],[23.71,.11,24.96,2.37,112],[-24.11,1.04,25.17,2.24,94],[.72,-6.2,25.47,1.86,102],[28.57,4.18,25.48,1.61,89],
   [-25.37,-1.26,26.09,1.97,69],[7.36,5.,26.48,2.16,87],[22.66,-.4,26.97,1.82,77],[-5.87,6.77,27.26,1.73,71],[.53,-6.2,27.83,1.92,69]]){
   for(let j=0;j<n;j++){
    let a=tau*R(),k=rand(.53,1.1)*r,dx=cos(a)*k,dy=sin(a)*k+.236*k,dz=normal()*k
    let c=R()>.74?brush(Math.floor(R()*7)):gold
    for(let i=0;i<15;i++){
     let f=i/15
     point([x,y,0],start+rand(-.013,.013),2,.54+f*.62,[dx*f,dy*f,dz*f],c)
    }
   }
 }
 // Clustered embers fall away from the underside of the cloud in successive waves.
 const fringe=new T.CatmullRomCurve3(curl.map(([x,y])=>V(x,y,0)))
 for(let i=0;i<183;i++){
   let u=R(),p=fringe.getPointAt(u)
   let birth=23.54+abs(u-.5)*4.1+2.83*R(),duration=R()*.63+.48
   let vx=rand(-.72,.38),vy=rand(-1.93,-.4),vz=rand(-.67,.67)
   for(let j=0;j<43;j++){
     let s=j/43
     point([p.x+normal()*.093,p.y-.38+normal()*.111,p.z],birth+duration*s,3,rand(.46,.96),
           [vx+.09*normal(),vy+.21*normal(),vz],R()<.6?gold:silver)
   }
 }
 let cloud=dots(parent,U,{position:[pts],kind:[data,4],speed:[accel],tint:[tint]},`
 uniform vec2 res;uniform float t;attribute vec3 speed,tint;attribute vec4 kind;
 varying vec3 col;varying float spark;
 void main(){
  float h=t-kind.x;
  if(h<0.){gl_Position=vec4(2.,2.,2.,1.);col=vec3(0.);gl_PointSize=1.;spark=0.;return;}
  float j=kind.y;
  float pop=smoothstep(.0,.092,h);
  float dust=kind.z;
  float pulse=pow(max(.0,cos(38.*j+t*(3.1+4.72*j))),8.);
  float fade=1.;
  vec3 p=position;
  float roll=.38*sin(.51*p.x+1.73*t+j*.41);
  float wind=max(0.,t-23.);
  p.x+=wind*.218+.098*roll*wind;
  p.y+=.23*roll-.022*wind*wind;
  if(dust>2.5){
   p+=speed*h;p.y-=1.84*h*h;p.x+=.39*h*h;
   fade=.95*(1.-smoothstep(.11,1.45,h));
  }else if(dust>1.5){
   p+=speed*(1.-exp(-3.9*h));p.y-=.82*h*h;
   fade=1.-smoothstep(.28,1.68,h);
  }else if(dust>.5){
   float age=min(h,fract(t*.46+j)*2.18);
   p+=speed*age;
   p.y-=(.54+1.47*j)*age*age;
   fade=.78*(1.-smoothstep(.48,2.11,age));
  }else{
   p+=speed*min(.81,h)*(.14+.23*sin(3.6*t+37.*j));
   p.y-=.28*fract(t*.46+j);
   fade=.56+.44*sin(9.1*t+j*93.4);
  }
  float heat=exp(-h*3.6);
  float w=(.69+1.07*pulse+heat*1.6)*pop*fade;
  col=mix(tint,vec3(1.58,1.05,.46),heat*.51)*w;
  vec4 v=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp((2.75+heat+pulse*1.2)*kind.w*res.y/960.*(95./-v.z),1.,22.);
  spark=pulse;
 }`,`
 varying vec3 col;varying float spark;
 void main(){vec2 p=gl_PointCoord*2.-1.;float k=dot(p,p);
 gl_FragColor=vec4(col*(exp(-5.94*k)+spark*.21*exp(-3.*k)),1.);}
 `)
 cloud.renderOrder=66
 return t=>{parent.visible=t>=22.35}
}
