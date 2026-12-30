'use strict';
Show.parade=(()=>{
  const {dots,T,PI,S,rand:R,tri:N,state:v,clamp}=Show;
  const {sin,cos,pow,sqrt,abs}=Math;
  const gold=[1,.53,.105],amber=[1,.26,.035],pearl=[1,.87,.54],red=[.93,.056,.015],ice=[.18,.77,1];
  const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
  function cubic(p,t){
    const a=1-t;
    return [0,1].map(i=>p[0][i]*a*a*a+3*p[1][i]*a*a*t+3*p[2][i]*a*t*t+p[3][i]*t*t*t);
  }
  function koi(){
    const d=[];
    const rad=u=>.013+.127*pow(Math.max(0,sin(PI*pow(u,.689))),.675)*(1-.69*u);
    function add(u,y,z,size,col,intensity,x1=0,y1=0,m=0,type=0){
      d.push(u,y,z,size,...col,intensity,x1,y1,m,type);
    }
    function scale(u,a,b,hot){
      if(u<.006||u>.996)return;
      const r=rad(u),y=r*sin(a),z=.8*r*cos(a);
      if(Math.hypot((u-.135)*.67,y+.024)<.024&&z>0)return;
      const edge=abs(sin(a)),side=cos(a)>0?1:.18;
      const color=hot?mix(gold,pearl,R()*.74):mix(red,amber,.05+.61*pow(edge,4));
      const glint=R()<.005;
      add(u,y,z,glint?14:(hot?1.75:1.34)*(.65+R()),color,b*side*(.64+pow(edge,4)*1.32)*(.45+R()),0,0,0,glint?1:0);
    }
    for(let j=0;j<26300;j++){
      const u=R(),a=T*R();scale(u,a,.51+R()*.28,R()<.046);
    }
    // Scalloped scales on both flanks, alternating rows follow the taper of the spine.
    for(let i=0;i<19;i++)for(let j=-6;j<=6;j++){
      const u=.223+.039*i+(j%2)*.018;
      const a=j*.242;
      for(let m=0;m<45;m++){
        const f=m/45;
        scale(u+sin(f*PI)*.034+N()*.002,a+(f-.5)*.473,.29+.25*sin(f*PI),true);
      }
    }
    for(let i=0;i<3300;i++){
      const u=R();
      scale(u,(R()<.5?PI/2:-PI/2)+N()*.13,.85,true);
    }
    for(let i=0;i<950;i++){
      const a=N()*1.58;
      scale(.206+.048*cos(a)+N()*.002,a,.97,true);
      scale(.04+.033*cos(a),a*.48,.72,true);
    }
    for(let i=0;i<760;i++){
      const a=R()*T,r=.0134+N()*.0024;
      add(.135+r*cos(a)*1.54,-.024+r*sin(a),.094,1.82,gold,.72);
    }
    for(let j=0;j<44;j++)add(.13+N()*.006,-.029+N()*.004,.096,2.3,pearl,1);
    // Each fan is a field of individually seeded rays. Their delay grows towards the free edge.
    function fan(u,y,curveA,curveB,rays,steps,hue,depth,loose){
      for(let j=0;j<rays;j++){
        const f=j/(rays-1),end=.99-R()*.16+sin(f*15)*.035;
        const line=curveA.map((pt,i)=>mix(pt,curveB[i],f));
        line[3][0]+=N()*.038;line[3][1]+=N()*.022;
        for(let k=0;k<steps;k++){
          const z=(k+R())/steps*end;
          const [x1,y1]=cubic(line,z);
          const rim=j%9===0||j===rays-1;
          const col=rim?mix(gold,pearl,.28+R()*.62):mix(hue,gold,pow(f,3)*.59);
          const diff=(.00075+.004*z*z)*loose;
          add(u,y,depth+.022*sin(z*3+f*3),rim?2.18:1.75,col,(rim?1.03:.54)*(1.12-z*.49)*(.45+R()),x1+N()*diff,y1+N()*diff,z,0);
        }
      }
    }
    fan(.987,0,[[0,0],[.103,-.121],[.029,-.316],[.23,-.343]],[[0,0],[.121,.01],[.15,-.126],[.378,-.135]],94,141,red,0,1);
    fan(.975,0,[[0,0],[.13,-.024],[.172,-.105],[.378,-.135]],[[0,0],[.136,.072],[.184,.171],[.31,.115]],79,122,amber,.03,1);
    fan(.23,.019,[[0,0],[.124,.011],[.127,.104],[.259,.131]],[[0,0],[.041,.141],[.015,.236],[.155,.25]],63,102,red,.098,1);
    fan(.29,-.064,[[0,0],[.092,-.151],[.112,-.132],[.27,-.098]],[[0,0],[.22,-.037],[.216,-.028],[.28,.006]],65,95,red,-.012,.93);
    fan(.64,.031,[[0,0],[.054,.02],[.121,.091],[.158,.14]],[[0,0],[.032,.127],[.071,.146],[.121,.16]],31,52,amber,0,.86);
    for(let side of [-1,1]){
      const curve=[[0,0],[-.069,.056],[-.055,.147],[.035,.134]];
      for(let j=0;j<520;j++){
        const z=j/520,[x1,y1]=cubic(curve,z);
        add(.016,.003,.015*side,1.55,pearl,.64,x1*(side>0?1:.55)+N()*.001,y1*side*.87,z*.28);
      }
    }
    // Veils of lights shed from the moving tail.
    for(let j=0;j<5700;j++){
      const w=R(),a=N(),s=R();
      add(.97,.002*N(),N()*.09,.9+R()*2.6,mix(amber,pearl,R()),(.21+.58*R())*(1-.78*w),.5*w,.32*w*a-.205*sin(w*4+s*.35),w*1.2);
    }
    return dots(d,`
      void main(){
        float u=pos.x;
        float phase=ctl.x;
        float a=u*2.76-.09;
        float b=phase-u*4.2;
        vec3 spine=vec3(-.347+.543*u,.132*sin(a)-.089+.046*u*sin(b),.113*u*cos(b));
        float angle=atan(.364*cos(a)+.046*(sin(b)-4.2*u*cos(b)),.543);
        float lead=info.z;
        vec2 wing=info.xy;
        wing.y+=lead*(.037*sin(phase-4.6-lead*3.+pos.z*12.)+.019*sin(phase*1.6+lead*5.2));
        wing.x+=lead*.027*cos(phase-lead*2.+1.4);
        vec3 p=spine+vec3(rot(angle)*vec2(0.,pos.y)+wing,pos.z+.061*lead*sin(phase+lead*5.));
        float f=ctl.w;
        p.xy+=f*vec2(cos(21.*u+pos.y*150.),sin(pos.w*23.+u*91.))*(.14+pos.w*.052);
        p.xy=rot(pose.w)*p.xy;
        p.x*=ctl.z;
        float perspective=1./(1.-p.z*.46);
        vec2 xy=pose.xy+p.xy*perspective*pose.z;
        float sparkle=.82+.29*sin(phase*2.22+pos.w*86.+u*256.);
        vec3 c=mix(tint.rgb,tint.bgr*vec3(.35,1.17,.97)+vec3(.022,.16,.08),extra.y);
        shine(xy,pos.w*clamp(sqrt(pose.z),.48,1.4)*perspective,c*tint.a*ctl.y*sparkle*(1.-f*.9),info.w);
      }`);
  }
  function dragon(){
    let d=[];
    function add(u,x,y,z,sz,c,b,kind=0){d.push(u,x,y,z,...c,b,sz,kind,R(),0)}
    for(let i=0;i<38500;i++){
      let u=pow(R(),1.13),a=T*R(),j=cos(154*u);
      const r=(.035+.008*j)*pow(1.-u,.4);
      const bright=j>.75||abs(sin(a))>.92;
      add(u,0,r*sin(a),r*cos(a),1.54+R(),bright?gold:amber,(cos(a)>0?.85:.41)*(bright?1.64:1.04));
    }
    for(let i=0;i<44;i++)for(let j=0;j<75;j++){
      const f=R(),u=i/44+.019*f;
      add(u,.011*f,(-.034-.043*sin(f*PI))*pow(1-u,.52),0,1.97,gold,.91);
    }
    function ellipse(x,y,rx,ry,c,lum,n){
      for(let i=0;i<n;i++){
        const a=T*R(),r=i%3===0?.96+.05*R():sqrt(R());
        add(0,x+rx*cos(a)*r,y+ry*sin(a)*r,R()*.04,2.14,i%3===0?pearl:c,i%3===0?.77:lum);
      }
    }
    function ribbon(p,w,c,n,flow=0){
      for(let i=0;i<n;i++){
        const f=R(),[x,y]=cubic(p,f);
        add(0,x+N()*w*(1-f),y+N()*w*(1-f),.01,1.93,c,.88,flow*f)
      }
    }
    ellipse(-.02,0,.075,.067,red,.49,3940);
    ellipse(-.107,.003,.059,.023,gold,.4,1210);
    ellipse(-.092,.05,.052,.012,amber,.41,670);
    for(let j=0;j<800;j++){
      const a=R()*T,r=.014+N()*.002;
      add(0,-.063+r*cos(a),-.027+r*sin(a),.056,2,pearl,.83);
    }
    for(let j=0;j<15;j++)ribbon([[.008,-.027],[.055,-.126],[.126,-.044],[.135+N()*.044,-.115+.011*j]],.012,j%2?amber:gold,310,.62);
    for(let j=0;j<10;j++)ribbon([[-.076,.046],[-.088,.119],[.006,.078],[.059+N()*.033,.128+N()*.031]],.008,gold,178,1.);
    for(let i of [0,.045]){
      ribbon([[-.037+i,-.051],[.004+i,-.093],[.061+i,-.091],[.077+i,-.172]],.011,pearl,530);
      ribbon([[.037+i,-.105],[.039+i,-.14],[.023+i,-.122],[.037+i,-.157]],.005,gold,141);
    }
    ribbon([[-.14,-.004],[-.22,-.159],[-.347,-.071],[-.22,.004]],.003,pearl,711,.69);
    ribbon([[-.141,.011],[-.18,.134],[-.295,.014],[-.286,.096]],.002,gold,610,1.);
    return dots(d,`
      void main(){
        float u=pos.x,b=ctl.x-u*15.;
        vec2 axis=vec2(u*1.97-.94,.116*sin(b)+.04*sin(7.*u-.4*ctl.x));
        float bend=atan(-1.74*cos(b)+.28*cos(7.*u-.4*ctl.x),1.97);
        vec2 p=axis+rot(bend*(u==0.?.4:1.))*vec2(pos.y,pos.z+.03*info.y*sin(time*5.+info.y*7.));
        float z=1.+.17*cos(u*10.-ctl.x*.47)+pos.w;
        p=pose.xy+rot(pose.w)*(p*pose.z*vec2(1.,z));
        shine(p,info.x*sqrt(pose.z)*z,tint.rgb*tint.a*ctl.y*(.74+.38*sin(info.z*201.+time*5.)),0.);
      }`);
  }
  const fish=koi(),long=dragon();
  function draw(){
    const {A,t,clock:now,idle,dx,dy}=v;
    const skinny=A<1, k=Math.min(1.19,A*.67);
    const breathe=now*1.6;
    let hero=idle?1:1-S(3.7,6.4,t);
    if(hero>.001){
      const swim=idle?0:S(.15,6.5,t);
      let size=(skinny?A*.81:k*.875)*(.987+.023*sin(breathe*.64))*(1-.39*swim);
      let x=(skinny?-.042:.245)*A-(skinny?.31:.55)*A*swim+.012*cos(now*.78)+.071*dx;
      let y=(skinny?.021:-.123)+sin(now*.89)*.017+.058*dy-.084*swim;
      fish.draw([x,y,size,-.084+.077*sin(now*.77)+.47*swim],[breathe,hero,1,S(4.6,6.1,t)]);
      if(!skinny&&idle)fish.draw([.069*A+.015*cos(now*.96),.073+.022*sin(now),.22*k,-.34],[now*2.5,.56,1,0],[0,1,0,0]);
    }
    if(!idle&&t<8.9){
      let alpha=S(1,3.7,t)*(1-S(7.55,8.89,t));
      if(alpha>0){
        let u=S(1.3,9.3,t), x=A*(1.10-1.19*u);
        long.draw([x,-.153+.026*sin(t),Math.min(1.02,.56*A+.093),-.036+.081*sin(t*.78)],[t*3.2,alpha,0,0]);
        if(t>3.4)fish.draw([A*(-.41+.22*(t-3.4)),.064+.054*cos(t*1.4),Math.min(A*.26,.36),-.31],[2.7*t,alpha*.84*S(3.4,4.55,t),-1,0],[0,1,0,0]);
      }
    }
  }
  return draw;
})();
