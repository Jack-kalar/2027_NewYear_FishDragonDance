import { T,R,TAU,V,rgb,mix,sat,smooth,Model,craft,distort } from './sculpt.js';
const {sin,cos,PI,pow,abs,sqrt}=Math;
function koi(time,flash){
 const root=new T.Group(),u={clock:time,beast:{value:0},shine:flash};
 const b=new Model(),fin=new Model();
 const bone=0xffd999,ivory=0xffead0,rose=0xe46a39,amber=0xc46828;
 // The shoulder is full just behind the operculum and the tail narrows into a short peduncle.
 const contour=b.loft([
 [-3.54,-.202,.014,.048],[-3.512,-.151,.143,.191],[-3.36,-.077,.307,.295],
 [-3.102,-.014,.466,.452],[-2.8,.018,.61,.563],[-2.417,.056,.74,.618],
 [-2.04,.078,.855,.678],[-1.62,.087,.931,.714],[-1.16,.082,.966,.73],
 [-.66,.041,.907,.686],[-.19,.023,.798,.615],[.256,.002,.693,.526],
 [.671,-.026,.563,.395],[1.062,-.046,.419,.277],[1.406,-.026,.295,.166],
 [1.68,-.012,.252,.099],[1.883,.008,.256,.064],[1.99,.009,.031,.008]
 ],ivory,1,180,100,(p,t,a)=>{
    p[2]*=1+.048*cos(2*a)-.089*sin(a);return p;
 });
 for(let s of [1,-1]){
  const eye=[-2.92,.112,.505*s];
  b.oval(eye,[.151,.142,.057],0xd09252,0,-.14,s*-.32);
  b.oval([-2.933,.114,.547*s],[.122,.117,.046],0x39241c,9,0,s*-.24);
  b.oval([-2.944,.117,.569*s],[.091,.091,.037],0xf5a641,4,0,s*-.24);
  b.oval([-2.969,.117,.594*s],[.074,.078,.032],0x080d16,9,.07,s*-.24);
  b.oval([-2.99,.151,.617*s],[.015,.015,.009],[2.6,2.6,2.6],5,0,0,9);
  b.oval([-3.215,.068,s*.304],[.045,.028,.035],0x7c3923,0,0,0,10);
  b.tube([[-3.30,.024,s*.279],[-3.234,.097,s*.309],[-3.182,.079,s*.347]],[.003,.015,.001],bone);
  const lid=[[-2.58,.591,.307*s],[-2.33,.511,.485*s],[-2.174,.267,.655*s],[-2.154,-.025,.702*s],[-2.27,-.338,.617*s],[-2.47,-.517,.344*s],[-2.68,-.51,.201*s]];
  b.tube(lid,[.001,.015,.025,.026,.011,.001],0x9d503d);
  b.tube(lid.map(([x,y,z])=>[x-.023,y+.013,z+.003*s]),[.001,.012,.021,.023,.009,.001],bone,4);
  b.tube([[-3.427,-.185,s*.167],[-3.23,-.322,s*.314],[-3.09,-.406,s*.424],[-2.93,-.432,s*.455]],[.02,.015,.009,.0008],bone);
  b.tube([[-3.522,-.146,s*.125],[-3.539,-.273,.266*s],[-3.416,-.442,.344*s]],[.021,.017,.002],0xedb477);
 }
 b.oval([-3.512,-.179,0],[.072,.057,.183],0x4e2222,0,.08);
 for(let s of [1,-1])b.tube([[-3.393,-.177,-.197],[-3.534,-.18+s*.05,-.14],[-3.573,-.18+s*.063,0],[-3.534,-.18+s*.05,.14],[-3.393,-.177,.197]],[.008,.032,.038,.035,.007],0xffbb86,0,36,12);
 // A family of cubic rays forms each membrane. They diverge and converge again at the edge.
 function fan(get,kind,rays,color){
  fin.surface(54,rays*4,(t,v)=>{
    let [a,b,c,d]=get(v),p=[],q=1-t;
    for(let j=0;j<3;j++)p.push(a[j]*q*q*q+3*b[j]*t*q*q+3*c[j]*t*t*q+d[j]*t*t*t);
    let rad=sin(PI*t*.96)*(.014*sin(v*TAU*rays)+.037*sin(v*TAU*3-t*3.6))+.014*t*sin(v*86.);
    p[2]+=rad;
    p[0]+=(.045*sin(37*v)+.018*cos(137*v))*t**5;
    return p;
   },(t,v,p)=>{
     let k=sat(.066+.43*smooth(t*1.2)+sin(v*17.)*.13);
     return mix(rgb(color),rgb(0xffedbb),k);
   },kind);
 }
 fan(v=>{
   let k=2*v-1,wing=abs(k),l=sin(wing*PI*.77);
   return [[1.72,.21*k,0],[2.59,.28*k+.21*sin(4*v),-.01],[2.66+wing*.51,1.18*k+.31*k*l,-.21*cos(v*5.)],
   [3.18+1.20*pow(wing,1.36)+.27*k,1.185*k+.39*k*l+.16,.29*sin(6*v+.3)]];
 },2,38,0xbf2709);
 fan(v=>[[-1.63+2.46*v,.988-.48*v**1.44,0],[-1.44+2.33*v,1.41-.74*v,0],[-1.24+2.3*v,1.72-.91*v,.02],[-.7+1.93*v,1.53-.82*v-.17*sin(PI*v),-.11]],2,26,0xb6340b);
 for(let s of [1,-1]){
   fan(v=>[[-2.08+.31*v,-.274-.117*v,.647*s],[-1.935+.57*v,-.51-.32*v,(.88+.31*v)*s],[-1.73+.886*v,-1.19+.53*v,(1.46-.41*v)*s],
    [-1.11+.77*v+.2*v*v,-1.51+.85*v,(1.27-.42*v)*s]],3,23,0xd15022);
   fan(v=>[[-.784+.32*v,-.72,.193*s],[-.69+.42*v,-.87,.35*s],[-.48+.45*v,-1.18,.61*s],[.037+.55*v,-1.26+.46*v,.533*s]],3,16,0xd46211);
 }
 fan(v=>[[.484+.47*v,-.606+.15*v,0],[.56+.61*v,-.76+.15*v,0],[.77+.56*v,-.96+.28*v,0],[1.235+.282*v,-.945+.355*v,0]],2,15,0xe3915b);
 root.add(craft(b,u),craft(fin,u,true));
 // Glitter sits on the curved skin and sheds into the wake with the same spine deformation.
 let pts=[],params=[];
 for(let i=0;i<26400;i++){
  let q=R(),v=R(),p=contour(.235+q*.7,v);
  if(i<10900){p[2]*=1.026;p[1]*=1.028;p[1]+=.015;params.push(R(),R(),0,R())}
  else{
    let s=R(),a=R()*TAU;
    p=[1.5+s*5.67,.27+(.29+s*1.34)*cos(a)+.46*sin(s*4.),(.38+s)*sin(a)];
    params.push(s,R(),1,R());
  }
  pts.push(...p);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('pr',new T.Float32BufferAttribute(params,4));
 let spark=new T.Points(geo,new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}uniform float clock,beast;attribute vec4 pr;varying vec3 light;`+distort+`
   void main(){
     vec3 p=position;
     if(pr.z>.5){p.x+=.31*sin(clock*2.+pr.w*18.);p.y+=.39*cos(clock*1.26+pr.x*7.);}
     vec3 curved=curvePoint(p,0.,vec2(0.));
     vec4 pos=modelViewMatrix*vec4(curved,1.);
     float q=pow(.5+.5*sin(pr.w*244.+clock*3.7+pr.x*9.),6.);
     float pulse=q*(pr.z>.5?(.7-pr.x*.65):.78);
     light=vec3(1.,.45,.086)*pulse*1.5;
     gl_PointSize=(.88+pr.y*(pr.y>.994?8.:1.77))*clamp(14./-pos.z,.4,2.);
     gl_Position=projectionMatrix*pos;
   }`,fragmentShader:`varying vec3 light;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(light*exp(-3.*dot(p,p)),1.);}`
 }));
 spark.frustumCulled=false;root.add(spark);
 return root;
}
export {koi};
