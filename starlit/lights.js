import {T,put,group,dots,S,lerp,sin,cos,PI,tau,pow,sqrt} from './utils.js'
import cut from './cut.cjs'

// Local seed keeps the flight, fish, dragon and wormhole identical between editions.
const film=cut.film
function stream(n){return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296)}
const rnd=stream(2027)
function sheet(w,h){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 return cv.getContext('2d',{willReadFrequently:true})
}
function field(root,U,attrs,v,f,order){
 const obj=dots(root,U,attrs,v,f,{depthTest:false})
 obj.renderOrder=order
 return obj
}
const projected=`
 uniform float t;
 uniform vec2 res;
 varying vec3 col;
 void project(vec3 p,float px){
   float size=1120./(1120.-p.z);
   gl_Position=vec4(p.xy*size/vec2(960.,540.),0.,1.);
   gl_PointSize=max(1.45,px*size*res.y/1080.);
 }`
const sparkle=`
 varying vec3 col;
 void main(){
   vec2 d=gl_PointCoord*2.-1.;
   float u=dot(d,d);
   float crossLight=exp(-20.*min(abs(d.x),abs(d.y)))*exp(-3.1*u);
   gl_FragColor=vec4(col*(2.52*exp(-20.*u)+.28*exp(-5.8*u)+.16*crossLight),1.);
 }`

// Curated literary 2027 New Year blessings inspired by poetic prose & calligraphy art.
// Format: [left4, right4, poeticSubtitle, vermilionSeal]
const poems=[
 ['陈春杳杳','来岁昭昭','有人看见尘埃，有人看见星辰，没关系，都要翻篇了','翻篇'],
 ['春山昂首','岁岁长青','祝来年春山昂首，我为自己筹谋，不再自否','长青'],
 ['新橙蘸雪','万物新始','世界剥破，仍如新橙蘸白雪；每个冬天的句点都是春天花开','新始'],
 ['合十相佑','宜悦宜好','苍天和大地是两面合十的手掌，我们在其中，都被祝福','宜悦'],
 ['二零二七','年年永远','我相信秒秒的瞬间，也相信年年的永远 · 怀民亦未寝，相与跨此年','昭昭']
]

// Shared staggered handscroll calligraphy layout so stardust particles and brushed gold-foil
// strokes lock pixel-for-pixel into an expressive museum-grade calligraphy composition.
const charScales=[1.13,.93,1.02,.92, 1.12,.94,1.03,.95]
const charTilts=[-.048,.026,-.024,.032, -.042,.024,-.028,.028]
const charYOff=[-14,11,-8,10, -13,10,-9,9]

function drawCouplet(ctx,left4,right4,cy,W,forMask=false,sealText=''){
 const chars=(left4+right4).split('')
 const spread=318,centerGap=156
 ctx.textBaseline='alphabetic'
 ctx.font='normal 640px "Slidechunfeng","STXingkai","华文行楷","STKaiti","KaiTi",serif'
 for(let i=0;i<8;i++){
   const side=i<4?-1:1
   const slot=i<4?(i-3.5):(i-3.5)
   const cx=W*0.5+slot*spread+side*(centerGap*0.5)
   const m=ctx.measureText(chars[i])
   const ox=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2
   const oy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
   const bw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight
   const bh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
   const sc=(spread*.92/Math.max(bw,bh))*charScales[i]
   ctx.save()
   ctx.translate(cx,cy+charYOff[i])
   ctx.rotate(charTilts[i])
   ctx.scale(sc,sc)
   if(forMask){
     ctx.fillStyle='#fff';ctx.strokeStyle='#fff';ctx.lineWidth=film?7:5
     ctx.fillText(chars[i],ox,oy);ctx.strokeText(chars[i],ox,oy)
   }else{
     ctx.fillStyle='#fff';ctx.strokeStyle='#fff';ctx.lineWidth=3.5
     ctx.fillText(chars[i],ox,oy);ctx.strokeText(chars[i],ox,oy)
   }
   ctx.restore()
 }
 // Artistic glowing diamond middle-dot separating the two 4-character phrases
 ctx.save();ctx.translate(W*0.5,cy+4);ctx.fillStyle='#fff'
 ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(15,0);ctx.lineTo(0,20);ctx.lineTo(-15,0);ctx.closePath();ctx.fill()
 ctx.restore()

 // Authentic carved vermilion Chinese artist seal stamp tucked beside the right end!
 // Encoded in pure red channel (R=255, G=0, B=0) so the gold-foil shader separates seal vs gold ink cleanly.
 if(!forMask&&sealText){
   const sx=W*0.5+4*spread+centerGap*0.5+28,sy=cy+78
   ctx.save();ctx.translate(sx,sy);ctx.rotate(.045)
   ctx.fillStyle='#ff0000';ctx.strokeStyle='#ff0000'
   ctx.lineWidth=6
   ctx.strokeRect(-42,-82,84,164)
   ctx.fillRect(-35,-75,70,150)
   ctx.globalCompositeOperation='destination-out'
   ctx.fillStyle='#000';ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='bold 56px "STXinwei","STKaiti","KaiTi",serif'
   ctx.fillText(sealText[0],0,-36)
   ctx.fillText(sealText[1],0,36)
   ctx.restore()
 }
}

function letters(left4,right4){
 const ctx=sheet(3200,830)
 const step=film?12:10
 drawCouplet(ctx,left4,right4,415,3200,true,'')
 const pix=ctx.getImageData(0,0,3200,830).data,pts=[]
 for(let i=0;i<3200;i+=step){
  for(let j=6+(Math.round(i/step)%2)*Math.floor(step/2);j<825;j+=step){
   if(pix[(i+3200*j)*4+3]>105)pts.push([(i-1600)*.423,(415-j)*.423+94])
  }
 }
 return pts
}

function fleet(root,U){
 const paths=poems.map(([a,b])=>letters(a,b)),N=Math.max(...paths.map(q=>q.length))
 const pos=[],seed=[],targets=paths.map(()=>[])
 paths.forEach((arr,i)=>{
   for(let n=0;n<N;n++){
     const j=Math.floor(n*arr.length/N)
     targets[i].push(...arr[j],n>0&&Math.floor((n-1)*arr.length/N)===j?0:1)
   }
 })
 for(let i=0;i<N;i++){
   // Emerge directly out of the golden black-hole supernova center!
   let u=i/N,ang=u*31+6.28*rnd(),r=40+280*pow(rnd(),.7)
   pos.push(cos(ang)*r,74+sin(ang)*r*.75,-350+450*rnd())
   seed.push(rnd(),rnd(),rnd())
 }
 const [a,b,c,d,e]=targets
 field(root,U,{position:[pos],a:[a],b:[b],c:[c],d:[d],e:[e],seed:[seed]},projected+`
 attribute vec3 a,b,c,d,e,seed;
 const float web=${film?'0.':'1.'};
 void main(){
   float s=t-78.2;
   float k=.13*seed.x+.22*(a.x/1400.+.5);
   vec4 m=smoothstep(vec4(.0,3.95,7.90,11.85)+k,vec4(1.22,5.17,9.12,13.07)-.07*seed.z,vec4(s));
   float halfBlock=step(0.,e.x);
   float end=smoothstep(15.80+.30*halfBlock+.07*seed.y,16.68+.30*halfBlock,s);
   vec4 v=4.*m*(1.-m);
   float lastFlight=4.*end*(1.-end);
   float phi=6.283185*seed.z,spin=4.5*(m.y+m.z+m.w+end)+phi;
   float flow=v.y+v.z+v.w+lastFlight;
   vec3 q=mix(mix(mix(mix(mix(vec3(position.xy,1.),a,m.x),b,m.y),c,m.z),d,m.w),e,end);
   vec3 p=vec3(q.xy,position.z*(1.-m.x));
   float scale=.5+seed.y*.65;
   p+=v.x*vec3(115.*sin(phi+m.x*3.4),165.*cos(phi+m.x*2.4),110.*cos(phi));
   p+=flow*scale*vec3(115.*cos(spin),158.*sin(spin)+58.*sin(.006*p.x+s),148.*cos(spin));
   p.y+=v.z*120.*cos(.004*p.x)+v.w*98.*sin(phi);
   p.z+=web*(sin(.013*p.x+1.7*s)*5.+sin(phi*57.)*6.);
   p.xy+=(.35+web*.85)*vec2(cos(2.1*s+phi),sin(2.4*s+phi));
   float spark=pow(max(0.,sin(s*2.9+97.*seed.x)),14.);
   float shine=exp(-abs(mod(s-1.0,3.95)*985.-q.x-790.)*.009);
   vec3 gold=mix(vec3(1.48,.48,.052),vec3(1.64,1.22,.58),seed.y);
   vec3 crimsonGold=mix(vec3(1.78,.19,.042),vec3(1.86,1.32,.52),smoothstep(-70.,220.,p.y+45.*seed.y));
   vec3 snowCitrus=mix(vec3(.24,.82,1.28),vec3(1.65,.92,.22),smoothstep(-.15,.65,seed.y+.25*sin(p.x*.004)));
   vec3 warmRose=mix(vec3(1.64,.24,.28),vec3(1.78,1.18,.52),seed.y);
   vec3 rgb=mix(gold,crimsonGold,m.y);
   rgb=mix(rgb,snowCitrus,m.z);
   rgb=mix(rgb,warmRose,m.w);
   rgb=mix(rgb,mix(gold,vec3(1.78,1.42,.82),halfBlock*.28),end);
   float part=smoothstep(20.8+.29*seed.y,23.13,s)*web;
   float rad=180.+seed.y*960.;
   p+=part*vec3(cos(phi+part*1.4)*rad,sin(phi+part*1.4)*rad,650.*seed.x-195.);
   float fade=smoothstep(-.05,.45,s)*(1.-smoothstep(.22,1.,part));
   // Subtle dim while brushed gold-foil calligraphy settles so particles act as sparkling gold dust aura!
   col=rgb*(.54+.42*seed.z+.42*spark+shine*.72)*q.z*fade*(1.-.55*(flow+v.x))*(1.-.22*web);
   project(p,mix(8.8,6.5,web)+spark*2.1+shine*1.7+2.2*flow);
 }`,sparkle,48)
}

// Sculpted brushed gold-foil calligraphy + carved vermilion artist seal layered seamlessly
// into the stardust core once each phrase settles, elevating dot-matrix light into fine art!
function artTitles(root,U){
 const rowH=520,W=3200,H=rowH*5
 const ctx=sheet(W,H)
 for(let i=0;i<poems.length;i++){
   ctx.save()
   ctx.beginPath();ctx.rect(0,i*rowH,W,rowH);ctx.clip()
   drawCouplet(ctx,poems[i][0],poems[i][1],i*rowH+rowH*0.5,W,false,poems[i][3])
   ctx.restore()
 }
 const tex=new T.CanvasTexture(ctx.canvas)
 tex.anisotropy=8
 // Screen mapping matches letters(): canvas (3200x520) -> world x in [-676.8, +676.8], y centered at +94
 const mat=new T.ShaderMaterial({uniforms:{...U,ink:{value:tex}},transparent:true,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 p;void main(){
   p=uv;
   gl_Position=vec4(position.x/960.,(position.y+94.)/540.,0.,1.);
 }`,
 fragmentShader:`
 uniform sampler2D ink;uniform float t;varying vec2 p;
 float grain(vec2 u){vec3 q=fract(vec3(u.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
   float s=t-78.2;
   if(s<0.)discard;
   float idx=min(4.,floor(s/3.95));
   float a=s-3.95*idx;
   // Reveal softly left-to-right as the stardust locks in; fade cleanly before next morph
   float enter=smoothstep(.52,1.26,a-.30*p.x);
   float leave=idx>3.5?(1.-smoothstep(4.95,5.48,a)):(1.-smoothstep(3.52,3.92,a));
   float show=enter*leave;
   if(show<.004)discard;
   // Flip V properly for stacked rows (row 0 at top of canvas = v in [0.8, 1.0])
   vec2 v=vec2(p.x,(4.-idx+clamp(p.y,.01,.99))*.2);
   vec4 pix=texture2D(ink,v);
   // Subtle soft dark ink-wash contrast halo right behind strokes for museum legibility
   vec2 off=vec2(.0016,.0018);
   float halo=(texture2D(ink,v+vec2(off.x,0.)).a+texture2D(ink,v-vec2(off.x,0.)).a+texture2D(ink,v+vec2(0.,off.y)).a+texture2D(ink,v-vec2(0.,off.y)).a)*.25;
   if(pix.a<.01&&halo<.01)discard;
   float bevel=texture2D(ink,v-vec2(.0006,.0008)).a-texture2D(ink,v+vec2(.0006,.0008)).a;
   float n=grain(floor(p*vec2(1600.,320.)));
   float brush=grain(vec2(floor(p.x*220.),floor(p.y*520.)));
   float sheen=pow(.5+.5*cos(14.*p.y+2.6*p.x),2.);
   // Chapter-curated luxury metallic palettes
   vec3 darkGold=vec3(.78,.32,.04),brightGold=vec3(1.72,1.32,.66);
   if(idx==1.){darkGold=vec3(.92,.22,.05);brightGold=vec3(1.76,1.36,.68);}
   else if(idx==2.){darkGold=vec3(.24,.66,1.08);brightGold=vec3(1.72,1.26,.74);}
   else if(idx==3.){darkGold=vec3(.96,.28,.22);brightGold=vec3(1.78,1.36,.76);}
   else if(idx==4.){darkGold=vec3(.88,.44,.06);brightGold=vec3(1.92,1.58,.96);}
   vec3 g=mix(darkGold,brightGold,sheen*.75+.25*p.y);
   g*=(.72+.28*n+.16*brush)*(1.+.48*bevel);
   // Travelling specular gold-leaf gleam across the calligraphy
   g+=vec3(1.15,.94,.56)*1.25*exp(-abs(p.x+.18*p.y-mod(a*.36,1.55)+.14)*24.);
   // Pure red pixels (G < 0.25) render as authentic hand-carved vermilion seal ink!
   float isSeal=1.-smoothstep(.08,.45,pix.g);
   vec3 sealCol=vec3(1.12,.065,.028)*(.78+.22*n);
   vec3 finalCol=mix(g,sealCol,isSeal);
   // Blend delicate dark ink halo under strokes
   float strokeA=pix.a*show*(isSeal>.5?.92:.78);
   float bgA=halo*(1.-pix.a)*show*.32;
   vec3 outCol=mix(vec3(.01,.015,.04),finalCol,strokeA/max(strokeA+bgA,.0001));
   gl_FragColor=vec4(outCol,strokeA+bgA);
 }`})
 const o=put(root,new T.Mesh(new T.PlaneGeometry(1353.6,220.),mat))
 o.renderOrder=68;o.frustumCulled=false
}

// Editorial literary subtitle underneath the calligraphy — supersampled Noto Serif SC Light
// with soft ink-cloud scrim, champagne-gold sheen, and tapered gold hairline star ornaments.
function replies(root,U){
 const ctx=sheet(3840,1200)
 ctx.scale(2,2)
 ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle'
 for(let i=0;i<poems.length;i++){
   const text=poems[i][2]
   const sz=text.length>26?38:text.length>20?42:46
   ctx.font=`300 ${sz}px "Noto Serif SC Light","STSong","STKaiti","SimSun",serif`
   ctx.letterSpacing=text.length>26?'3px':'5px'
   const y=i*120+60
   const width=ctx.measureText(text).width
   ctx.fillText(text,960,y)
   // Tapered gold editorial hairline + delicate 4-point star finials flanking the line
   const gap=36,lineLen=Math.max(46,Math.min(110,(1760-width)*0.22))
   for(const sign of [-1,1]){
     const x0=960+sign*(width/2+gap)
     const x1=x0+sign*lineLen
     ctx.save()
     ctx.strokeStyle='#fff';ctx.lineWidth=1.35
     ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke()
     ctx.translate(x0-sign*12,y)
     ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(0,-3);ctx.lineTo(8,0);ctx.lineTo(0,3);ctx.closePath();ctx.fill()
     ctx.restore()
   }
 }
 const tex=new T.CanvasTexture(ctx.canvas)
 tex.anisotropy=8
 const material=new T.ShaderMaterial({uniforms:{...U,writing:{value:tex}},transparent:true,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 p;void main(){
    p=uv;gl_Position=vec4(position.x/960.,(position.y-126.)/540.,0.,1.);
 }`,
 fragmentShader:`varying vec2 p;uniform sampler2D writing;uniform float t;
 void main(){
   float s=t-78.2;
   if(s<0.)discard;
   float i=min(4.,floor(s/3.95));
   float a=s-3.95*i;
   float ink=smoothstep(.50,1.22,a-.30*p.x);
   float show=ink*(1.-smoothstep(3.60,3.94,a));
   if(i>3.5)show=smoothstep(.82,1.62,a-.22*p.x)*(1.-smoothstep(5.05,5.55,a));
   if(show<.004)discard;
   vec2 v=vec2(p.x,(4.-i+clamp(p.y+.10*(1.-ink),.02,.98))*.2);
   vec4 m=texture2D(writing,v);
   // Subtle soft ink-cloud scrim behind the poetic line so every word reads cleanly over fireworks
   float scrim=exp(-pow((p.x-.5)*2.4,2.)-pow((p.y-.5)*3.4,2.))*.36*show;
   float gleam=.85+.25*exp(-abs(p.x-mod(a*.35,1.4)+.15)*14.);
   vec3 rgb=mix(vec3(.96,.72,.38),vec3(1.06,.97,.82),smoothstep(.08,.36,p.x)*(1.-smoothstep(.64,.92,p.x)))*gleam;
   if(i==2.)rgb=mix(vec3(.78,.94,1.12),vec3(1.05,.86,.56),smoothstep(.35,.72,p.x))*gleam;
   float textA=show*m.a;
   float outA=max(textA,scrim*(1.-textA));
   vec3 outC=mix(vec3(.012,.018,.045),rgb,textA/max(outA,.0001));
   gl_FragColor=vec4(outC,outA);
 }`})
 const o=put(root,new T.Mesh(new T.PlaneGeometry(1820,114),material));o.renderOrder=72;o.frustumCulled=false
}

// Twin braided streams draw shallow hills over the roofs. A second layer turns
// around the lettering in perspective, periodically exposing its stars edge-on.
function rivers(root,U){
 const xyz=[],abc=[]
 for(let i=0;i<(film?11800:21600);i++){
   let ribbon=i%9,k=rnd(),v=rnd(),x=rnd()
   xyz.push(x,ribbon,k);abc.push(rnd(),v,rnd())
 }
 field(root,U,{position:[xyz],seed:[abc]},projected+`
 attribute vec3 seed;
 const float web=${film?'0.':'1.'};
 void main(){
   float s=t-78.2;
   float x=position.x, band=position.y;
   float travel=fract(x+s*(.035+band*.0009));
   float a=travel*6.283185;
   float n=seed.z, glow=pow(n,3.);
   float g=smoothstep(7.95,9.15,s),h=smoothstep(11.90,13.15,s);
   vec3 champagne=mix(vec3(1.3,.42,.06),vec3(1.28,.95,.49),n);
   vec3 c=mix(mix(champagne,vec3(.85,.15,.66),web*.76),vec3(.08,.76,1.24),g);
   c=mix(c,champagne,h);
   vec3 p;float fade=1.,width=1.;
   float thick=(seed.y-.5)*(.46+pow(seed.x,2.)*1.94);
   float ripple=(position.z-.5);
   if(band<5.){
     float X=(travel-.5)*2150.;
     float theta=X*.005+band*.38-s*.53;
     float Y= -265.+19.*sin(theta)+15.*sin(X*.010+s*.85+band*.74)+.000151*X*X;
     float peaks=g*(1.-h)*smoothstep(240.,720.,abs(X));
     Y+=peaks*(39.+75.*abs(sin(.012*X+.06*s+band*.1))+19.*cos(X*.034+band*.31));
     float Z=33.*cos(theta)+band*13.;
     Y+=thick*(5.+band*4.5)+ripple*6.;
     p=vec3(X,Y,Z);
     c=mix(c,vec3(1.,.105,.119),(.22+.54*h)*step(2.2,band));
     c=mix(c,vec3(.17,.095,.96),web*step(1.1,band)*.67);
     fade=.82;
   }else{
     float angle=a+(.034+web*.026)*band;
     float major=789.+(band-6.)*21.+29.*sin(s*.45);
     float minor=365.+(band-6.)*11.;
     float b=sin(angle);
     p=vec3(major*cos(angle),74.+minor*b,156.*sin(angle+.68*s));
     p.xy+=vec2(4.8*ripple,thick*(10.+26.*web)+6.*sin(4.*angle+.86*s+band*.65));
     p.y+=p.x*(.065+.084*web)*sin(s*.61+band*.31);
     c=mix(c,vec3(.37,.19,1.5),web*.69*seed.x);
     fade=(.2+.8*pow(abs(cos(angle)),1.6))*(.34+.66*smoothstep(-.8,.5,b));
     width=.89;
   }
   fade*=1.-.94*(1.-smoothstep(54.,108.,abs(p.y+126.)))*(1.-smoothstep(620.,780.,abs(p.x)));
   float birth=smoothstep(.11+seed.y*.29,1.93,s);
   float spiral=1.-birth;
   p.xy+=spiral*vec2(180.*cos(seed.x*23.),265.*sin(seed.z*35.));
   float plume=pow(max(0.,cos(travel*12.566-s*1.84+band*.13)),8.);
   float vel=.27+.52*pow(abs(sin(seed.y*48.+s*(1.+n))),6.)+.72*plume;
   fade*=1.-web*smoothstep(20.69,23.12,s);
   col=c*(.048+.59*glow)*vel*fade*birth;
   project(p,(3.5+4.3*glow+1.8*plume)*width);
 }`,sparkle,33)
}
function icons(root,U){
 const loc=[],phase=[]
 function add(x,y,z,m,b){loc.push(x,y,z);phase.push(m,b,rnd())}
 // Flanking emblems: stars, twin koi, auspicious clouds, lanterns and peonies.
 for(let side of [-1,1]){
   for(let i=0;i<720;i++){
     const x=i/720,a=tau*x
     const petal=i%3
     let rad=18+48*pow(Math.abs(cos(2*a)),12.)
     if(petal===0)rad=75+6*cos(4*a)
     if(petal===1)rad*=.6
     add(side*(806+rad*cos(a)),112+rad*sin(a),0,0,x)
     let u=67*cos(a),v=27*sin(a)*(.9+.41*cos(a))
     if(i%3===0){
       const tip=i%2?1:-1,h=x<.5?x*2:(1-x)*2
       u=-56-45*h
       v=tip*(4+31*h*(x<.5?1.:.52)+5*sin(PI*h))
       if(i%9===0){u=-101+16*sin(a*.5);v=34*cos(a*.5)}
     }else if(i%3===1){
       if(x<.25){u=43+5*cos(a*4);v=5+5*sin(a*4)}
       else if(x<.5){u=8-31*sin((x-.25)*PI*4);v=-9-33*sin((x-.25)*PI*4)*(.4+2*(x-.25))}
       else{u=16+10*cos(2*a);v=22*sin(2*a)}
     }
     add(side*(802-u*.84+v*.53),122+u*.53+v*.84,0,1,x)
     if(i<648){
       let h=3.8*PI*x,rr=(1.-x)*[38,57,40][petal]
       add(side*(796+62*(petal-1)+rr*cos(h)),113+(petal===1?29:0)+rr*sin(h),0,2,x)
     }else add(side*(706+(x-.9)*1840),84+11*sin(x*42),0,2,x)
     let X,Y
     if(x<.7){X=cos(a/.7)*[63,44,23][petal];Y=sin(a/.7)*55}
     else if(x<.86){X=((x-.7)/.16-.5)*59;Y=(i%2?56:-56)+petal*2}
     else if(x<.91){X=0;Y=(x-.86)*900+56}
     else{X=(petal-1)*5;Y=-60-(x-.91)*404}
     add(side*(799+X),107+Y,0,3,x)
     const angle=a+.29*petal,r=(75-19*petal)*(.56+.46*pow(.5+.5*cos(5*a),.4))
     add(side*(812+r*cos(angle)),107+r*sin(angle),0,4,x)
   }
 }
 const ctx=sheet(760,170)
 ctx.font='italic 138px "Times New Roman",serif';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.letterSpacing='17px'
 ctx.fillText('2027',390,133)
 let data=ctx.getImageData(0,0,760,170).data
 for(let x=0;x<760;x+=6)for(let y=0;y<170;y+=6)if(data[4*(x+y*760)+3]>120)add((x-380)*.655,332+(80-y)*.655,0,5,x/760)
 for(let i=-1;i<=1;i+=2)for(let j=0;j<64;j++)add(i*(172+j*4.1),332+sin(j*.125)*4.,0,6,j/64)
 ctx.clearRect(0,0,760,170)
 ctx.font='106px "Slidechunfeng","STXingkai","STKaiti","SimSun",serif'
 ctx.letterSpacing='10px'
 ctx.fillText('宜悦宜好',380,125)
 ctx.lineWidth=2.6;ctx.strokeStyle='#fff';ctx.strokeText('宜悦宜好',380,125)
 const greet=ctx.getImageData(0,0,760,170).data
 for(let x=0;x<760;x+=5)for(let y=0;y<170;y+=5)if(greet[4*(x+y*760)+3]>120)add((x-380)*.71+134,332+(83-y)*.71,0,7,x/760)
 field(root,U,{position:[loc],seed:[phase]},projected+`
 attribute vec3 seed;
 void main(){
   float s=t-78.2;
   float d=s-seed.x*3.95;
   float k=seed.x>4.5?smoothstep(.42,1.35,s):smoothstep(.25,1.38,d);
   if(seed.x<3.5)k*=1.-smoothstep(3.64,4.24,d);
   float ending=smoothstep(15.80,17.05,s);
   if(seed.x==7.)k*=smoothstep(16.05+seed.y*.48,17.25,s);
   vec3 p=position;
   if(seed.x==5.)p.x-=186.*ending;
   if(seed.x==6.)p.x+=152.*ending*sign(p.x);
   if(seed.x<4.5){
     p.xy+=vec2(-10.*sign(p.x),68.);
   }
   float phase=seed.y*6.28318,v=sin(1.85*s+phase);
   if(seed.x<4.5){
    p.y+=9.*sin(2.*s+position.x*.006);
    p.z+=16.*v;
    if(seed.x==3.)p.x+=(195.-position.y)*.072*sin(1.93*s+sign(p.x));
   }
   p+=vec3(132.*v,175.*cos(phase+s),115.*sin(2.*phase))*(1.-k);
   float f=.23+.51*pow(seed.z,1.6);
   vec3 c=vec3(1.17,.57,.17);
   if(seed.x==1.)c=mix(vec3(1.83,.029,.017),vec3(1.3,.84,.19),seed.z);
   if(seed.x==2.)c=vec3(.032,.72,1.03);
   if(seed.x==3.)c=mix(vec3(1.42,.015,.007),vec3(1.3,.38,.037),seed.z);
   if(seed.x==4.)c=mix(vec3(1.42,.107,.047),vec3(1.3,.61,.18),seed.z);
   col=f*k*c*(.83+.19*v);
   project(p,seed.x>6.5?7.6:(seed.x>4.5?7.8:5.35+2.8*seed.z));
 }`,sparkle,46)
}

// Every meteor has a moving incandescent head, a tapered core and separate
// cooling grains. The parallax comes from view-space distance.
function shower(root,U){
 const sites=[],tails=[]
 for(let i=0;i<118;i++){
   const x=rnd()*2650-860,y=rnd(),z=rnd()
   const n=110+Math.round(80*z)
   for(let j=0;j<n;j++){
     sites.push(x,y,z)
     tails.push(j/n,rnd(),rnd())
   }
 }
 field(root,U,{position:[sites],seed:[tails]},projected+`
 attribute vec3 seed;
 void main(){
  float s=t-98.6;
  float k=position.z,d=seed.x;
  float a=fract(s*(.166+.33*k)+position.y);
  vec3 p=vec3(position.x-a*1030.,757.-1644.*a,k*280.-211.);
  float twinkle=.4+.6*pow(max(0.,sin(11.*s+59.*seed.z)),4.);
  float w=seed.z<.65?1.:1.+52.*d;
  p.xy+=vec2(.545,.838)*d*(152.+314.*k)+(seed.y-.5)*w*vec2(.83,-.55);
  float dist=length(p.xy*vec2(.67,1.));
  float opacity=.32+.68*smoothstep(130.,480.,dist);
  opacity*=1.-.92*(1.-smoothstep(30.,66.,abs(p.y+218.)))*(1.-smoothstep(250.,370.,abs(p.x)));
  float hot=exp(-d*47.);
  float edge=smoothstep(.0,.14,a)*(1.-smoothstep(.83,1.,a));
  float cool=exp(-d*3.87);
  vec3 hue=mix(vec3(1.64,.54,.063),vec3(1.86,1.49,.71),hot);
  col=hue*opacity*smoothstep(.55,2.22,s)*edge*(.15+1.43*k*k)*cool*twinkle*(.67+hot);
  project(p,2.1+4.*k*cool+hot*(5.+k*14.));
 }`,sparkle,35)
}

// Web Edition Grand Epilogue Metallic Gold-Leaf Calligraphy & Carved Seal (t = 102..111s)
function inscription(root,U){
 const c=sheet(3840,2160);c.scale(2,2)
 const phrase='来岁昭昭'
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff'
 c.font='340px "Slidechunfeng","STXingkai","华文行楷","STKaiti","KaiTi",serif'
 for(let i=0;i<4;i++){
   c.save();c.translate(418+342*i,[468,438,464,432][i])
   c.rotate([-.072,-.032,.038,-.058][i]);c.scale([1.16,1.01,1.05,1.18][i],[1.24,1.08,1.05,1.19][i])
   c.fillText(phrase[i],0,0);c.restore()
 }
 c.font='italic 56px "Times New Roman","STSong",serif';c.letterSpacing='11px';c.fillText('2027 · 一月一日 · 宜悦宜好',966,168)
 c.font='300 40px "Noto Serif SC Light","STSong","STKaiti","SimSun",serif';c.letterSpacing='8px'
 c.fillText('陈春杳杳，来岁昭昭 · 愿世界剥破，仍如新橙蘸白雪',966,762)
 c.letterSpacing='0px';c.strokeStyle='#fff'
 for(let i of [1,-1]){
   c.beginPath();c.moveTo(960+370*i,168);c.lineTo(960+520*i,168);c.lineWidth=1;c.stroke()
   let x=960+530*i
   c.beginPath();c.moveTo(x-10,168);c.lineTo(x,163);c.lineTo(x+10,168);c.lineTo(x,173);c.closePath();c.fill()
 }
 for(let j=0;j<10;j++){
   c.beginPath();c.moveTo(307+13*j,678+j)
   c.bezierCurveTo(497,633+j*1.4,831,663+j,1149+j*31,682-1.2*j)
   c.quadraticCurveTo(694,627+j*1.34,307+13*j,678+j);c.fill()
 }
 c.strokeStyle='red';c.fillStyle='red';c.lineWidth=4
 c.save();c.translate(1642,542);c.rotate(.058);c.strokeRect(-34,-64,68,128)
 c.font='44px "STXinwei","STKaiti","KaiTi",serif';c.fillText('宜',0,-28);c.fillText('悦',0,28);c.restore()
 const tex=new T.CanvasTexture(c.canvas)
 const mat=new T.ShaderMaterial({uniforms:{...U,ink:{value:tex}},transparent:true,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 uniform sampler2D ink;uniform float t;varying vec2 p;
 float grain(vec2 u){vec3 q=fract(vec3(u.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
   float a=t-102.;
   vec4 pix=texture2D(ink,p);
   if(pix.a<.005)discard;
   float n=grain(floor(p*vec2(2418.,1360.)));
   float line=grain(vec2(floor(p.x*180.),floor(p.y*1060.)));
   vec2 b=vec2(.0008,.0013);
   float bevel=texture2D(ink,p-b).a-texture2D(ink,p+b).a;
   float sheen=pow(.5+.5*cos(20.*p.y+3.*p.x+n*.14),2.);
   vec3 g=mix(vec3(.66,.196,.009),vec3(1.78,1.22,.48),sheen);
   g*=(.51+n*.54+.24*line)*(1.+.61*bevel);
   g+=vec3(1.,.82,.42)*1.8*exp(-abs(p.x+.22*p.y-mod(a*.32,1.63)+.1)*27.);
   g=mix(vec3(.88,.035,.006),g,smoothstep(.03,.67,pix.g));
   float reveal=smoothstep(.1,1.04,a-p.x*1.89+n*.13-(p.y<.337?1.15:0.));
   gl_FragColor=vec4(g,pix.a*reveal);
 }`})
 const label=put(root,new T.Mesh(new T.PlaneGeometry(2,2),mat));label.renderOrder=77;label.frustumCulled=false
 return label
}
function corona(root,U){
 const pos=[],kind=[]
 for(let i=0;i<10500;i++){
   const f=rnd(),g=rnd(),x=2*PI*rnd()
   pos.push(x, f,g)
   kind.push(rnd(),rnd(),i%3)
 }
 field(root,U,{position:[pos],seed:[kind]},projected+`
 attribute vec3 seed;
 void main(){
   float s=t-78.2;
   float a=position.x+s*.12;
   float u=position.y;
   float next=smoothstep(20.97,23.8,s);
   float s1=sin(a),c=cos(a),h=.55+.25*sin(s*.42);
   float r=775.+73.*sin(3.*a+s*.64)+98.*u+53.*seed.z;
   vec3 p=vec3(c*r,72.+s1*(310.+32.*u+31.*seed.z),sin(a+1.4)*175.);
   p.y+=66.*cos(a*2.+s*.51)+24.*(seed.y-.5);
   p.xy+=vec2(c,s1)*120.*pow(seed.y,6.);
   vec3 q=vec3(2350.*(u-.5),-355.+26.*cos(7.2*u+s*.44+seed.z*.28)+32.*cos(11.5*u+s*.78+seed.z*.65),-120.+seed.x*211.);
   q.y+=130.*pow(abs(u-.5)*2.,3.)+41.*(seed.y-.5);
   p=mix(p,q,next);
   vec3 gold=vec3(1.47,.59,.069);
   vec3 hue=mix(mix(vec3(1.14,.062,.41),vec3(.22,.16,1.2),seed.x),gold,max(next,smoothstep(11.8,13.2,s)));
   float shine=.11+pow(.5+.5*cos(3.*s+70.*position.z),6.);
   float clear=mix(1.,smoothstep(268.,328.,abs(p.y))+smoothstep(250.,430.,abs(p.x)),next);
   float safe=mix(smoothstep(65.,121.,abs(p.y+126.))+smoothstep(620.,780.,abs(p.x)),1.,next);
   col=hue*shine*(.056+.63*pow(seed.y,2.))*smoothstep(.4,1.83,s)*min(1.,clear)*min(1.,safe);
   project(p,3.+5.5*seed.x+3.1*shine);
 }`,sparkle,39)
}

// Taps on the very last sky are visual only. Keep these out of the recorded
// light show, and never restart an audio track on interaction.
function wishes(root,U){
 const bursts=[]
 const point=[],params=[]
 for(let i=0;i<162;i++){
  const a=tau*rnd(),radius=100+119*rnd(),z=rnd()*2-1
  const xy=sqrt(1-z*z)*radius,jitter=rnd(),decay=rnd()
  for(let j=0;j<22;j++){
   point.push(cos(a)*xy,sin(a)*xy,z*radius)
   params.push(j/22,jitter,decay)
  }
 }
 for(let i=0;i<5;i++){
   const launch={value:new T.Vector3(0,0,-15)}
   const pop=field(root,{...U,launch},{position:[point],data:[params]},projected+`
   uniform vec3 launch;
   attribute vec3 data;
   void main(){
     float age=t-launch.z, k=max(0.,age-.21*data.x);
     vec3 offset=position*(1.-exp(-k*3.35));
     offset.y-=99.*k*k;
     vec3 q=vec3(launch.xy,0.)+offset;
     float flick=.71+.29*cos(k*42.+data.y*91.);
     float light=(1.-smoothstep(.38,1.+.56*data.z,age))*exp(-3.2*data.x)*smoothstep(.0,.07,k);
     col=mix(vec3(1.79,.25,.023),vec3(1.88,1.25,.41),data.z)*light*flick;
     project(q,2.3+6.*exp(-data.x*7.)+exp(-9.*age)*12.);
   }`,sparkle,65)
   bursts.push({pop,launch})
 }
 let last=0
 const ending=document.getElementById('ending')
 ending.addEventListener('pointerdown',e=>{
   if(e.target!==ending||e.button!==0)return
   const box=ending.getBoundingClientRect(),b=bursts[last++%bursts.length]
   b.launch.value.set(1920*((e.clientX-box.left)/box.width-.5),1080*(.5-(e.clientY-box.top)/box.height),U.t.value)
 })
 return t=>{for(const {pop,launch} of bursts){
   const delta=t-launch.value.z
   pop.visible=t>=111&&delta>=0&&delta<1.66
   if(t<111)launch.value.z=-15
 }}
}
export function lights(root,U){
 const rig=group(root)
 fleet(rig,U);artTitles(rig,U);rivers(rig,U);replies(rig,U)
 if(film)icons(rig,U)
 let label,taps
 if(!film){corona(rig,U);shower(rig,U);label=inscription(rig,U);taps=wishes(rig,U)}
 return t=>{
   rig.visible=t>=78.2
   if(label){label.visible=t>102.;taps(t)}
 }
}
