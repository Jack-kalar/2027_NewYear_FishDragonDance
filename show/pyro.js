'use strict';
Show.lights=(()=>{
  const {PI,T,rand:R,tri:N,S,dots,program,gl,state:v}=Show;
  function field(){
    let a=[];
    for(let i=0;i<13300;i++){
      const kind=i<125?3:i<3400?2:i<5020?1:0;
      a.push(R(),R(),R(),R(),R(),R(),R(),R(),kind,N(),R(),R());
    }
    return dots(a,`
      void main(){
        float k=info.x,f=pos.z,b=time,depthK=pow(f,3.);
        vec2 p=pos.xy-.5;
        float size=1.,shape=0.;
        vec3 col=vec3(1.);
        float pulse=.63+.37*sin(1.9*b+pos.w*75.);
        float sky=s(13.3,16.,t)*(1.-s(18.9,22.,t));
        float reveal=idle>0.?1.:1.-s(5.55,8.3,t);
        if(k==3.){
          p.y=.285-.87*fract(pos.y+b*(.012+depthK*.038));
          p.x=(fract(pos.x+b*.004+sin(b*.6+pos.y*61.)*.015)-.5)*A;
          p+=pointer*(.029+.042*f);
          float visibility=s(.29,.14,p.y)*s(-.55,-.39,p.y);
          float fade=(idle>0.?.83:1.)*(reveal+.31*s(21.,23.5,t));
          size=5.6+depthK*21.;
          col=vec3(1.,.47,.142)*(.44+.35*pulse)*visibility*fade*(.53+f);
          shape=3.;
        }else if(k==2.){
          float u=fract(pos.x+b*.034*(.48+pos.w));
          float arc=sin(u*6.7-b*.33+pos.w*.33);
          float wing=info.y*(.054+.061*arc);
          p=vec2((u-.5)*A,.1+arc*.078-.54*pow(u,5.)+.046*sin(12.*u+b*.57)+wing);
          p.y+=.026*pos.y+.095*pow(abs(info.y),4.)*sin(33.*f);
          p+=pointer*.041;
          size=1.35+f*2.5;
          shape=tint.z>.974?1.:0.;
          if(shape>.5)size*=4.;
          col=mix(vec3(1.,.29,.043),vec3(1.,.86,.36),tint.r)*(.26+.53*pulse)*reveal;
          if(pos.y>.74){col=vec3(.031,.46,.79)*(.24+.46*pulse)*reveal;p.y+=.061*cos(3.*u+b*.47);}
        }else if(k==1.){
          p.x=(fract(pos.x+.019*b+sin(pos.y*54.+b*.8)*.033)-.5)*A;
          p.y=fract(pos.y-(.03+.066*f)*b)-.5;
          p+=pointer*depthK*.18;
          size=.96+3.2*depthK;
          col=mix(vec3(1.,.16,.036),vec3(1.,.79,.3),tint.x)*(.13+.83*pulse)*s(.42,.1,p.y);
          if(tint.z>.934){size*=5.;shape=2.;col*=.31;}
          else if(tint.z>.909){size*=5.;shape=1.;}
          col*=mix(1.,.18,sky)*(.36+.59*reveal);
        }else{
          p=vec2((fract(pos.x+.0016*b)-.5)*A,fract(pos.y+.0011*b)-.5);
          p=rot(-.45*sky)*p*(1.+sky*depthK*1.3);
          size=.5+depthK*1.52;
          shape=tint.g>.984?1.:0.;
          if(shape>.5)size*=7.;
          col=mix(vec3(.22,.6,.92),vec3(1.,.78,.4),tint.z)*(.12+.55*pulse)*s(.22,-.01,p.y);
          p+=pointer*(.024+.06*pos.z);
        }
        if(idle>0.&&A>1.)col*=.26+.74*max(s(-.04,.119,p.x/A),s(.24,.027,abs(p.y+.095)));
        if(idle>0.&&A<=1.)col*=.28+.72*s(-.36,-.12,p.y);
        shine(p,size,col,shape);
      }`);
  }
  const dust=field();
  const lineShader=program(`
    layout(location=0) in vec4 dir;
    layout(location=1) in vec4 param;
    layout(location=2) in vec4 seed;
    out vec3 rgb;out vec2 distanceUV;
    flat out float span;
    // A shell expands through three dimensions. All points in a strand share the same launch.
    vec3 rocket(float age){
      float reach=(1.-exp(-2.62*age))*param.x;
      vec3 p=dir.xyz*reach;
      p.y+=age*age*ctl.w;
      p.x+=age*age*.033;
      return p;
    }
    vec2 projectShell(vec3 p){
      float z=1./max(.17,1.-p.z*extra.x);
      return pose.xy+rot(extra.y)*p.xy*pose.z*z;
    }
    vec2 projectIron(vec3 p){
      float pitch=ctl.w;
      vec2 q=vec2(p.x,p.z*sin(pitch)-p.y*cos(pitch));
      float z=p.z*cos(pitch)+p.y*sin(pitch);
      return pose.xy+rot(extra.y)*q*pose.z*clamp(1.+.041*z,.6,1.6);
    }
    vec3 spark(float age,float phase,float mode){
      float az=phase+(dir.w>.5?3.14159:0.);
      float a=az+.85+dir.x*.48+param.z*.37;
      float speed=(.58+.86*param.z)*13.55;
      float rad=(1.-exp(-age*.91))/.91;
      vec3 p=vec3(1.74*cos(az),1.65+.38*sin(az*1.35),1.74*sin(az));
      p+=rad*vec3(speed*cos(a),dir.y*4.42+2.51+sin(2.*az)*2.5,speed*sin(a));
      if(mode>1.5){
        float v=1.-abs(dir.y)*.87;
        float q=param.w*TAU;
        p=vec3(cos(q)*v,1.-v*v*.56,sin(q)*v)*rad*ctl.z*(.91+.29*param.z);
        p.y+=1.74+rad*dir.z*1.23;
      }
      p.y-=5.27*age*age;
      return p;
    }
    void main(){
      int j=gl_VertexID%6;
      float x=j==1||j==2||j==4?1.:-1.,y=j==2||j==4||j==5?1.:-1.;
      float width=1.,lum=1.,life=1.;
      vec2 a,b;
      vec3 color;
      if(ctl.x<.5){
        float age=pose.w;
        life=(.67+.51*param.y)*ctl.y;
        float k=float(gl_VertexID/6)/9.;
        float trail=extra.z;
        float a1=max(0.,age-k*trail);
        float a0=max(0.,age-(k+.112)*trail);
        a=projectShell(rocket(a1));b=projectShell(rocket(a0));
        float cool=s(0.,life,a1);
        vec3 core=mix(vec3(1.,.82,.53),vec3(1.,.96,.83),param.w);
        vec3 theme=ctl.z<.5?vec3(1.,.51,.114):ctl.z<1.5?vec3(1.,.072,.045):
                   ctl.z<2.5?vec3(.073,.47,1.):ctl.z<3.5?vec3(.069,1.,.79):
                   ctl.z<4.5?vec3(1.,.73,.215):vec3(.69,.175,1.);
        color=mix(mix(theme,seed.xyz,param.w>.9?.63:.09),core,.22*s(.7,1.,param.w)+.42*s(.065,0.,a1));
        if(param.x<.66)color=mix(color.bgr,vec3(1.,.62,.15),.32);
        color=mix(color,vec3(1.,.198,.035),.62*cool*cool);
        float flicker=.67+.33*cos(time*44.+param.x*987.+k);
        lum=(1.-s(.5*life,life,a1))*(.61+.39*flicker)*pow(1.-k,2.17)*(.61+.81*param.w);
        lum*=extra.w*(k<.05?1.43:.68);
        width=(.83+param.z*1.14)*(1.-k*.6)*(k<.05?1.31:1.)*clamp(sqrt(pose.z*3.6),.74,2.3);
        if(a1<.001)lum=0.;
      }else{
        float age=ctl.x<1.5?fract(param.y+.92*t)*1.087:pose.w-.079*param.y;
        float born=t-age;
        float angle=born*6.28+.45*sin(born*4.);
        vec3 p1=spark(max(0.,age),angle,ctl.x);
        vec3 p0=spark(max(0.,age-.029-.045*seed.w),angle,ctl.x);
        a=projectIron(p1);b=projectIron(p0);
        life=ctl.x<1.5?.43+.69*param.x:.81+1.22*param.x;
        color=mix(vec3(1.,.095,.006),vec3(1.,.628,.178),exp(-max(0.,age)*2.05));
        width=(.64+1.09*seed.w)*extra.x;
        lum=(.22+.81*param.w)*s(life,.12,age)*(.39+.59*s(.025,.38,age))*(.73+.27*sin(t*32.+dir.x*78.))*extra.w;
        if(p1.y<-.17||age<0.)lum=0.;
        lum*=s(.24,.8,length(p1.xz));
      }
      vec2 delta=b-a;
      float r=max(.63/H,width/900.);
      vec2 unit=length(delta)>.000001?normalize(delta):vec2(1.,0.);
      gl_Position=ndc((x<0.?a:b)+(x*unit+y*vec2(-unit.y,unit.x))*r*1.53);
      rgb=color*lum*min(1.,width*H/730.);
      if(lum<.009)gl_Position=vec4(3.,3.,0.,1.);
      span=length(delta)/r;
      distanceUV=vec2((x<0.?0.:span)+x*1.53,y*1.53);
    }`,`
    in vec3 rgb;in vec2 distanceUV;flat in float span;out vec4 color;
    void main(){
      float x=distanceUV.x;
      vec2 q=vec2(x-clamp(x,0.,span),distanceUV.y);
      color=vec4(rgb*exp(-2.39*dot(q,q))*(1.-.48*clamp(x/max(span,.001),0.,1.)),1.);
    }`);
  const colors=[[1,.49,.097],[1,.113,.083],[.103,.55,1],[.11,1,.81],[1,.78,.37],[.8,.29,1]];
  const a=[];
  for(let j=0;j<12600;j++){
    let z=R()*2-1,angle=T*R(),r=Math.sqrt(1-z*z);
    let color=colors[j%colors.length];
    a.push(r*Math.cos(angle),r*Math.sin(angle),z,R(),(R()<.23?.5:1)*(.88+.22*R()),R(),R(),R(),...color,R());
  }
  // A single GPU instance emits a complete trail, with no per-frame allocations per spark.
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const data=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,data);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);
  for(let i=0;i<3;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(i,1);
  }
  gl.bindVertexArray(null);
  function lines(p,c,e,n,num){
    lineShader.use(p,c,e);
    gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLES,0,num,n);gl.bindVertexArray(null);
  }
  const cloud=[];
  for(let j=0;j<135;j++)cloud.push(N(),N(),R(),R(),R(),R(),R(),R(),0,0,0,0);
  const flash=dots(cloud,`
    void main(){
      float age=pose.w;
      float f=exp(-age*2.35);
      vec2 p=pose.xy+pose.z*(.051+.51*age)*pos.xy;
      vec3 c=ctl.rgb*ctl.w*f*(.024+.055*tint.x);
      if(gl_VertexID==0){c=ctl.rgb*ctl.w*exp(-age*13.)*1.5;p=pose.xy;}
      shine(p,(47.+136.*pos.w)*pose.z*2.4,c,2.);
    }`);
  const schedule=[
    [14.71,-.18,.327,.22,0,1.96],[15.21,.215,.31,.28,1,1.94],
    [15.84,-.056,.41,.46,2,2.74],[16.46,.23,.277,.22,3,2.1],
    [16.94,-.235,.326,.25,5,1.98],[17.39,.032,.445,.419,2,2.22],
    [18.32,-.248,.395,.324,1,2.61],[18.54,.248,.302,.28,3,2.42],
    [19.04,-.034,.437,.535,4,2.65],[19.86,.347,.46,.294,1,2.1],
    [20.1,-.318,.32,.26,0,2.16],[21.04,.245,.372,.165,2,1.9],
    [23.5,-.39,.37,.126,0,2.1],[24.47,.405,.41,.152,3,2.13],
    [26.14,-.377,.32,.142,2,2.2],[27.62,.345,.236,.172,0,2.34],
    [28.01,-.347,.232,.166,1,2.49],[28.89,.416,.405,.122,4,2.05],
    [29.02,-.423,.416,.11,4,1.97]
  ];
  const manual=[];
  function burst(x,y){
    manual.push({x,y,start:v.real,size:.138+R()*.157,color:Math.floor(R()*6)});
    if(manual.length>11)manual.shift();
  }
  function shell(age,x,y,r,color=0,life=2.3,alpha=1,fly=0){
    if(age<=0||age>life*1.21+.4)return;
    const p=[x,y,r,age],rgb=colors[color];
    const amount=Math.round(91+Math.min(1,r*2.32)*259);
    flash.draw(p,[...rgb,.62*alpha]);
    lines(p,[0,life,color,.062+.051*fly],[.27+fly*.58,fly*.29,.41+.28*fly,alpha],amount,54);
  }
  const hits=[8.48,10.18,11.87,13.46];
  function draw(stage){
    let {t,A,clock:now,idle,dx,dy}=v;
    dust.draw();
    if(idle){
      const q=now%7.4;
      shell(q+.61,.32*A,-.272,.129,0,2.54,.68);
      shell((q+3.88)%7.4,.069*A,-.293,.097,1,2.4,.52);
      shell((q+5.39)%7.4,.413*A,.011,.094,2,1.69,.57);
    }
    if(t>=6.8&&t<15.85){
      const {x,y,scale,pitch,bank}=stage;
      const k=S(6.8,8.12,t)*(1-S(14.59,15.85,t));
      lines([x,y,scale,0],[1,0,0,pitch],[1.04,bank,0,k],8350,6);
      hits.forEach((start,i)=>{
        let age=t-start;
        if(age>0&&age<2.2){
          lines([x,y,scale,age],[2,0,12.5+i*1.14,pitch],[.89,bank,0,k],6480,6);
          flash.draw([x,y-1.76*scale,.193,age],[1,.32,.061,k]);
        }
      });
    }
    const offset=S(15.1,17.75,t)*(1-S(19.8,21.8,t));
    for(const [ts,x,y,r,col,life] of schedule){
      let age=t-ts,fly=(ts===15.84||ts===17.39||ts===19.04)?S(.09,1.91,age):0;
      let px=x*A*(1+fly*.56)+.06*dx,py=y-.5+age*offset*.071+.06*dy;
      let fade=(ts<21?1-S(21.,22.4,t):1)*(ts>21?.72:1);
      if(A<1&&ts>=21){py-=.115;fade*=.49}
      if(t>14.35)shell(age,px,py,r*(1+fly*1.63)*(ts>21?Math.min(A,1):1),col,life,fade,fly);
    }
    for(const q of manual)shell(v.real-q.start,q.x*A,q.y,q.size,q.color,1.93);
  }
  return {draw,burst,schedule,hits};
})();
