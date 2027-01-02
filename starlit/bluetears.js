import {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau} from './utils.js'

// Full-screen "Blue Tears" (蓝眼泪) panoramic weeping-willow fireworks & bioluminescent
// sky-cascade erupting across the entire 16:9 sky right after exiting the golden black hole
// (shader t = 73.25 .. 79.8s, playback t = 70.25 .. 76.8s), before the 2027 blessings appear.
export function blueTears(root,U){
 const parent=group(root)

 // Deterministic PRNG dedicated to Blue Tears so layout never alters earlier scenes.
 let seed=732027
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const rrng=(a,b)=>a+(b-a)*rnd()

 // 14 panoramic Blue Tears weeping-willow shells covering the ENTIRE sky width & height in 3 waves:
 // [launchT, x, y, z, radius, strandCount, dropScale, cyanBias]
 const bursts=[
   // Wave 1 (73.30s): Grand central opening crown erupting straight out of the golden black hole
   [73.30,   0, 35, -16, 46, 108, 1.05, 0.55],
   [73.34, -42, 29, -18, 42,  96, 1.00, 0.35],
   [73.38,  43, 28, -17, 43,  96, 1.02, 0.70],
   // Wave 2 (73.76s): Full-screen wing panorama reaching both edges & high sky zenith
   [73.74, -76, 31, -24, 44,  92, 1.12, 0.45],
   [73.78,  76, 30, -24, 44,  92, 1.10, 0.65],
   [73.80, -22, 19, -14, 34,  84, 0.92, 0.80],
   [73.84,  24, 20, -15, 35,  84, 0.94, 0.30],
   [73.88,  -2, 46, -28, 48,  96, 1.22, 0.60],
   // Wave 3 (74.32s): Deep cascading weeping-willow curtain layer filling 100% of night sky
   [74.28, -60, 42, -30, 46,  90, 1.20, 0.50],
   [74.32,  60, 41, -30, 46,  90, 1.18, 0.40],
   [74.36, -18, 37, -26, 40,  86, 1.12, 0.75],
   [74.40,  20, 38, -26, 40,  86, 1.14, 0.60],
   [74.44, -52, 17, -16, 34,  78, 0.90, 0.85],
   [74.48,  53, 18, -16, 34,  78, 0.92, 0.35]
 ]

 // Layer 1: ~99,000 dense weeping-willow teardrop strand particles
 const origin=[],dir=[],meta=[],salt=[]
 for(const [lt,cx,cy,cz,rad,strands,drop,bias] of bursts){
   for(let i=0;i<strands;i++){
     // Fibonacci-jittered spherical distribution biased slightly upward so weeping arcs drape gracefully
     const u=(i+rnd())/strands
     const zDir=lerp(-0.62,0.96,u)
     const rXY=sqrt(max(0,1-zDir*zDir))
     const phi=tau*i*0.6180339887+rrng(-0.18,0.18)
     const speed=rad*rrng(0.76,1.16)
     const vx=cos(phi)*rXY*speed
     const vy=zDir*speed*0.84+rad*0.18
     const vz=sin(phi)*rXY*speed*0.42
     const strandSeed=rnd()
     const life=rrng(3.35,4.25)
     const ptsPerStrand=78
     for(let j=0;j<ptsPerStrand;j++){
       // Dense glowing head (j=0..4), continuous silky sapphire weeping filament (j=5..77)
       const f=j/(ptsPerStrand-1)
       const lag=j===0?0:pow(f,1.35)*1.52
       origin.push(cx,cy,cz)
       dir.push(vx,vy,vz)
       meta.push(lt,lag,life,drop)
       salt.push(strandSeed,bias,f)
     }
   }
 }

 const tears=dots(parent,U,{position:[origin],vel:[dir],meta:[meta,4],salt:[salt]},`
 uniform vec2 res;uniform float t;
 attribute vec3 vel,salt;attribute vec4 meta;
 varying vec3 col;
 void main(){
   float lt=meta.x,lag=meta.y,life=meta.z,drop=meta.w;
   float age=t-lt;
   float s=age-lag;
   if(s<0.||age>life+1.15){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;col=vec3(0.);return;}
   // Rapid outward umbrella burst followed by silky long-draping Blue Tears willow gravity drop
   float expand=1.-exp(-s*2.05);
   vec3 p=position+vel*expand;
   // Graceful drooping willow curvature + gentle night-breeze drift
   float grav=(3.4+2.1*drop)*s*s;
   p.y-=grav;
   p.x+=sin(s*1.8+salt.x*41.)*1.25*s+.65*s*s*(salt.y-.5);
   p.z+=cos(s*1.5+salt.x*27.)*0.8*s;
   // Subtle organic micro-scatter along older trailing mist
   float f=salt.z;
   p+=(vec3(fract(salt.x*19.3),fract(salt.x*47.1),fract(salt.x*83.7))-.5)*(.25+2.6*f*s);
   vec4 vp=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*vp;

   float isHead=exp(-f*42.);
   float trailFade=exp(-f*2.25);
   float birth=smoothstep(0.,.07,s);
   float endFade=1.-smoothstep(life*.58,life+.35,age-.28*lag);
   // Global graceful fade-out right as the 2027 golden calligraphy awakens (t=78.0..80.0s)
   float curtainOut=1.-smoothstep(77.9,79.9,t);
   // Signature bioluminescent Blue Tears sparkle strobe!
   float shimmer=.56+.44*sin(t*(17.+salt.x*11.)+salt.x*197.+f*18.);
   float glint=pow(max(0.,sin(t*21.+salt.x*311.+f*43.)),7.);

   // Color ramp: deep royal sapphire tail -> electric ocean cyan mid -> incandescent pearl-ice teardrop tip
   vec3 deepBlue=vec3(.014,.21,1.58);
   vec3 azureCyan=mix(vec3(.04,.74,2.18),vec3(.12,1.12,2.38),salt.y);
   vec3 pearlTip=vec3(.96,1.98,2.65);
   vec3 hue=mix(deepBlue,azureCyan,smoothstep(.92,.14,f));
   hue=mix(hue,pearlTip,clamp(isHead*.88+glint*.55*(1.-.4*f),0.,1.));
   // Extra incandescent burst flash in first 0.25s
   float flash=exp(-age*6.5);
   col=hue*birth*endFade*curtainOut*(trailFade*(.52+.68*shimmer)+isHead*2.45+glint*1.35+flash*1.4);

   float distScale=clamp(128./max(12.,-vp.z),.55,3.2);
   float sz=(1.25+2.35*(1.-f)+isHead*4.8+glint*2.2)*distScale;
   gl_PointSize=clamp(sz*res.y/960.,1.,36.);
 }`,glow,{depthTest:false})
 tears.renderOrder=38

 // Layer 2: 26,000 full-screen drifting bioluminescent "Blue Tears" falling sky-curtain embers
 // Lingering softly across the entire night sky as the willow bursts dissolve into 2027 blessings!
 const rPos=[],rSeed=[]
 for(let i=0;i<26000;i++){
   rPos.push(rrng(-115,115),rrng(-12,68),rrng(-58,12))
   rSeed.push(rnd(),rnd(),rnd())
 }
 const veil=dots(parent,U,{position:[rPos],seed:[rSeed]},`
 uniform vec2 res;uniform float t;attribute vec3 seed;varying vec3 col;
 void main(){
   float s=t-(73.45+seed.x*1.65);
   if(s<0.||t>80.6){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;col=vec3(0.);return;}
   float drop=(6.5+11.5*seed.y)*s+.95*s*s;
   vec3 p=position;
   p.y-=drop;
   p.x+=sin(t*1.6+seed.z*43.)*(1.4+1.8*seed.x)+s*(seed.z-.5)*3.2;
   vec4 vp=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*vp;
   float show=smoothstep(0.,.55,s)*(1.-smoothstep(77.4+seed.z*1.1,79.8+seed.y*.7,t));
   float twinkle=.38+.62*pow(.5+.5*cos(t*(11.+seed.y*9.)+seed.x*163.),3.);
   float bright=pow(seed.z,2.4);
   vec3 hue=mix(vec3(.03,.42,1.88),vec3(.68,1.58,2.42),bright);
   col=hue*show*twinkle*(.34+1.35*bright)*smoothstep(-34.,-12.,p.y);
   float distScale=clamp(125./max(15.,-vp.z),.5,2.6);
   gl_PointSize=clamp((1.15+3.4*bright)*distScale*res.y/960.,1.,22.);
 }`,glow,{depthTest:false})
 veil.renderOrder=36

 return t=>{
   parent.visible=t>=73.22&&t<80.7
 }
}
