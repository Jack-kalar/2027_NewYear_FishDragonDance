'use strict';
Show.drones=(()=>{
  const {dots,state:v,rand:R}=Show;
  const surface=document.createElement('canvas');
  surface.width=1216;surface.height=228;
  const ink=surface.getContext('2d',{willReadFrequently:true});
  // Read a lattice of lights from the glyphs. Sorting into columns keeps most flights short.
  function lettering(text,year=false){
    const chars=Array.from(text),z=year?103:194;
    ink.clearRect(0,0,1216,228);
    ink.font=year?'bold 129px Georgia, serif':'bold 172px "STKaiti","KaiTi","Kaiti SC","SimSun",serif';
    ink.fillStyle=ink.strokeStyle='white';ink.textAlign='center';ink.textBaseline='middle';
    ink.lineWidth=year?1:2.7;
    for(let i=0;i<chars.length;i++){
      const x=608+(i-(chars.length-1)*.5)*z;
      ink.fillText(chars[i],x,114);ink.strokeText(chars[i],x,114);
    }
    const mask=ink.getImageData(0,0,1216,228).data,pts=[];
    const pitch=year?5:4;
    for(let x=0;x<1216;x+=pitch)for(let y=0;y<228;y+=pitch){
      if(mask[(y*1216+x)*4+3]>95)pts.push([(x-608)/1000,(y-114)/1000,1]);
    }
    if(!pts.length)return [[0,0,0]];
    return pts;
  }
  const year=lettering('2027',true);
  for(const j of [-1,1])for(let i=0;i<75;i++){
    const f=i/74,x=.226+.204*f;
    year.push([x*j,.009*Math.sin(f*6.283)*Math.sin(f*3.14),.74]);
    if(i%2===0)year.push([x*j,-.018*Math.sin(f*6.283)*Math.sin(f*3.14),.65]);
  }
  const fleet=dots([], `
    void main(){
      float r=info.x,g=info.y,yr=info.z;
      float assembly=s(20.16+g*.53,22.12+g*.32,t);
      float a=s(23.78+r*.29,24.93+r*.25,t);
      float b=s(26.28+g*.29,27.66+g*.22,t);
      float mid=a-b;
      vec2 p=mix(mix(pos.xy,pos.zw,a),tint.xy,b);
      float lit=mix(mix(tint.z,tint.w,a),info.w,b);
      float k=min(1.18,.848*A/pose.x);
      float wobble=sin(3.14159*a)+sin(3.14159*b);
      float tilt=.092*sin(.87*t)+pointer.x*.14;
      if(yr<.5){
        p+=vec2(.049*cos(9.*r+3.*a+3.*b),.193*(g-.52)+.061*sin(16.*r))*wobble;
        p*=k;p.y-=.022;
      }else{
        p*=min(1.,.87*A);p.y-=.116+.105*k;
      }
      p.x+=tilt*(g-.5)*.012;
      p+=.0012*vec2(cos(62.*r+1.5*t),sin(83.*g+1.8*t));
      vec2 start=vec2((r-.5)*A*1.33,.27+.18*g-.44*r*r);
      p=mix(start,p,assembly);
      p.y-=sin(3.14159*assembly)*(.35+.34*r);
      p.x+=.216*sin(3.14159*assembly)*cos(g*14.+5.*assembly);
      p+=pointer*vec2(.044,.049);
      float power=(.78+.23*sin(time*3.2+g*42.))*s(.02,.49,assembly)*lit;
      vec3 gold=mix(vec3(1.,.36,.052),vec3(1.,.84,.362),g);
      vec3 blue=mix(vec3(.08,.44,1.),vec3(.49,1.,.97),r);
      vec3 c=yr>.5?mix(blue,gold,mid):mix(gold,blue,mid);
      c=mix(c,vec3(1.,.16,.031),.31*b*(1.-yr));
      float size=(yr>.5?3.25:3.56)*clamp(sqrt(k),.64,1.06);
      float blink=s(.991,1.,sin(3.8*time+59.*r+71.*g));
      if(blink>.5)shine(p,size*5.1,c*power,1.);
      else shine(p,size,c*power,0.);
    }`);
  let width=1;
  function set(strings){
    const lists=strings.map(text=>lettering(text)),data=[];
    width=Math.max(.77,...strings.map(s=>Array.from(s).length*.194));
    const count=Math.max(...lists.map(a=>a.length));
    for(let i=0;i<count;i++){
      const pts=lists.map(a=>{
        let j=Math.floor(i*a.length/count);
        return [a[j][0],a[j][1],i>0&&j===Math.floor((i-1)*a.length/count)?0:1];
      });
      const [a,b,c]=pts;
      data.push(a[0],a[1],b[0],b[1],c[0],c[1],a[2],b[2],R(),R(),0,c[2]);
    }
    for(let [x,y,k] of year)data.push(x,y,x,y,x,y,k,k,R(),R(),1,k);
    fleet.replace(new Float32Array(data));
  }
  function draw(){if(v.t>20.16)fleet.draw([width,0,0,0])}
  return {set,draw};
})();
