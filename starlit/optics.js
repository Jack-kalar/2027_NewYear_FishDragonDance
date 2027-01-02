import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'
export {optics}
function optics(canvas){
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(32,16/9,.04,398)
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false})
 const target=new T.WebGLRenderTarget(8,8,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 let U={t:{value:0},res:{value:new T.Vector2(1,1)},heat:{value:0},chill:{value:0},shade:{value:0},focus:{value:0},aperture:{value:2},source:{value:target.texture},hue:{value:new T.Color()},hot:{value:new T.Vector3()},warp:{value:new T.Vector4(.5,.57,0,0)},flashGold:{value:0}}
 const vs=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,.99999,1.);}`
 const quad=(scene,frag)=>{
   let m=put(scene,new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:n2+`
   varying vec2 uv0;uniform float t,heat,chill,shade,focus,aperture,flashGold;uniform vec2 res;uniform vec3 hue,hot;uniform vec4 warp;uniform sampler2D source;
   `+frag,depthTest:false,depthWrite:false})))
   m.frustumCulled=false;m.renderOrder=-100
 }
 quad(scene,`
 void main(){
  vec2 p=(uv0-.5)*vec2(1.77778,1.);
  vec2 a=p*3.3-vec2(t*.029,0.);
  float f=neb(a+neb(a*1.3-.12*t));
  float smoke=neb(p*6.+f*3.4+t*.018-.27);
  vec3 c=vec3(.001,.003,.011)+vec3(.005,.012,.028)*pow(1.-uv0.y,1.75);
  c+=vec3(.001,.007,.021)*(f+.4*smoke)*smoothstep(1.,.14,length(p));
  c+=vec3(.029,.003,.002)*(1.4-uv0.y)*f*shade;
  c+=vec3(.018,.054,.143)*chill*(.12+.84*f)*smoothstep(.12,.99,uv0.y);
  c+=vec3(.131,.042,.009)*heat*pow(max(.0,1.-length(p-vec2(.3,.24))),3.)*(.11+smoke*1.3);
  c+=hue*hot.z*exp(-length(p-hot.xy)*5.)*(.07+smoke*.77);
  float curtain=smoothstep(22.3,26.1,t);
  vec2 dist=vec2(p.x-.036*(t-25.),p.y-.115-.091*p.x*p.x);
  float mist=exp(-dot(dist*vec2(2.1,7.7),dist*vec2(2.1,7.7)));
  c+=vec3(.044,.018,.014)*mist*curtain*max(0.,smoke*2.4-.57);
  gl_FragColor=vec4(c,1.);
 }`)
 const output=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 quad(output,`
 vec3 layer(vec2 u,float k){
  vec2 a=vec2(.43,-.43)*exp2(k)/res;
  return (textureLod(source,u+a.xy,k).rgb+textureLod(source,u+a.yx,k).rgb+textureLod(source,u+a.xx,k).rgb+textureLod(source,u+a.yy,k).rgb)*.25;
 }
 void main(){
  vec2 p=(uv0-.5)*vec2(16./9.,1.);
  float r=length(p);
  if(r>aperture){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  float l=clamp(log2(res.y/950.),-.89,1.4);
  float a=smoothstep(1.27,.5,aperture);
  vec2 u=uv0+p*dot(p,p)*.071*a;
  float hole=warp.z,tun=warp.w;
  vec2 dp=(uv0-warp.xy)*vec2(16./9.,1.);
  float hr=length(dp);
  float ang=atan(dp.y,dp.x);
  float rHorizon=hole*(.052+.195*tun*tun);
  if(hole>.001||tun>.001){
   float bend=hole*.024/max(hr*hr+.0048,.0068);
   float drag=hole*.46*exp(-hr*4.8);
   vec2 rDir=mat2(cos(drag),-sin(drag),sin(drag),cos(drag))*(dp/max(hr,.0001));
   u-=rDir*vec2(9./16.,1.)*min(bend,.17);
   u-=(uv0-warp.xy)*tun*.25*smoothstep(.04,.95,hr);
   u=clamp(u,.001,.999);
  }
  float k=max(0.,focus*4.9+l*focus+smoothstep(.36,.5,r)*a*1.18);
  vec3 c=textureLod(source,u,k).rgb;
  if(k>.1){
   c=mix(c,layer(u,k),clamp(k*.56,0.,1.));
  }else if(hole<.02&&tun<.02){
   vec2 px=1./res;
   vec3 blur4=(textureLod(source,u+vec2(px.x,0.),0.).rgb+textureLod(source,u-vec2(px.x,0.),0.).rgb+textureLod(source,u+vec2(0.,px.y),0.).rgb+textureLod(source,u-vec2(0.,px.y),0.).rgb)*.25;
   c=max(vec3(0.),c+clamp(c-blur4,-.055,.075)*.28);
  }
  vec3 glow=layer(u,2.15+l)*.24+layer(u,3.87+l)*.35+layer(u,5.6+l)*.53+layer(u,7.04+l)*.35;
  c+=max(glow-.025,0.)*vec3(.46,.395,.345)/(1.+c*2.75);
  if(hole>.001||tun>.001){
   // 100% seamless 360-degree Interstellar Gargantua event horizon + fluid spiral plasma (zero atan seam!)
   float rCore=hole*(.078+.22*tun*tun);
   float logR=log(max(hr,.018));
   vec2 unit=dp/max(hr,.0001);
   float sw1=logR*2.8-t*2.4;
   vec2 r1=mat2(cos(sw1),-sin(sw1),sin(sw1),cos(sw1))*unit;
   float f1=neb(r1*2.6+vec2(logR*1.4-t*1.8,logR*1.1+t*1.3));
   float f2=neb(r1*5.2+f1*2.2-vec2(t*1.5,logR*2.0-t*2.4));
   float plasma=pow(clamp(f1*.52+f2*.68,0.,1.),2.1);
   // Pure obsidian Schwarzschild event horizon shadow swallowing light cleanly at the center
   float coreMask=smoothstep(rCore*.86,rCore*1.05,hr);
   c*=mix(1.,coreMask,hole*(1.-.58*tun*tun));
   // Razor-crisp incandescent Doppler-beamed golden photon ring right outside the black shadow
   float doppler=.72+.44*cos(ang+.62-t*.9);
   float photon=exp(-pow((hr-rCore*1.06)/(.0065+.011*hole+.022*tun),2.));
   float halo=exp(-max(0.,hr-rCore*1.04)*9.5)*smoothstep(rCore*.88,rCore*1.08,hr)*(.35+1.45*plasma);
   vec3 ringCol=mix(vec3(1.52,.52,.05),vec3(2.55,1.98,.94),clamp(photon+.35*f2,0.,1.))*doppler;
   c+=ringCol*(photon*(2.15+1.1*tun)+halo*(1.15+.6*tun))*hole;
   // Seamless 360-degree golden hyperspace light-wisps rushing past the lens during traversal
   if(tun>.001){
    float sw2=logR*.65-t*1.1;
    vec2 r2=mat2(cos(sw2),-sin(sw2),sin(sw2),cos(sw2))*unit;
    float w1=neb(r2*3.8+f1*.9-unit*(t*4.6-logR*1.6));
    float w2=neb(r2*7.8-f2*1.1-unit*(t*6.8-logR*2.4));
    float wisps=pow(clamp(w1*.55+w2*.65,0.,1.),2.6)*smoothstep(rCore*.92,rCore*1.35+.24,hr);
    float depthGlow=exp(-abs(hr-rCore*1.28)*4.8)*(.45+.75*f1);
    vec3 tunCol=mix(vec3(1.48,.60,.08),vec3(2.48,1.92,1.08),w2);
    c+=tunCol*(wisps*1.75+depthGlow*.72)*tun;
   }
  }
  if(flashGold>.001){
   c+=vec3(1.88,1.36,.72)*flashGold*(.34+.82*exp(-hr*hr*2.4));
  }
  c*=1.15-.36*dot(p,p);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  c=pow(max(c,vec3(0.)),vec3(.455));
  c+=.011*(hash(gl_FragCoord.xy+floor(t*21.))-.5);
  c*=1.-a*.55*smoothstep(.7,1.,r/aperture);
  c+=a*vec3(.25,.31,.38)*(.82*exp(-abs(r-aperture+.004)*860.)+.147*exp(-abs(r-aperture+.011)*540.));
  gl_FragColor=vec4(c,1.);
 }`)
 function resize(high){let w=high?3840:Math.min(1920,Math.max(1280,Math.ceil(canvas.getBoundingClientRect().width*devicePixelRatio/16)*16));let h=w*9/16;target.setSize(w,h);renderer.setSize(w,h,false);U.res.value.set(w,h)}
 function render(){renderer.setRenderTarget(target);renderer.render(scene,lens);renderer.setRenderTarget(null);renderer.render(output,cam)}
 return {scene,lens,renderer,U,render,resize}
}
