// Produce a clean effects bed directly from the two separate location effects
// and the flight's original air, mortar and spark layers. No music bus.
const fs=require('node:fs'),{execFileSync}=require('node:child_process')
process.chdir(__dirname)
const ff='../wan_test/lib/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe'
const hz=48000,n=hz*108, PI=Math.PI
const {abs,sin,sqrt,exp,pow,floor,min,max,round}=Math
const l=new Float32Array(n),r=new Float32Array(n)
let k=934
const rn=()=>((k=Math.imul(k,1103515245)+12345>>>0)/2147483648-1)
const S=(a,b,t)=>{const x=max(0,min(1,(t-a)/(b-a)));return x*x*(3.-2.*x)}
function source(name){
 const buf=fs.readFileSync('assets/location/'+name),i=buf.indexOf('data')
 if(buf.readUInt32LE(24)!==hz||buf.readUInt16LE(22)!==2||buf.readUInt16LE(34)!==16)throw Error(name)
 return new Int16Array(buf.buffer,buf.byteOffset+i+8,buf.readUInt32LE(i+4)/2)
}
const people=source('music-31s-20ee9110229e.wav')
const fire=source('music-24s-62a0c23adecc.wav')
function field(src,start,first,last,gain,rate=1,pan=0,fade=.31,low=.86){
 const off=round(hz*start),len=round((last-first)*hz/rate)
 const a=sqrt(1-pan),b=sqrt(1+pan)
 let left=0,right=0
 for(let i=0;i<len&&off+i<n;i++){
   const u=first*hz+i*rate,j=floor(u),d=u-j
   if(2*j+3>=src.length)break
   left+=low*((1-d)*src[2*j]+d*src[2*j+2]-left)
   right+=low*((1-d)*src[2*j+1]+d*src[2*j+3]-right)
   if(off+i<0)continue
   const g=gain*S(0,hz*fade,min(i,len-i))/32768
   l[off+i]+=a*left*g;r[off+i]+=b*right*g
 }
}
// Stagger and change the listening angle between the near crowd and the square.
// The vocal reactions stay attached to the events even when the show changes pace.
const far=source('music-52s-98a0a42ce198.wav')
field(far,-.65,1.45,12.81,3.15,1.005,.09,.53,.47)
field(far,22.61,3.85,51.89,3.48,.955,-.08,3.3,.61)
field(far,65.44,17.44,51.76,3.89,1.012,.26,2.82,.56)
field(people,-.91,.42,7,.91,1,-.19,.51,.47)
field(people,-1.32,10.1,15,.91,.97,.5,.55,.27)
field(people,2.61,27.25,30.89,1.54,.96,.39,.45,.31)
field(people,4.35,2.77,8.72,.92,.93,.03,1.9,.18)
field(people,21.34,.2,10.87,.88,.94,-.34,2.9,.11)
field(people,26.41,24.9,30.89,1.64,1,.32,.97,.56)
field(people,29.63,9.22,15.35,1.35,1.025,-.37,.86,.39)
field(people,32.1,2.6,9.9,1.32,.956,.48,1.04,.25)
field(people,36.54,11.68,19.7,1.65,.978,-.17,.5,.79)
field(people,41.1,22.72,30.86,1.11,1.017,.27,1.51,.36)
field(people,44.12,.08,6.13,1.07,.982,-.55,1.36,.4)
field(people,47.41,23.32,30.2,.52,1,.42,.67,.32)
field(people,51.95,9.7,14.92,.54,1.034,.31,1.53,.19)
field(people,56.23,26.6,30.98,.68,.95,-.38,.82,.3)
field(people,58.47,1.13,5.95,.95,.984,.37,1.31,.31)
field(far,59.81,20.37,25.62,4.63,.94,-.31,.63,.41)
field(people,63.22,9.73,14.66,1.32,.928,-.51,1.26,.22)
field(people,66.89,22.31,30.79,1.18,1.041,.55,.97,.36)
field(people,70.94,17.17,22.72,.88,.98,.24,.8,.37)
field(people,74.6,10.55,14.81,1.11,1.02,.07,.71,.23)
field(people,75.3,26.56,30.95,1.25,.966,-.54,.83,.46)
field(people,78.55,1.46,6.11,1.18,.98,.31,.92,.33)
field(people,81.34,6.26,11.76,.86,.965,.05,1.22,.48)
field(far,90.62,1.35,21.18,2.56,1.,.21,1.1,.53)
field(people,90.69,14.35,21.76,1.39,1.02,-.18,1.22,.59)
field(people,96.16,25.1,30.76,1.01,.92,.25,.7,.31)
field(people,99.41,5.33,13.82,.71,.956,-.37,1.12,.4)
field(people,85.46,24.1,30.92,1.1,1,.12,1.26,.38)
field(people,87.6,9.85,15.16,.6,.97,-.2,.95,.2)
for(let i=0;i<n;i++){
 let t=i/hz,att=1.-.43*S(50,53,t)*S(58.56,55,t)-.33*S(38.87,39.47,t)*S(40.24,40.,t)
 l[i]*=att;r[i]*=att
}
// Individual runs rather than regularly repeated pops.
for(const cue of [[-.17,.28,1.87,.19,1,-.55],[3.55,.32,3.36,.55,.93,.43],[9.32,1.67,3.65,.43,1.09,-.7],
[17.49,.42,2.93,.51,.83,.75],[22.42,1.26,3.72,.34,1.16,-.32],[27.71,.15,3.66,.25,.98,.59],
[31.87,.84,2.38,.39,1.16,-.3],[36.52,.31,3.6,.49,1.13,.57],[40.23,.34,3.64,.56,.88,-.09],
[44.08,1.08,3.24,.23,1.12,.78],[49.74,1.27,3.26,.12,.88,-.4],[57.45,2.1,3.76,.1,.92,.5],
[60.47,.21,3.76,.38,1.07,-.31],[66.12,1.61,3.13,.33,.98,.2],[70.21,.27,2.51,.3,.89,-.55],
[75.95,.68,2.36,.16,1.02,.61],[80.89,1.54,3.78,.29,.86,-.65],[83.7,.31,3.56,.51,.96,.24],
[90.2,.81,2.13,.087,.79,-.6],[91.92,.36,3.77,.31,.91,.3],[96.21,1.04,3.43,.137,.88,-.42]])field(fire,...cue,.16,.52)
for(let [time,rate,gain,pan] of [[2.96,.96,4,.18],[8.13,.73,6.4,-.38],[10.8,.85,4.1,.66],[15.12,1.23,6.3,-.56],[16.88,.8,5.5,.48],[20.01,1.1,4.73,-.4],[22.8,.88,3.65,.39],[30.52,.74,5.8,-.1],[32.95,.87,4.8,.49],[35.58,1.03,7.3,-.37],[37.28,1.4,4.47,.32],[40,.72,10.8,-.1],[42.13,1.02,4.28,.65],[46,.9,1.85,.21],[59,.87,3.04,-.45],[63.98,.87,4.01,.61],[69.47,.76,3.7,-.41],[72.51,1.1,2.67,.47],[82.61,.9,4.46,-.55],[88.06,1.,3.7,.22]])field(fire,time,12.36,16.99,gain,rate,pan,.26,.72)
function place(t,d,pan,fn){
 const off=Math.round(hz*t),ll=sqrt(.5-pan*.5),rr=sqrt(.5+pan*.5)
 for(let i=0;i<hz*d&&i+off<n;i++){
   let v=fn(i/hz,i/hz/d)
   if(i+off>=0){l[off+i]+=ll*v;r[off+i]+=rr*v}
 }
}
function noise(t,d,amp,decay,pan,lo,hi,attack){
 let a=0,b=0
 place(t,d,pan,(u,p)=>{a+=lo*(rn()-a);b+=hi*(a-b);return (a-b)*amp*S(0,attack,u)*exp(-u/decay)*(1-S(.7,1,p))})
}
function shell(t,v,p){
 noise(t,2.6,v*2.4,.6,p,.023,.003,.009)
 noise(t+.02,1,v*.56,.098,p,.65,.02,.006)
 noise(t+.261,2,v*.83,.5,-p,.048,.009,.132)
 for(let i=0;i<150;i++)noise(t+.084+pow(abs(rn()),.8)*1.96,.075,v*(.022+.075*abs(rn())),.014+.005*rn(),rn(),.52,.11,.002)
 const speed=.84+rn()*.18
 field(fire,t-.122/speed,6.865,8.47,v*(.83+rn()*.26),speed,p,.065,.57)
 field(fire,t-.112/speed,19.01,21.51,v*(.55+rn()*.25),speed,-p*.49,.05,.43)
}
for(let q of [[.26,.068,-.24],[2.88,.71,.07],[8.05,.91,-.08],[10.67,.4,-.51],[11.76,.49,.69],[13.9,.26,.52],[15.1,.22,-.21],[16.17,.33,-.66],[17.07,.76,.03],[18.03,.27,.62],[18.79,.23,-.72],[20.19,.27,.02],[21.89,.33,-.31],[22.84,.36,.48],[24.46,.19,-.44],[25.36,.14,.2],[28.4,.13,.22],[30.53,.28,-.52],[32.45,.28,.36],[34.8,.2,-.5],[36.27,.37,.61],[37.08,.31,-.32],[38.3,.19,.05],[40.025,1.48,.008],[40.25,.79,-.62],[40.31,.77,.57],[43.1,.21,.36],[47.32,.11,-.37],[51.37,.08,.32],[56.3,.075,-.32],[59.47,.17,.51],[61.53,.4,-.45],[64.66,.18,.53],[67.87,.3,.4],[70.30,1.02,.0],[70.38,.66,-.58],[70.42,.66,.56],[70.78,.72,-.68],[70.82,.72,.68],[71.34,.68,-.42],[71.40,.64,.44],[75.45,.26,-.48],[76.35,.22,.50],[79.40,.24,.56],[80.65,.22,-.52],[83.40,.34,-.40],[84.95,.26,.54],[87.45,.21,.47],[88.95,.18,-.49],[91.50,.42,-.5],[92.10,.36,.61],[93.65,.21,-.32],[94.00,.24,.38],[96.72,.087,-.41],[101.23,.073,.52]]) shell(...q)
// Silky panoramic Blue Tears willow shimmer cascades right after the 3 waves (70.6..74.8s)
for(let side of [-1,1]){
  noise(70.55, 3.6, .20, 2.2, side*.75, .28, .055, .35)
  noise(71.45, 3.2, .16, 2.0, side*.45, .34, .075, .45)
}
for(let side of [-1,1]){
 noise(7.71,11.13,.31,18,side,.024,.003,4.6)
 noise(12.63,12.3,.22,18,side,.032,.006,3.78)
 noise(21.41,9.1,.142,12,side,.029,.005,4.3)
 noise(40.04,6.13,.25,2.5,side,.026,.002,.22)
}
for(let i=0;i<15;i++)noise(10.7+rn()*4.55+4.04,.89,.29,.65,rn(),.162,.037,.34)
for(let i=0;i<83;i++)noise((i<12?30.36+i*.121:i<44?32.09+(i-12)*.094:36.02+(i-44)*.043),.6,.083,.57,.88*rn(),.26,.098,.2)
for(const s of [2.,7.33])noise(s,.83,.115,1.63,-.021,.39,.127,.41)
const { addScore } = require('./score.cjs')
// Mix authentic multi-child playful chorus (opening) + single young Chinese boy (koi encounter)
// sourced directly from Omni 1.2 Flash native 48kHz stereo voice-acting tracks.
const kidsChorus = source('kids_chorus.wav')
const kidsCheer  = source('kids_cheer.wav')
const boyGasp    = source('boy_gasp.wav')
const boyLine2   = source('boy_line2.wav')
const boyGiggle  = source('boy_giggle.wav')

// Gently carve room in the ambient crowd/fireworks bed during the children's lines & wormhole breath
for(let i=0;i<n;i++){
  const t = i / hz
  const vDuck1 = 1 - 0.34 * S(0.0, 0.10, t) * (1 - S(2.15, 2.75, t)) - 0.12 * S(2.85, 3.20, t) * (1 - S(5.80, 6.40, t))
  const vDuck2 = 1 - 0.40 * S(51.45, 51.85, t) * (1 - S(55.85, 56.50, t))
  const holeDuck = 1 - 0.72 * S(68.6, 69.92, t) * (1 - S(70.12, 70.50, t))
  const bed = 0.86 * vDuck1 * vDuck2 * holeDuck
  l[i] *= bed; r[i] *= bed
}
addScore(l,r,108)

function placeStereoVoice(src, startSec, gain, pan = 0, room = 1.0) {
  const off = round(hz * startSec)
  const samples = floor(src.length / 2)
  const gL = sqrt(1 - pan), gR = sqrt(1 + pan)
  // Subtle natural outdoor lantern-street early reflections (32ms, 68ms)
  const taps = [[0, 1.0, 1.0], [round(0.032 * hz), 0.12 * room, 0.16 * room], [round(0.068 * hz), 0.07 * room, 0.05 * room]]
  for (let i = 0; i < samples; i++) {
    const u = i / hz
    const env = S(0, 0.018, u) * S(samples / hz, samples / hz - 0.04, u)
    const sL = (src[2 * i] / 32768) * gain * env
    const sR = (src[2 * i + 1] / 32768) * gain * env
    for (const [d, wL, wR] of taps) {
      const idx = off + i + d
      if (idx >= 0 && idx < n) {
        l[idx] += sL * gL * wL
        r[idx] += sR * gR * wR
      }
    }
  }
}

// Act 1 Opening: Group of joyful Chinese kids shouting BEFORE telescope fireworks burst (2.71s)!
// "哇！放烟花了，快过来看看！" (0.02s -> 2.19s, naturally balanced outdoor level)
placeStereoVoice(kidsChorus, 0.02, 0.62, -0.05, 1.05)
// "快看快看！" + playful kids' bubbling laughter (2.85s -> 6.22s, right AFTER telescope firework blooms at 2.71s!)
placeStereoVoice(kidsCheer,  2.85, 0.35,  0.12, 1.40)

// Act 5 Palm Koi Encounter: Single 8-year-old Chinese boy — shifted ~0.8s earlier & gently lowered!
// Soft breathy gasp of amazement as golden koi glides toward his palm (51.55s -> 52.32s)
placeStereoVoice(boyGasp,    51.55, 0.58, -0.14, 0.85)
// Tender wondering boy voice: "它游过来了。" (53.02s -> 54.28s, 0.86s earlier, locked to shifted subtitle!)
placeStereoVoice(boyLine2,   53.02, 0.62, -0.16, 0.90)
// Sweet innocent little boy giggle as koi sparkles over his palm (54.95s -> 55.95s)
placeStereoVoice(boyGiggle,  54.95, 0.52, -0.14, 0.95)

// Export aligned stereo masters (96s film WAV + 108s web MP3) at broadcast-friendly cinematic loudness.
for(const len of [96,108]){
 const pcm=Buffer.alloc(len*hz*4)
 for(let i=0;i<hz*len;i++){
   let g=2.20*S(0,.04,i/hz)*S(len,len-(len===96?.95:3.4),i/hz)
   pcm.writeInt16LE(round(29800*Math.tanh(l[i]*g)),4*i)
   pcm.writeInt16LE(round(29800*Math.tanh(r[i]*g)),4*i+2)
 }
 const out=len===96?'festival-96s.wav':'assets/location/ambience.mp3'
 execFileSync(ff,['-v','error','-y','-f','s16le','-ar','48000','-ac','2','-i','pipe:0',...(len===96?['-c:a','pcm_s16le']:['-c:a','libmp3lame','-b:a','224k']),out],{input:pcm})
}
