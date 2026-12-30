import {T,R,TAU,smooth,sat} from './sculpt.js';
const {cos,sin,PI}=Math;
const palettes=[[1,.214,.018],[1,.673,.193],[.037,.724,.993],[1,.045,.088],[.65,.191,1.],[.028,1.,.678]];
const vs=`
  uniform vec2 res;
  uniform vec4 settings; // age, mode, strength, ribbon lifetime
  uniform vec4 origin;
  uniform vec3 tone;
  attribute vec4 seed;
  attribute vec4 tune;
  varying vec3 energy;
  varying float across;varying float axial;varying float tip;
  const float PI=3.14159265359;
  vec3 calc(float sec,float age,float mode){
    float t=max(0.,sec);
    float seedA=tune.x*2.*PI;
    float lean=1.-exp(-t*1.21);
    if(mode<.5){
      float angle=(age-1.37*seed.x)*5.12+step(.5,tune.y)*PI;
      vec3 radial=vec3(cos(angle),0,sin(angle));
      vec3 p=radial*(1.21+.58*sin(angle*1.98));
      p.y=.96+.72*sin(angle*2.)+.41*sin(age*2.56);
      float speed=(.31+.84*seed.z)*lean;
      float a=angle+.94+tune.z*.55;
      p.xz+=speed*vec2(cos(a),sin(a))*8.4;
      p.y+=speed*(2.+8.*seed.y+2.4*sin(angle*2.))-5.42*t*t;
      return p;
    }
    if(mode<1.5){
      float a=seedA;
      float horizontal=pow(seed.y,.46);
      float speed=lean*(.61+.43*seed.z);
      vec3 p=vec3(cos(a)*horizontal*8.6,12.7-6.1*horizontal*horizontal,sin(a)*horizontal*6.9)*speed;
      p.y-=4.86*t*t;
      p.x+=.74*t*t;
      return p;
    }
    float depth=seed.y*2.-1.;
    float rad=sqrt(max(0.,1.-depth*depth));
    vec3 unit=normalize(vec3(cos(seedA)*rad,sin(seedA)*rad,depth));
    if(mode>2.5)unit=normalize(vec3(cos(seedA),sin(seedA),.5*sin(seedA*3.)+.09*depth));
    float speed=(.704+.402*seed.z+.028*sin(seed.z*200.))*(seed.w>.77?.52:1.);
    vec3 p=unit*(1.-exp(-t*2.46))*speed;
    p.y-=.129*t*t;
    p.x+=.06*t*t;
    return p;
  }
  void main(){
    float mode=settings.y,age=settings.x;
    float t=mode<.5?seed.x*1.37:age-.048*tune.z;
    float len=(mode<1.5?.065+.069*seed.w:.168+.23*tune.y);
    float phase=max(0.,position.x);
    tip=max(0.,-position.x);
    float sec=t-phase*len;
    float life=settings.w*(.56+.568*tune.w);
    vec3 pos=calc(sec,age,mode);
    float intensity=settings.z*(1.-smoothstep(.5*life,life,sec))*smoothstep(-.01,.022,sec);
    if(mode<.5)intensity*=smoothstep(.0,.29,age-t);
    if(mode<1.5)intensity*=smoothstep(-.09,.14,pos.y);
    intensity*=pow(1.-phase,1.4)*(.18+1.39*seed.z)*(.82+.18*sin(68.*t+seed.y*462.));
    float hot=exp(-1.66*max(0.,sec));
    vec3 c=mode<1.5?mix(vec3(1.25,.056,.002),vec3(1.51,1.07,.34),hot*hot):mix(tone,vec3(1.,.785,.364),seed.w>.77?.67:.11);
    if(mode>1.5)c=mix(c,vec3(1.,.19,.01),.65*smoothstep(.55*life,life,sec));
    float flicker=.6+.4*sin(sec*17.+tune.x*657.);
    energy=c*intensity*(mode<1.5?.97:1.82+.89*flicker);
    vec4 nd=projectionMatrix*viewMatrix*vec4(origin.xyz+pos*origin.w,1.);
    vec4 next=projectionMatrix*viewMatrix*vec4(origin.xyz+calc(sec+.006,age,mode)*origin.w,1.);
    vec2 dir=(next.xy*nd.w-nd.xy*next.w)*res;
    dir=length(dir)<1e-8?vec2(0.,1.):normalize(dir);
    float width=(mode<1.5?.66+1.18*tune.y:1.+1.26*seed.w)*(.17+.96*(1.-phase));
    width*=clamp(12./max(.1,nd.w),.75,2.43);
    width=max(.66,width*res.y/960.);
    nd.xy+=2.*width*nd.w/res*(vec2(-dir.y,dir.x)*position.y+dir*(.02-phase+tip*1.1));
    across=position.y;axial=phase;
    gl_Position=nd;
  }`;
// The width of each streak is in screen pixels while the centre line is evaluated in 3D.
function streaks(num,slices){
 const g=new T.InstancedBufferGeometry(),p=[],idx=[],seed=[],tune=[];
 for(let i=0;i<=slices+1;i++){
  let f=i===0?-1:(i-1)/slices,j=i*2;p.push(f,-1,0,f,1,0);
  if(i)idx.push(j-2,j-1,j,j,j-1,j+1);
 }
 for(let i=0;i<num;i++){seed.push(R(),R(),R(),R());tune.push(R(),R(),R(),R())}
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4));
 g.setAttribute('tune',new T.InstancedBufferAttribute(new Float32Array(tune),4));g.instanceCount=num;
 return g;
}
const shells=[
 [16.03,-4.06,.39,-3,2.78,1,2.17],[16.72,2.42,1.98,-2,3.61,3,1.93],
 [17.18,-.49,.84,1.26,5.64,2,2.33],[17.93,-3.77,2.48,-2,2.68,5,1.79],
 [18.31,2.64,-.48,-.87,3.55,4,1.83],[18.86,.41,.32,-3.77,6.28,1,2.46],
 [19.7,-2.96,.37,-5.8,3.1,0,2.35],[19.94,3.37,.82,-6.7,3.34,2,2.11],
 [20.72,.05,.71,-8.1,4.7,3,1.98],
 [22.09,-6.5,2.33,-3,1.69,1,1.82],[22.27,6.66,2.31,-3,1.66,0,1.68],
 [24.56,-6.48,1.24,-2,1.87,2,1.9],[24.7,6.81,1.53,-3,1.93,1,1.74],
 [27.11,6.11,2.56,-1,2.05,3,2.41],[27.31,-6.12,2.64,-1,2.,1,2.25],
 [28.13,-7.56,.73,-1,1.12,0,1.72],[28.35,7.57,.92,-1,1.22,2,1.61]
];
const iron=[10.68,12.19,13.96,15.38];
function fountains(scene,base){
 const spray=streaks(10600,3),burst=streaks(623,10),strikes=[],click=[];
 const pool=[];
 function show(g,age,kind,k,life,x,y,z,r,hue,count){
   if(age<0||age>life*1.18+.51&&kind!==0||k<.002)return;
   let id=pool.find(item=>!item.busy&&item.g===g);
   if(!id){
     const uniforms={res:base.res,settings:{value:new T.Vector4()},tone:{value:new T.Vector3()},origin:{value:new T.Vector4()}};
     const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:`varying vec3 energy;varying float across;varying float axial;varying float tip;void main(){gl_FragColor=vec4(energy*exp(-3.6*(across*across+tip*tip))*(.54+1.31*exp(-axial*34.)),1.);}`,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
     m.frustumCulled=false;
     m.onBeforeRender=()=>{g.instanceCount=m.userData.total};
     scene.add(m);id={g,m,uniforms};pool.push(id);
   }
   id.busy=true;id.m.visible=true;id.m.userData.total=count;
   id.uniforms.settings.value.set(age,kind,k,life);
   id.uniforms.origin.value.set(x,y,z,r);
   id.uniforms.tone.value.fromArray(palettes[hue]);
 }
 function update(t,real,aspect){
   pool.forEach(id=>{id.busy=id.m.visible=false});
   let s=Math.min(1,aspect*.97),f=smooth((t-9.9)/.95)*smooth((16.96-t)/1.42);
   if(f){
     show(spray,t-9.73,0,f*.59,1.47,0,-2.78,0,.92*s,1,10300);
     iron.forEach((a,i)=>show(spray,t-a,1,.76*f,1.85,(i%2?1:-1)*.72*s,-2.77,-.3,(.81+i*.066)*(.53+.47*s),0,8620));
   }
   for(let [start,x,y,z,r,c,life] of shells){
    let side=start>21;
    if(side&&aspect<1){x*=aspect*.635;y=3.01;r*=.58}
    show(burst,t-start,2,side?.75:smooth((22.8-t)/1.38),life,x,y,z,r,c,side?310:620);
   }
   for(let [a,x,y,z,r,h] of click)show(burst,real-a,2,1,2.18,x,y,z,r,h,485);
 }
 function touch(real,p){click.push([real,...p,1.47+R()*1.17,Math.floor(R()*palettes.length)]);if(click.length>7)click.shift()}
 return {update,touch};
}
function wishes(scene,base){
 function glyphs(phrase,year=false){
  const c=document.createElement('canvas');c.width=1320;c.height=255;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.font=year?'bold 165px Georgia':'bold 194px "STKaiti","Kaiti SC","KaiTi",serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='white';g.strokeStyle='white';g.lineWidth=2.1;
  const letters=[...phrase],span=year?142:214,k=year?4:3;
  letters.forEach((ch,i)=>{let x=660+(i-(letters.length-1)*.5)*span;g.strokeText(ch,x,124);g.fillText(ch,x,124)});
  const pts=[],b=g.getImageData(0,0,c.width,c.height).data;
  for(let x=0;x<c.width;x+=k)for(let y=0;y<c.height;y+=k){
    if(b[(x+c.width*y)*4+3]>103)pts.push([(x-660)*.0094,(126-y)*.0094,1]);
  }
  return pts.length?pts:[[0,0,0]];
 }
 let years=glyphs('2027',true);
 for(let s of [-1,1])for(let i=0;i<191;i++){
  let u=i/190;years.push([s*(2.89+2.51*u),.194*sin(u*TAU*1.85)*sin(u*PI),.8]);
  years.push([s*(2.89+2.51*u),-.112*sin(u*TAU*1.85)*sin(u*PI),.54]);
 }
 const g=new T.BufferGeometry();
 const uni={res:base.res,t:{value:0},dimension:{value:1}};
 const obj=new T.Points(g,new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 attribute vec3 b,c,params;
 uniform float t,dimension;
 uniform vec2 res;
 varying vec3 lum;
 void main(){
  float u=params.x,j=params.y,s=params.z;
  float q=smoothstep(20.72+j*.54,22.39+j*.27,t);
  float w=smoothstep(24.07+u*.18,24.94+u*.16,t);
  float d=smoothstep(26.49+j*.19,27.33+j*.24,t);
  vec3 p=mix(mix(position,b,w),c,d);
  float fly=sin(w*3.14159)+sin(d*3.14159);
  float r=res.x/res.y;
  float scale=min(1.16,6.95*r/dimension);
  vec3 col=mix(vec3(1.76,.53,.056),vec3(1.71,1.27,.51),u);
  vec3 azure=mix(vec3(.022,.694,1.3),vec3(.37,1.67,1.35),j);
  if(s>.5){
    p.xy*=min(.72,.69*r);p.y+=1.95;col=mix(azure,col,w-d);
  }else{
    p.xy+=fly*vec2(cos(u*16.+w*2.)*.48,(j-.5)*2.04);
    p.xy*=scale;p.y+=.056;col=mix(col,azure,w-d);
  }
  vec3 pos=mix(vec3((u-.5)*14.,-3.+j*4.,u*4.-1.),vec3(p.xy,0.),q);
  pos.y+=sin(q*3.14159)*(1.+4.4*u);
  pos.x+=sin(q*3.14159)*2.*cos(q*4.+j*8.);
  pos.z+=fly*(j-.5)*3.;
  pos.xy+=.006*vec2(cos(t*1.22+u*57.),sin(t+j*39.));
  float pulse=.82+.38*sin(j*94.+t*3.3);
  lum=col*p.z*pulse*q*q*(s>.5?.81:1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  gl_PointSize=max(1.4,(s>.5?3.9:4.32)*res.y/960.*clamp(sqrt(scale),.61,1.));
 }`,fragmentShader:`varying vec3 lum;void main(){vec2 p=gl_PointCoord*2.-1.;gl_FragColor=vec4(lum*exp(-3.4*dot(p,p)),1.);}`}));
 obj.frustumCulled=false;scene.add(obj);
 function set(texts){
   const letters=texts.map(str=>glyphs(str)),max=Math.max(...letters.map(a=>a.length));
   const buf=[[],[],[],[]];
   uni.dimension.value=Math.max(7.85,...texts.map(s=>[...s].length*2.01));
   for(let i=0;i<max;i++){
    letters.forEach((a,k)=>{
     let j=Math.floor(i*a.length/max);
     buf[k].push(a[j][0],a[j][1],j===Math.floor((i-1)*a.length/max)?0:1);
    });
    buf[3].push(R(),R(),0);
   }
   years.forEach(p=>{for(let k=0;k<3;k++)buf[k].push(...p);buf[3].push(R(),R(),1)});
   g.dispose();
   ['position','b','c','params'].forEach((id,i)=>g.setAttribute(id,new T.Float32BufferAttribute(buf[i],3)));
 }
 function update(t){obj.visible=t>20.71;uni.t.value=t}
 return {set,update};
}
export {fountains,iron,shells,wishes}
