'use strict';
Show.scenery=(()=>{
  const {S,PI,T,rand:R,state:v}=Show;
  const {sin,cos,abs}=Math;
  const layer=document.createElement('canvas'),g=layer.getContext('2d');
  // A marching crowd with independent gait cycles and lanterns attached to the walkers.
  const robes=['#111421','#241520','#36161a','#631819','#0b1924','#271e2a','#82241c','#111827'];
  const crowd=Array.from({length:235},(_,i)=>({
    x:R()*2.55,depth:i/235,step:T*R(),h:.73+.36*R(),robe:robes[Math.floor(R()*8)],
    pace:(R()<.37?-1:1)*(.027+.029*R()),lamp:R()<.31,bun:R()<.36
  }));
  function oval(x,y,w,h,fill,stroke,r=.001){
    g.beginPath();g.ellipse(x,y,w,h,0,0,T);
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=r;g.stroke()}
  }
  function rod(a,b,w,color){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();
    g.moveTo(...a);g.lineTo(...b);g.stroke();
  }
  function glow(x,y,r,c){
    const h=g.createRadialGradient(x,y,0,x,y,r);
    h.addColorStop(0,c);h.addColorStop(1,'#f64a0600');
    g.fillStyle=h;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function lamp(x,y,r){
    glow(x,y,r*3.43,'#ff5603ad');
    oval(x,y,r,r*1.09,'#ec3911','#fe9c34',r*.09);
    oval(x,y,r*.6,r*1.03,'#fa6d16','#ffac48',r*.083);
    oval(x,y,r*.28,r*.91,'#ffc759');
    rod([x,y+r],[x,y+r*1.81],r*.17,'#ff991c');
    rod([x-r*.42,y-r],[x+r*.42,y-r],r*.26,'#fbb44d');
  }
  function bridge(t,A){
    const appear=S(.06,1.35,t)*(1-S(5.37,6.99,t));
    const zoom=.89+.12*t,offset=.093*t-.207+v.dx*.12;
    const base=.48-.208*S(.05,2.,t)+.32*S(4.8,7.,t)+.05*v.dy;
    const road=x=>base+zoom*.165*x*x;
    g.save();g.globalAlpha=appear;
    g.translate(A/2,.5);
    g.beginPath();
    for(let i=-90;i<=90;i++){
      const x=i*.02;
      g.lineTo(x,road(x));
    }
    for(let i=90;i>=-90;i--){
      const x=i*.02;
      g.lineTo(x,road(x)+zoom*(.046+.065*x*x));
    }
    g.closePath();g.fillStyle='#150f18';g.fill();
    g.strokeStyle='#d78239';g.lineWidth=.0025;g.stroke();
    for(let j=-26;j<26;j++){
      const x=j*.105*zoom-offset,y=road(x),w=.105*zoom;
      if(abs(x)>A*.5+w)continue;
      rod([x,y+.004],[x,y-.116*zoom],.0038*zoom,'#392026');
      const d=j%2===0?.108:.117;
      rod([x-w*.28,y-.11*zoom],[x+w*.28,y-.11*zoom],.003*zoom,'#fda847');
      for(let k of [-1,1])lamp(x+k*w*.209,y-(d-.019)*zoom,.0093*zoom);
      rod([x,y-.11*zoom],[x+w,y+.018*x*zoom-.11*zoom],.0009,'#7e4828');
    }
    g.lineCap='round';
    for(let z of crowd){
      const x=((z.x+t*z.pace+3.825-offset/zoom)%2.55-1.275)*zoom;
      if(abs(x)>A*.5+.1)continue;
      const p=t*6.7+z.step,y=road(x)+zoom*(z.depth*.027-.007-.003*abs(sin(p)));
      const h=z.h*zoom*(.043+.024*z.depth),stride=sin(p)*h*.131;
      for(let sign of [-1,1])rod([x+sign*.045*h,y-h*.36],[x+sign*stride,y],h*.083,'#090911');
      rod([x,y-.34*h],[x,y-.7*h],h*.252,z.robe);
      rod([x-.13*h,y-.29*h],[x-.09*h,y-.702*h],h*.019,'#ff994459');
      oval(x,y-.877*h,.112*h,.135*h,'#100d17','#eb9a524d',h*.014);
      if(z.bun)oval(x,y-1.01*h,h*.061,h*.067,'#160f15');
      const dx=(z.pace>0?1:-1)*h,hand=[x+.23*dx-stride*.4,y-h*(z.lamp?.638:.396)];
      rod([x,y-.697*h],hand,.084*h,z.robe);
      if(z.lamp){
        const a=hand[0]+.08*dx+.071*h*cos(p*.5),b=y-h*(1.16+.065*sin(p));
        rod(hand,[a,b],.018*h,'#ac6830');
        lamp(a,b,h*.106);
      }
    }
    for(let j=-39;j<39;j++){
      const x=j*.065*zoom-offset,y=road(x),w=.065*zoom;
      if(abs(x)>A*.5+w)continue;
      rod([x,y+.026*zoom],[x,y-.003*zoom],.005*zoom,'#8c3816');
      rod([x,y-.002*zoom],[x+w,road(x+w)-.002*zoom],.004*zoom,'#db7124');
      oval(x,y-.003*zoom,.0028*zoom,.0028*zoom,'#ffe398');
    }
    g.restore();
  }
  function platform({x,y,pitch,scale,bank},t,k,A){
    g.save();g.globalAlpha=k;g.translate(x+A*.5,y+.5);g.rotate(bank);g.scale(scale,scale);
    const c=cos(pitch),s=sin(pitch);
    const project=(x,y,z)=>{let depth=1+.041*(z*c+y*s);return [x*depth,(z*s-y*c)*depth]};
    g.lineCap='round';
    glow(0,-1,8.8,'#ff5c0042');
    oval(0,.18,4.6,4.6*s+.16,'#0e0b10','#a63b12',.055);
    oval(0,0,4.6,4.6*s,'#291216','#ff8f2b',.041);
    for(let j=1;j<=6;j++)oval(0,0,4.49-j*.334,(4.49-j*.334)*s,null,'#9c461e88',.028);
    for(let j=0;j<96;j++){
      const a=T*j/96;
      oval(cos(a)*4.54,sin(a)*4.54*s,.033,.026,'#ffbf53');
    }
    // The poles and the iron share an emission angle, including the irregular spin speed.
    const az=t*T+.45*sin(t*4),knee=.175*sin(t*7);
    const hip=project(0,.88+knee,0),neck=project(.063,1.59+knee,0);
    for(let a of [az,az+PI]){
      const end=project(1.74*cos(a),1.65+.38*sin(a*1.35),1.74*sin(a));
      const hand=project(.63*cos(a),1.47+knee,.63*sin(a));
      const foot=project(.51*cos(a+.55),0,.51*sin(a+.55));
      rod(hip,foot,.215,'#130e16');
      rod(hand,end,.045,'#e78838');
      rod(neck,hand,.185,'#672319');
      glow(...end,.92,'#ffae2f');
      oval(...end,.115,.115,'#ffec9a');
    }
    rod(hip,neck,.49,'#180d16');
    rod([hip[0]-.196,hip[1]],[hip[0]+.22,hip[1]],.133,'#d34514');
    oval(...project(.071,1.86+knee,0),.193,.22,'#100d14','#f69b50',.026);
    g.restore();
  }
  let used=false;
  function compose(){
    const {t,A,W,H,idle,dx,dy}=v;
    const sink=S(5.43,8.68,t),rise=S(8.24,13.9,t),sky=S(14.05,16.74,t)*(1-S(19.3,22.06,t));
    const fire=S(6.8,8.12,t)*(1-S(14.59,15.85,t));
    const drift=S(0,6.7,t);
    v.water=.808-.102*drift-.604*sink+.462*rise+1.01*sky+.232*S(19.77,22.4,t)+dy*.019;
    const site={x:dx*.041+.105*sin(t*.78)*fire,y:-.057+.267*rise+.064*dy+.45*sky,
      scale:Math.min(.055,.085*A)*(.51+.49*rise+.14*sin((t-6)*.53)),pitch:1.239-.96*rise,bank:-.128+.172*rise};
    const drawing=!idle&&t>0&&t<15.85;
    let texture=null;
    if(drawing||!used){
      const res=drawing?Math.min(1,1190/H):0;
      const w=drawing?Math.floor(W*res):1,h=drawing?Math.floor(H*res):1;
      if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
      g.setTransform(h,0,0,h,0,0);g.clearRect(0,0,A+1,2);
      if(t<7&&drawing)bridge(t,A);
      if(fire>0)platform(site,t,fire,A);
      texture=layer;
    }
    used=!drawing;
    Show.begin();Show.parade();Show.lights.draw(site);Show.drones.draw();
    Show.finish(texture,-.052*drift+.077*rise+.025*sky,1+.173*drift+.093*rise-.204*sky,.016*sin(t*.79),fire);
  }
  return compose;
})();
