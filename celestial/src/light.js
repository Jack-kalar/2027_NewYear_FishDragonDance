import {T,noise,R,TAU,sat} from './sculpt.js';
function universe(world,time,mode){
 const canvas=document.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'});
 const view=new T.PerspectiveCamera(40,1,.1,130);view.position.z=13;
 let hdr=renderer.extensions.has('EXT_color_buffer_float');
 const image=new T.WebGLRenderTarget(2,2,{type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:true});
 let size={value:new T.Vector2(1,1)};
 const screen=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const base={clock:time,res:size,mood:mode};
 const vs=`varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,.999999,1.);}`;
 let back=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:base,vertexShader:vs,depthTest:false,depthWrite:false,fragmentShader:noise+`
 varying vec2 tc;uniform float clock;uniform vec4 mood;uniform vec2 res;
 void main(){
   float ratio=res.x/res.y;
   vec2 p=(tc-.5)*vec2(ratio,1.);
   float t=clock*.059;
   vec2 sun=p-vec2(mood.w,.019);
   float r=length(sun);
   vec2 f=p*3.2+vec2(.7,-.11)*t;
   float d=lumps(f+vec2(1.8,.67)*lumps(f*.8+.5*t));
   float w=grain(p*15.+d-t*.72)*.18+d;
   vec3 c=vec3(.001,.004,.013);
   vec3 tint=mix(vec3(.007,.072,.102),vec3(.084,.015,.013),mood.y);
   c+=tint*(.03+1.95*w*w)*exp(-r*r*4.4);
   float a=atan(sun.y,sun.x);
   float sunR=.35+.019*sin(clock*.34);
   float sheen=.1+.34*pow(.5+.5*cos(5.*a-t*4.),2.)+.48*pow(max(0.,sin(a*2.+t)),6.);
   float rays=grain(vec2(a*13.,clock*.12))*.5+grain(vec2(a*53.,1.+clock*.37))*.28;
   vec3 lamp=vec3(1.,.53,.164)*sheen;
   c+=mood.x*(lamp*(exp(-abs(r-sunR)*32.)*(.09+.4*rays)+
    .54*exp(-abs(r-sunR)*730.)+.18*exp(-abs(r-sunR-.014)*460.)+
    .17*exp(-abs(r-sunR+.032)*430.))+.065*rays*vec3(.17,.73,1.)*exp(-r*3.));
   c+=.022*vec3(.11,.58,.68)*max(0.,1.+p.y*2.)*smoothstep(.33,.97,grain(vec2(p.x*3.9-p.y*.95+t,2.)));
   c+=vec3(.057,.013,.007)*mood.y*(w+.64)*exp(-p.y*p.y*11.);
   gl_FragColor=vec4(c,1.);
 }`}));
 back.frustumCulled=false;back.renderOrder=-100;world.add(back);
 let post=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{...base,src:{value:image.texture}},vertexShader:vs,
   fragmentShader:noise+`
   varying vec2 tc;uniform vec2 res;uniform float clock;uniform vec4 mood;uniform sampler2D src;
   vec3 bloom(vec2 u,float l){
     vec2 p=vec2(.45,-.45)*exp2(l)/res;
     vec3 q=textureLod(src,u+p.xy,l).rgb+textureLod(src,u+p.yx,l).rgb+
       textureLod(src,u+p.xx,l).rgb+textureLod(src,u+p.yy,l).rgb;
     return max(vec3(0.),q*.25-vec3(.025));
   }
   void main(){
     float hi=clamp(log2(res.y/950.),-.6,1.5);
     vec2 uv=tc;float water=mood.z;
     float depth=water-uv.y;
     if(depth>0.){
       float rip=(grain(vec2(uv.x*47.+clock*.35,depth*470.-clock*2.2))-.5)*.7+grain(vec2(uv.x*100.,depth*1436.+clock*3.))-.5;
       uv.y=water+depth*1.93+(.07*rip+.022*sin(depth*389.+clock*2.))*smoothstep(0.,.1,depth);
       uv.x+=rip*.018;
     }
     vec3 col=textureLod(src,uv,depth>0.?.8:0.).rgb;
     vec3 halo=bloom(uv,1.8+hi)*.16+bloom(uv,3.3+hi)*.15+bloom(uv,4.7+hi)*.3+bloom(uv,6.35+hi)*.36;
     col+=halo*vec3(.46,.34,.25)/(1.+col*5.);
     if(depth>0.)col*=vec3(.5,.43,.4)*(.52+.49*grain(vec2(tc.x*22.,tc.y*612.+clock*1.61)))*exp(-depth*6.);
     col*=1.12-.7*dot(tc-.5,tc-.5);
     col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
     col=pow(max(col,vec3(0.)),vec3(.455));
     col+=.019*(hash(gl_FragCoord.xy)-.5);
     gl_FragColor=vec4(col,1.);
   }`
 }));
 screen.add(post);
 function sizeTo(ultra=false){
   let d=Math.min(ultra?Math.max(devicePixelRatio,2160/innerHeight):Math.min(1.75,devicePixelRatio),Math.sqrt((ultra?8294400:3294000)/(innerWidth*innerHeight)),4096/Math.max(innerWidth,innerHeight));
   let w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);
   renderer.setSize(w,h,false);image.setSize(w,h);size.value.set(w,h);
   view.aspect=innerWidth/innerHeight;view.updateProjectionMatrix();return [w,h];
 }
 function draw(){
  renderer.setRenderTarget(image);renderer.render(world,view);
  renderer.setRenderTarget(null);renderer.render(screen,cam);
 }
 return {sizeTo,view,draw,base,renderer};
}
function haze(world,uniforms){
 let xyz=[],data=[];
 for(let i=0;i<55400;i++){
  let kind=i<194?3:i<16300?2:i<35500?1:0;
  xyz.push(R(),R(),R());data.push(kind,R(),R(),R());
 }
 let geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('data',new T.Float32BufferAttribute(data,4));
 let cloud=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader:`
  uniform vec4 mood;uniform float clock;uniform vec2 res;attribute vec4 data;
  varying vec3 colorV;varying float type;
  void main(){
    float t=clock;type=data.x;
    vec3 p=position;float k=position.z;
    float sz=1.;
    vec3 gold=vec3(1.85,.62,.093),blue=vec3(.053,.68,.95);
    float tw=.56+.44*sin(62.8*data.z+t*(1.+data.w*2.));
    vec3 c=mix(gold,blue,step(.69,data.y));
    if(type<.5){
      p=vec3((fract(p.x+t*.004)-.5)*34.,(fract(p.y+.012*t*k)-.5)*21.,k*23.-14.);
      c*=.32*tw*(.12+.83*k);sz=(.61+2.00*data.w);
      if(data.y>.985){type=4.;sz*=7.;c*=.31;}
      else if(data.w>.971){type=5.;sz*=4.;c*=2.1;}
    }else if(type<1.5){
      float a=6.283*p.x+t*(.058+.04*data.y);
      float r=4.58+sin(t*.34)*.25+(p.y-.5)*(1.63*pow(k,4.)+.06);
      p=vec3(r*cos(a)+mood.w*13.3,r*sin(a)+.26,-5.+sin(a*3.+t)*.55+k*.22);
      c=gold*tw*tw*mood.x*(.21+.68*data.w);
      sz=1.4+data.w*2.55;
    }else if(type<2.5){
      float u=fract(p.x+t*(.036+.009*k));
      float j=floor(7.*p.y);
      float h=sin(6.*u+data.w*.4+t*.63+j*.165);
      p=vec3((u-.5)*36.,-4.83+h*(.52+.31*k)+j*.121+.106*sin(36.*u+t+j)+.23*data.z,-8.+j*.9+k*.42);
      c=mix(vec3(1.7,.185,.028),vec3(2.,1.06,.174),k)*(.16+tw*.38);
      sz=1.36+data.y*2.86;
    }else{
      p=vec3((fract(p.x+.003*t+.013*sin(k*38.+t*.61))-.5)*37.,-5.6+fract(p.y+t*(.014+.015*data.z))*19.,-19.+k*18.);
      sz=(18.+27.*data.y)*(.68+1.13*k);
      c=gold*(.45+.61*tw)*(.56+.49*data.y);
    }
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    float scale=clamp(13./-eye.z,.41,3.)*res.y/950.;
    gl_PointSize=clamp(sz*scale,1.,132.);
    vec2 screen=gl_Position.xy/gl_Position.w;
    float clearText=(1.-smoothstep(.24,.56,mood.x));
    float readZone=(1.-smoothstep(.35,.72,abs(screen.x)))*(1.-smoothstep(.2,.6,abs(screen.y-.14)));
    if(type>=3.)c*=1.-.85*readZone*clearText;
    colorV=c*min(1.,sz*scale*.61)*(.16+.84*max(mood.x,1.-mood.y*.87));
  }`,fragmentShader:`
    varying vec3 colorV;varying float type;
    void main(){
     vec2 p=gl_PointCoord*2.-1.;
     float r=dot(p,p);
     float alpha=exp(-4.6*r);
     vec3 c=colorV;
     if(type==3.){
       float d=length(p*vec2(1.42,1.16));
       float mask=1.-smoothstep(.43,.48,d);
       c*=vec3(1.,.44,.122);
       alpha=.3*exp(-4.*r)+mask*(.59+.24*cos(p.x*35.)+.19*sin(p.y*7.));
       alpha+=.71*exp(-42.*r);
       if(abs(p.x)<.128&&abs(abs(p.y)-.4)<.045){alpha=1.23;c*=vec3(1.,1.75,2.);}
       if(abs(p.x)<.02&&p.y>.4&&p.y<.67)alpha=.51;
     }else if(type==4.)alpha=.62*exp(-3.*r)*(1.-smoothstep(.82,1.,r));
     else if(type==5.)alpha=exp(-56.*r)+.42*exp(-3.8*length(p)-55.*min(abs(p.x),abs(p.y)));
     gl_FragColor=vec4(c*alpha,1.);
    }`}));
 cloud.frustumCulled=false;world.add(cloud);return cloud;
}
export {universe,haze};
