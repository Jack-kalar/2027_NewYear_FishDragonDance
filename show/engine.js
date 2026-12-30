'use strict';
const Show=(()=>{
  const canvas=document.querySelector('#night');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'high-performance'});
  if(!gl){document.querySelector('#problem').hidden=false;throw new Error('WebGL 2 unavailable')}
  const PI=Math.PI,T=PI*2,clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
  const S=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
  let seed=24971;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tri=()=>rand()+rand()-1;
  const state={A:1,W:1,H:1,t:0,clock:0,idle:true,quality:1,dx:0,dy:0};
  const version='#version 300 es\nprecision highp float;\n';
  const common=`
    uniform vec4 world;  // aspect, height in pixels, playhead, continuous time
    uniform vec4 view;   // horizontal, vertical, intro, waterline
    uniform vec4 pose;
    uniform vec4 ctl;
    uniform vec4 extra;
    #define A world.x
    #define H world.y
    #define t world.z
    #define time world.w
    #define idle view.z
    #define water view.w
    #define pointer view.xy
    const float TAU=6.28318530718;
    float sat(float x){return clamp(x,0.,1.);}
    float s(float a,float b,float x){float k=sat((x-a)/(b-a));return k*k*(3.-2.*k);}
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float noise(vec2 x){vec2 i=floor(x),u=fract(x); u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
    vec4 ndc(vec2 p){return vec4(2.*p.x/A,-2.*p.y,0.,1.);}
  `;
  function program(v,f){
    const p=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,version+common+source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p,sh);gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    const names={};
    function loc(n){return names[n]??(names[n]=gl.getUniformLocation(p,n))}
    return {p,loc,use(pose=[0,0,1,0],ctl=[0,0,0,0],extra=[0,0,0,0]){
      gl.useProgram(p);
      const {A,H,t,clock,dx,dy,idle,water}=state;
      gl.uniform4f(loc('world'),A,H,t,clock);
      gl.uniform4f(loc('view'),dx,dy,idle?1:0,water);
      gl.uniform4fv(loc('pose'),pose);gl.uniform4fv(loc('ctl'),ctl);gl.uniform4fv(loc('extra'),extra);
    }};
  }
  // All scenery lives in viewport-height units. Receding particles shrink with depth.
  const dotVert=`
    layout(location=0) in vec4 pos;
    layout(location=1) in vec4 tint;
    layout(location=2) in vec4 info;
    out vec3 rgb; out float type;
    void shine(vec2 xy,float size,vec3 c,float shape){
      gl_Position=ndc(xy);
      float d=size*H/900.;
      rgb=c*min(1.,d*.73);type=shape;
      gl_PointSize=clamp(d,1.25,160.);
      if(size<=0.||max(max(c.r,c.g),c.b)<.003)gl_Position=vec4(3.,3.,0.,1.);
    }
  `;
  const dotFrag=`
    in vec3 rgb; in float type; out vec4 color;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);
      float a=exp(-3.8*d)*s(1.,.6,d);
      if(type>2.5){
        q.y*=.76;
        float rim=abs(q.x)*(.96+.27*q.y);
        float mask=(1.-s(.30,.38,rim))*(1.-s(.39,.46,abs(q.y)));
        vec3 silk=mix(rgb*vec3(.86,.22,.18),rgb,s(.44,-.3,-q.y));
        color=vec4(silk*mask*(.7+.2*cos(q.x*26.)) + rgb*vec3(1.,.32,.12)*(.35*exp(-3.*d)+.56*exp(-85.*(q.y-.23)*(q.y-.23)-38.*q.x*q.x)),1.);
        return;
      }
      if(type>1.5) a=exp(-5.*d)*s(1.,.64,d);
      else if(type>.5){
        vec2 b=abs(q);a=exp(-75.*d)+.39*exp(-4.*(b.x+b.y)-63.*min(b.x,b.y));
      }
      color=vec4(rgb*a,1.);
    }`;
  function geometry(shader,data,layout,mode=gl.POINTS,dynamic=false){
    const vao=gl.createVertexArray(),buf=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    const verts=data instanceof Float32Array?data:new Float32Array(data);
    gl.bufferData(gl.ARRAY_BUFFER,verts,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
    const stride=layout.reduce((a,b)=>a+b,0);
    let off=0;
    layout.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,off*4);off+=n});
    gl.bindVertexArray(null);
    return {count:verts.length/stride,shader,
      replace(v){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,v,gl.DYNAMIC_DRAW);this.count=v.length/stride},
      draw(p,c,e,n=this.count,start=0){
        shader.use(p,c,e);
        gl.bindVertexArray(vao);gl.drawArrays(mode,start,n);gl.bindVertexArray(null);
      }};
  }
  function dots(data,code){return geometry(program(dotVert+code,dotFrag),data,[4,4,4])}
  function texture(unit){
    const tex=gl.createTexture();bind(tex,unit);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    return tex;
  }
  function bind(tex,id){gl.activeTexture(gl.TEXTURE0+id);gl.bindTexture(gl.TEXTURE_2D,tex)}
  const sky=texture(1),ink=texture(2),raw=texture(0);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const fb=gl.createFramebuffer();
  const img=new Image();
  img.src=window.lakeImage;
  const ready=img.decode().then(()=>{
    bind(sky,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    window.lakeImage=null;
  });
  function resize(){
    let d=Math.min(devicePixelRatio||1,2,Math.sqrt(2450000/(innerWidth*innerHeight)))*state.quality;
    let w=Math.max(2,Math.round(innerWidth*d)),h=Math.max(2,Math.round(innerHeight*d));
    if(w===state.W&&h===state.H)return;
    state.W=canvas.width=w;state.H=canvas.height=h;state.A=w/h;
    bind(raw,0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,raw,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cannot create light buffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
  }
  const composite=program(`
    out vec2 tex;
    void main(){tex=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(tex*2.-1.,0,1);}
  `,`
    uniform sampler2D city,particles,foreground;
    in vec2 tex;out vec4 color;
    vec3 soft(vec2 u,float level){
      vec2 d=vec2(.55,-.55)*exp2(level)/vec2(H*A,H);
      return .25*(textureLod(particles,u+d.xx,level).rgb+textureLod(particles,u+d.xy,level).rgb+
                  textureLod(particles,u+d.yx,level).rgb+textureLod(particles,u+d.yy,level).rgb);
    }
    void main(){
      vec2 uv=vec2(tex.x,1.-tex.y),q=(uv-.5)*vec2(A,1.);
      float p=uv.y-water;
      float f=ctl.x;
      float x=.5+q.x*.475/max(.96,A*.52)/pose.z+pose.x+pointer.x*.035;
      float y=.696+p/pose.z+q.x*pose.w;
      float shimmer=0.;
      vec2 ripple=vec2(0.);
      if(p>-.01){
        float v=clamp(p*6.,0.,1.);
        float waves=noise(vec2(q.x*37.+time*.61,p*385.+time*1.96));
        float chop=noise(vec2(q.x*96.-time*1.3,p*714.-time*3.1));
        shimmer=(waves-.5)+.55*(chop-.5);
        ripple=vec2(.026*shimmer,(chop-.5)*.008)*v;
      }
      vec2 tc=vec2(1.-abs(1.-mod(x,2.)),max(.002,y))+ripple*.33;
      vec3 cityLight=texture(city,tc).rgb;
      cityLight*=vec3(.84,.82,.89)*(.92+.07*noise(vec2(floor(x*290.),time*1.43)));
      float land=s(.378,.627,y);
      vec2 mistP=vec2(q.x*.9,q.y*1.25);
      float n=noise(mistP*3.+time*.015)+noise(mistP*7.-time*.027)*.45+noise(mistP*18.+time*.025)*.18;
      vec3 mist=vec3(.005,.027,.058)+vec3(.017,.096,.117)*(.15+n*n)*exp(-pow(abs(uv.y-.45),2.)*6.);
      mist+=vec3(.048,.007,.047)*smoothstep(.12,.5,uv.y)*n;
      mist=mix(mist,vec3(.031,.013,.045)+mist*.42,f*.69);
      vec2 rel=q-vec2(min(.21*A,.39),-.109);
      float h=dot(rel,rel);
      mist+=idle*(vec3(.106,.025,.009)*exp(-h*8.)+vec3(.006,.077,.078)*exp(-h*3.)*n);
      vec3 bg=mix(mist,cityLight,land);
      bg+=vec3(.18,.067,.019)*exp(-74.*pow(abs(y-.667),2.))*n;
      if(p>0.){
        vec3 deep=vec3(.012,.028,.055)+(.082+.094*shimmer)*vec3(1.,.315,.115)*n+vec3(.019,.034,.051)*shimmer;
        bg=mix(bg,deep,s(.084,.303,p));
      }
      bg*=mix(.97, .61, idle*(1.-s(.1,.6,uv.x))*(1.-s(.5,.8,uv.y)));
      vec4 fg=texture(foreground,uv);
      bg=mix(bg,fg.rgb,fg.a);
      vec3 light=textureLod(particles,tex,0.).rgb;
      vec3 glow=.43*soft(tex,1.7)+.63*soft(tex,3.2)+.92*soft(tex,4.7)+1.08*soft(tex,6.);
      float wet=s(.0,.024,p);
      if(wet>0.){
        vec2 refl=vec2(uv.x,1.-water+p*1.43)+ripple*vec2(.75,3.6);
        vec3 reflection=.4*textureLod(particles,refl,2.35).rgb+.97*textureLod(particles,refl,4.5).rgb;
        bg+=wet*(.52+shimmer*.82)*reflection*vec3(1.,.84,.76);
      }
      vec3 halo=vec3(1.,.62,.32)*exp(-h*18.)*idle;
      vec3 rad=light*1.24+glow*vec3(1.04,.91,.78)+halo*.048;
      vec3 result=bg+(1.-exp(-rad*1.33))*(1.-bg*.6);
      result+=vec3(.19,.15,.109)*max(0.,rad.r-.81);
      result+=vec3(.055,.108,.17)*max(0.,rad.b-.68);
      result*=1.-.25*dot(uv-.5,uv-.5);
      result+=.013*(hash(gl_FragCoord.xy)-.5);
      color=vec4(result,1.);
    }
  `);
  gl.useProgram(composite.p);
  ['particles','city','foreground'].forEach((k,i)=>gl.uniform1i(composite.loc(k),i));
  function begin(){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  }
  function finish(layer,x,zoom,bank,fire){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);
    bind(raw,0);gl.generateMipmap(gl.TEXTURE_2D);
    bind(sky,1);bind(ink,2);
    if(layer)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
    composite.use([x,0,zoom,bank],[fire,0,0,0]);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {gl,canvas,PI,T,clamp,S,rand,tri,state,geometry,program,dots,ready,resize,begin,finish};
})();
