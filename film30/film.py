import os,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
(ROOT/"check").mkdir(exist_ok=True)
sys.path.insert(0,str(ROOT/'_lib'))
import time,subprocess,math
import numpy as np
import moderngl as gl
from PIL import Image,ImageDraw
from imageio_ffmpeg import get_ffmpeg_exe
from camera import *
from geometry import meshes
from sparks import elements,hits,bursts
import shaders as sh
OUT=ROOT.parent/'2027跨年_灯火人间_30秒横屏.mp4'
def glow(t,m,lens):
    centers=[];lights=[]
    def add(pt,w,color,flash):
        q=m[:,:3]@pt+m[:,3]
        if q[2]<=0:return
        xy=q[:2]/q[2]*.5+.5
        centers.append([*xy,w*lens/q[2],flash])
        lights.append(color)
    heat=0
    if 3.2<=t<13.5:
        heat=(.76+.14*sin(t*37)+.12*sin(t*12))*smooth((t-3.32)*.9)
        for tm,powr in hits:
            a=t-tm
            if 0<a<2.2:
                power=(1-a/2.2)**2
                heat+=1.45*np.exp(-a*7.)
                add(vec(.5*a,2.+2.2*a,.2),3.74+a*4,vec(1.,.235,.036)*power,1.7*np.exp(-a*17))
        add(vec(0,1.35,0),6.13,vec(.68,.164,.019)*heat,.02)
    if t>=12.76:
        for start,x,y,z,r,d,c1,c2,n in bursts:
            a=t-start
            if 0<a<d+1.:
                level=.305*(.74 if start<19 else .4)*((1.-a/(d+1))**1.79)
                pt=vec(x+a*2.,y-a*a,z)
                if t<13.5:pt=near_to_far(t)(pt,True)
                add(pt,r*(.57+.58*a),np.array(c1)*level+.007,1.42*np.exp(-a*13))
    if 13.5<=t<14.65:heat=.47*(1.-smooth((t-13.5)/.82))
    return heat,centers,lights
def transform(t):
    m,c,lens=camera(t)
    if 3.2<=t<6.3:
        u=(t-3.2)/3.1
        m[0]+=m[2]*(.59-.39*u)
        m[1]+=m[2]*(.49-.29*u)
    elif 6.3<=t<7.53:
        w=(1-(t-6.3)/1.23)**2
        m[0]+=m[2]*(.2*w)
        m[1]+=m[2]*(.2*w)
    e=np.eye(4,dtype='f')
    e[:3]=m
    return m,c,lens,e
def renderer(W,H):
    ctx=gl.create_standalone_context(require=330)
    print('Renderer',ctx.info['GL_RENDERER'],flush=True)
    sz=(W,H)
    def tex(pic):
        rgb=Image.open('assets/'+pic+'.png').convert('RGB')
        a=ctx.texture(rgb.size,3,rgb.tobytes())
        a.repeat_x=False;a.repeat_y=False
        a.build_mipmaps()
        return a
    plates=[tex(name) for name in ['market','aerial','river']]
    noise=ctx.texture((256,256),1,np.random.default_rng(2027).integers(0,256,(256,256),dtype='u1').tobytes())
    def buf(fmt='f2'):
        a=ctx.texture(sz,4,dtype=fmt)
        a.repeat_x=False;a.repeat_y=False
        return a
    geo,fx,composite,output=buf(),buf(),buf(),buf('f1')
    depth=ctx.depth_renderbuffer(sz)
    meshfb=ctx.framebuffer([geo],depth)
    particlefb=ctx.framebuffer([fx],depth)
    stage=ctx.framebuffer([composite])
    final=ctx.framebuffer([output])
    def prog(v,f):
        s=ctx.program(vertex_shader=v,fragment_shader=f)
        if 'resolution' in s:s['resolution'].value=sz
        return s
    shader=prog(sh.mesh_v,sh.mesh_f)
    sbuf=ctx.buffer(reserve=48*150000,dynamic=True)
    mesh=ctx.vertex_array(shader,[(sbuf,'3f 3f 3f 3f','pt','normal','color','attr')])
    spark=prog(sh.spark_v,sh.spark_f)
    pbuf=ctx.buffer(reserve=40*100000,dynamic=True)
    trail=ctx.vertex_array(spark,[(pbuf,'3f 3f 3f 1f /i','a','b','col','rad')])
    bg=prog(sh.screen,sh.back_f)
    quad=ctx.vertex_array(bg,[])
    for name,j in [('plate',0),('fx',1),('mesh',2),('noiseMap',3),('bank',5)]:bg[name].value=j
    post=prog(sh.screen,sh.finish_f)
    post['src'].value=4
    post['noiseMap'].value=3
    finish=ctx.vertex_array(post,[])
    def frame(t):
        m,c,lens,e=transform(t)
        heat,centers,lights=glow(t,m,lens)
        for s in (shader,spark,bg,post):
            if 't' in s:s['t'].value=float(t)
            if 'cam' in s:s['cam'].write(e.T.copy().tobytes())
            if 'heat' in s:s['heat'].value=float(heat)
            if 'eye' in s:s['eye'].value=tuple(c)
        inv=np.eye(4,dtype='f')
        inv[:3,:3]=np.linalg.inv(m[:3,:3])
        bg['invRot'].write(inv.T.copy().tobytes())
        bg['count'].value=len(centers)
        for k,n,d in [('centers',centers,4),('lights',lights,3)]:
            data=np.zeros((12,d),'f')
            if n:data[:len(n)]=n
            bg[k].write(data.tobytes())
        ctx.enable_only(gl.DEPTH_TEST)
        particlefb.use()
        particlefb.depth_mask=True
        particlefb.clear()
        meshfb.use()
        meshfb.clear()
        faces=meshes(t)
        if faces is not None:
            if t>=13.5:faces[:,:3]=near_to_far(t)(faces[:,:3])
            sbuf.write(faces.tobytes())
            mesh.render(vertices=len(faces))
        particlefb.use()
        particlefb.depth_mask=False
        ctx.enable(gl.BLEND)
        ctx.blend_func=(gl.ONE,gl.ONE)
        batches=elements(t)
        if batches is not None and len(batches):
            pbuf.write(batches.tobytes())
            trail.render(vertices=6,instances=len(batches))
        ctx.enable_only(0)
        fx.build_mipmaps(max_level=6)
        if t<3.2:geo.build_mipmaps(max_level=4)
        plates[0 if t<3.2 else 2].use(0)
        plates[1].use(5)
        fx.use(1);geo.use(2);noise.use(3)
        stage.use()
        quad.render(vertices=3)
        composite.build_mipmaps(max_level=6)
        composite.use(4)
        final.use()
        finish.render(vertices=3)
        return final.read(components=3,alignment=1)
    return frame
def proof(times,tag='proof',w=960,h=540):
    render=renderer(w,h)
    sw,sh=480,270
    sheet=Image.new('RGB',(sw*3,sh*((len(times)+2)//3)))
    tick=time.time()
    for i,t in enumerate(times):
        im=Image.frombytes('RGB',(w,h),render(t))
        im.save(f'check/{t:.2f}.jpg',quality=94)
        small=im.resize((sw,sh),Image.Resampling.LANCZOS)
        ImageDraw.Draw(small).text((6,5),str(t),fill='white',stroke_width=1,stroke_fill='black')
        sheet.paste(small,(sw*(i%3),sh*(i//3)))
    sheet.save('check/'+tag+'.jpg',quality=93)
    print(len(times),'frames',time.time()-tick)
def export():
    w,h=1920,1080
    render=renderer(w,h)
    fps=30
    proc=subprocess.Popen([get_ffmpeg_exe(),'-y','-loglevel','error','-f','rawvideo','-vcodec','rawvideo','-s','1920x1080','-pix_fmt','rgb24','-r','30','-i','-','-i','check/edit.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','fast','-threads','8','-crf','16','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-b:a','224k','-movflags','+faststart',str(OUT)],stdin=subprocess.PIPE)
    tick=time.time()
    try:
        for i in range(900):
            f=render(i/fps)
            proc.stdin.write(f)
            if i%60==0:print(i,round(time.time()-tick,2),flush=True)
    finally:proc.stdin.close()
    if proc.wait()!=0:raise RuntimeError('ffmpeg failed')
    print('Done',OUT,OUT.stat().st_size,round(time.time()-tick,2))
if __name__=='__main__':
    if 'render' in sys.argv:export()
    elif len(sys.argv)>1:proof([float(u) for u in sys.argv[1:]],'detail',1920,1080)
    else:proof([.01,1.4,3.15,3.23,5.05,6.25,6.31,7.07,8.9,9.65,10.6,11.27,12.14,12.69,13.4,13.55,14.87,15.93,16.97,17.81,18.57,19.3,20.85,22.7,24.,25.88,26.9,27.91,28.65,29.25])
