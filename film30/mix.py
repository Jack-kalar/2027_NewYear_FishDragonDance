"""Edit the existing project's stereo master for the shorter cut.
Reuse the project sound effects to underline the change in camera distance.
"""
from film import *
import wave
from scipy import signal
sys.path.insert(0,str(ROOT.parent))
from make_audio import synth_firework_boom, synth_datiehua_sfx, synth_fire_spin_bed, mix_stereo
sr=48000
original=next(ROOT.parent.glob('*电影横屏版.mp4'))
if not Path('check/original.wav').is_file():
    subprocess.run([get_ffmpeg_exe(),'-v','error','-i',str(original),'-vn','-ar',str(sr),'-ac','2','-c:a','pcm_s16le','check/original.wav'],check=True)
with wave.open('check/original.wav') as wav:
    assert wav.getframerate()==sr and wav.getnchannels()==2
    pcm=np.frombuffer(wav.readframes(wav.getnframes()),dtype='<i2').astype('f').reshape(-1,2)/32768.
track=np.zeros((30*sr,2))
def clip(at,src,dur,level,rise,fall):
    pos,offset,n=[round(s*sr) for s in [at,src,dur]]
    tt=np.arange(n)/sr
    envelope=np.sin(.5*pi*sat(tt/rise))*np.sin(.5*pi*sat((dur-tt)/fall))
    track[pos:pos+n]+=level*pcm[offset:offset+n]*envelope[:,None]
# Transient points of the original stereo master: 15, 27, 46.8 seconds.
clip(0,0,6.32,.83,.16,.63)
clip(5.52,14.37,8.16,.87,.32,.47)
clip(12.88,26.40,6.90,.81,.36,.82)
clip(18.71,45.85,11.29,.95,.74,.99)
# Tame the pitched electronic high mids and retain the bass and crackling tails.
eq=signal.butter(2,[520,2390],btype='bandpass',fs=sr,output='sos')
track-=.47*signal.sosfiltfilt(eq,track,axis=0)
early=signal.butter(2,2850,fs=sr,output='sos')
ambient=signal.sosfilt(early,track,axis=0)
delay=np.zeros_like(ambient)
for i,(lag,db) in enumerate([(.077,.137),(.147,.111),(.212,.076),(.362,.063),(.53,.038),(.82,.022)]):
    n=round(lag*sr)
    delay[n:]+=ambient[:-n,::1 if i%2==0 else -1]*db
track+=delay
def add(at,snd,gain,pan):
    mix_stereo(track[:,0],track[:,1],at,snd[:max(0,len(track)-int(at*sr))],gain,pan)
spin=np.column_stack(synth_fire_spin_bed(9.8))
track[round(3.22*sr):round(3.22*sr)+len(spin)]+=spin*.32
# A short reverse cymbal-like swell taken from the project's cast-iron sound.
swish=synth_datiehua_sfx(927)[:21600]
add(2.74,swish[::-1],.14,.62)
add(3.19,swish,.14,-.35)
for i,(start,x,y,z,r,d,c1,c2,n) in enumerate(bursts):
    pan=np.clip(x/105,-.92,.92)
    vol=.24 if r>30 else (.158 if start<19 else .115)
    s=synth_firework_boom(3260+i,1.,r>47,i==7)
    add(start+.08,s,vol,pan)
    add(start+.266,s,vol*.28,-pan)
    if start<19:
        # short close report followed by softer echoes
        for j in range(3):
            a=round(4090+j*1648)
            snap=synth_datiehua_sfx(454+i*7+j)[:a]*np.linspace(1.,0.,a)**.6
            add(start+.138+j*.096,snap,.092/(1+j),pan*.62)
track=signal.sosfilt(signal.butter(2,28,btype='highpass',fs=sr,output='sos'),track,axis=0)
env=smooth(np.arange(len(track))[::-1]/(sr*1.01))
track=.91*np.tanh(track*1.65)*env[:,None]
with wave.open('check/edit.wav','wb') as f:
    f.setparams((2,2,sr,len(track),'NONE','not compressed'))
    f.writeframes((32767*track).astype('<i2').tobytes())
print('dB peak/rms',20*np.log10([np.abs(track).max(),np.sqrt((track**2).mean())]))
