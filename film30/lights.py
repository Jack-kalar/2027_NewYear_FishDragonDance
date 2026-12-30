from camera import *
from PIL import Image,ImageFont,ImageDraw
from scipy.optimize import linear_sum_assignment
from scipy.spatial.distance import cdist
from functools import lru_cache
rng=np.random.default_rng(5901)
# Each sample is one aircraft. The formation carries the same number of lamps through all holds.
def glyph(ch,sz):
    font=ImageFont.truetype('C:/Windows/Fonts/simkai.ttf',560)
    im=Image.new('L',(760,760))
    draw=ImageDraw.Draw(im)
    draw.text((380,380),ch,font=font,fill=255,anchor='mm',stroke_width=6)
    p=im.getbbox()
    im=im.crop(p)
    # hexagonal packing with stroke coverage
    a=np.asarray(im)
    pitch=max(a.shape)/sz
    y,x=np.mgrid[0:a.shape[0]:pitch*.88,0:a.shape[1]:pitch]
    x=(x+pitch*(.25+.5*(np.arange(len(y))[:,None]%2)))
    y+=pitch*.25
    k=a[np.minimum(y.astype('i'),a.shape[0]-1),np.minimum(x.astype('i'),a.shape[1]-1)]>85
    return (np.stack([x[k]-a.shape[1]*.5,-y[k]+a.shape[0]*.5],axis=-1)/max(a.shape))*28.5
def line(points,spacing=1.1):
    q=np.array(points)
    d=np.cumsum(np.r_[0,np.linalg.norm(np.diff(q,axis=0),axis=1)])
    return np.stack([np.interp(np.linspace(0,d[-1],int(d[-1]/spacing)+1),d,v) for v in q.T],axis=1)
def arc(x,y,rx,ry,lo=0,hi=2*pi,spacing=1.1):
    a=np.linspace(lo,hi,100)
    q=line(np.column_stack([x+rx*np.cos(a),y+ry*np.sin(a)]),spacing)
    return q[:-1] if hi-lo>6.28 else q
def digits():
    n=[]
    for i,ch in enumerate('2027'):
        for r in (-.64,.64):
            if ch=='0':
                q=arc(0,0,6.85+r,10.6+r,spacing=1.18)
            elif ch=='2':
                q=np.vstack([arc(-.1,4.25,6.5+r,6.35+r,pi*.97,-.24,1.17)[:-1],
                    line([(6.2+r,2.85), (4.6+r,.1),(-6.4+r*2,-9.8+r),(7.45,-9.8+r)],1.18)])
            else:
                q=line([(-7.1,10.0+r),(6.7+r*1.6,10.0+r),(-2.55+r,-10.7)],1.16)
            n.extend(q+np.array([(i-1.5)*18.6,73]))
    return np.array(n)
def ornaments():
    groups=[]
    for side in [-1,1]:
        paper=[arc(0,0,10,9),arc(0,0,7.7,9.4),arc(0,0,3.15,9.5),line([(0,10),(0,22)])]
        bands=[line([(-4,y),(4,y)]) for y in (-10.5,-9.3,9.3,10.5)]
        bands.extend([line([(0,-11),(0,-14)]),arc(0,-14,1.25,1.25)])
        paper.extend([line([(d,-16),(d+.9,-22+abs(d)*.63)]) for d in [-1.25,0,1.25]])
        cloud=[line([(42,73),(49,73),(52,76),(56,76),(59,79),(63,79),(65,77),(65,75),(63,74),(61,75)]),
               line([(47,70),(57,70),(60,72),(68,72),(71,74)])]
        for points,j in [(paper,2),(bands,1),(cloud,3)]:
            a=np.vstack(points)
            if j!=3:a+=np.array([86.5,47])
            a[:,0]*=side
            groups.append((a,j))
    return groups
@lru_cache(None)
def formations():
    sets=[]
    for words in ('岁岁平安','万事胜意','新年快乐'):
        sets.append(np.vstack([glyph(ch,28)+[(i-1.5)*32.6,40.5] for i,ch in enumerate(words)]))
    n=min(map(len,sets))
    print("Drone glyph samples",list(map(len,sets)),flush=True)
    # thin in crowded regions only
    shapes=[]
    for p in sets:
        if len(p)>n:
            dist=cdist(p,p)
            density=np.sum(np.exp(-dist**2/4.2),axis=0)+rng.random(len(p))*.16
            keep=np.ones(len(p),bool)
            for _ in range(len(p)-n):
                i=density.argmax()
                keep[i]=False
                density-=np.exp(-dist[i]**2/4.2)
                density[i]=-100
            p=p[keep]
        if shapes:
            _,k=linear_sum_assignment(cdist(shapes[-1],p,metric='sqeuclidean'))
            p=p[k]
        shapes.append(p)
    groups=[(digits(),1),*ornaments()]
    tags=np.concatenate([np.zeros(n),*[np.full(len(a),j) for a,j in groups]]).astype('i')
    total=len(tags)
    print("Formation size",total,flush=True)
    depth=rng.normal(size=(total,1))*.28
    pts=[np.column_stack([np.vstack([p,*[g for g,j in groups]]),depth]) for p in shapes]
    # stream of lights sweeping in over the far bank
    x=pts[0][:,0]*1.18+rng.normal(size=total)*5
    y=15+np.sin(x*.042)*7+rng.normal(size=total)*3.5+(pts[0][:,1]-30)*.22
    start=np.stack([x,y,rng.uniform(-19,16,total)],axis=1)
    return np.array(pts),start,tags,rng.uniform(-1,1,(6,total))
def drones(t):
    pts,start,tags,(a,b,c,d,e,h)=formations()
    u=smooth((t-18.00-a*.32-start[:,0]*.0036)/2.13)
    p=start+(pts[0]-start)*u[:,None]
    p[:,0]+=np.sin(pi*u)*(b*5+6)
    p[:,1]+=np.sin(pi*u)*(16+c*10)
    p[:,2]+=np.sin(pi*u)*d*16
    base=[(3.9,1.73,.37), (1.16,3.4,4.85), (4.5,2.50,.63)]
    col=np.tile(base[0],(len(p),1))
    for i,tm in enumerate((22.00,25.24)):
        q=smooth((t-tm-a*.14-.0017*p[:,0])/1.28)
        p+=(pts[i+1]-pts[i])*q[:,None]
        wave=np.sin(pi*q)*(tags==0)
        p[:,1]+=wave*(c*10+3*np.sin(p[:,0]*.063))
        p[:,0]+=wave*d*4
        p[:,2]+=wave*h*16
        col=col*(1-q[:,None])+q[:,None]*base[i+1]
        col*=1-.61*wave[:,None]
    col[tags==1]=[4.5,2.5,.77]
    col[tags==2]=[4.6,.22,.047]
    col[tags==3]=[4.1,1.42,.20]
    p[:,1]+=9.5*u
    p[:,0]+=.058*np.cos(t*2.3+4*c)
    p[:,1]+=.08*np.sin(t*1.95+4*h)
    sweep=(1+np.cos(t*2.5-p[:,0]*.049+p[:,1]*.04))*.5
    g=(.85+.55*sweep**8+.09*np.sin(t*5.+h*15))*smooth((u+.01)*4)*(.33+.67*u)
    col=col*g[:,None]
    return p,p,col,2.1+.19*e
