from lights import drones
from camera import *
from functools import lru_cache

def angle(t):
    return 5.65*(t-6.3)+.39*np.sin(2.8*t)
def pot(t,side):
    a=angle(t)
    tilt=.32*np.sin(t*2.61)+.16
    return 1.73*side*np.cos(a),1.57+side*tilt,1.73*side*np.sin(a)
def pack(p,q,c,r):
    b=np.empty((len(p),10),np.float32)
    b[:,:3]=p;b[:,3:6]=q;b[:,6:9]=c;b[:,9]=r
    return b
@lru_cache(None)
def making():
    g=np.random.default_rng(900)
    n=108000
    tt=np.linspace(3.32,13.52,n)
    s=g.choice([-1,1],n)
    a=angle(tt)+g.normal(.59,.31,n)+(s<0)*pi
    speed=g.uniform(4,14,n)*(.96+.16*np.sin(11*tt))
    height=g.normal(2.7+2.45*np.sin(tt*5.38),2.12,n)
    p=np.stack(pot(tt,s),axis=1)
    v=np.stack([np.cos(a)*speed,height,np.sin(a)*speed],axis=1)
    k=g.uniform(.37,1.28,n)
    power=g.lognormal(-.32,.76,n)
    life=g.uniform(.28,1.25,n)
    idx=g.uniform(0,30,n)
    return tt,p,v,k,power,life,idx
def spin(t):
    data=making()
    j=slice(*np.searchsorted(data[0],[t-1.26,t]))
    ts,p,v,k,l,life,ph=[q[j] for q in data]
    a=t-ts
    ok=(a<life)
    a,p,v,k,l,life,ph,ts=[q[ok] for q in (a,p,v,k,l,life,ph,ts)]
    def pos(x):
        dx=-np.expm1(-x*k)/k
        q=p+v*dx[:,None]
        q[:,1]-=5.6*x*x
        return q
    q=pos(a)
    r=pos(np.maximum(a-.047-.023*np.cos(ph),0))
    e=(a/life)
    lum=(1-e**2)*l*(.76+.24*np.sin(ph+t*31))*(.75+1.8*np.exp(-9*a))
    lum*=smooth((ts-3.32)/1.65)*(1.-smooth((ts-12.47)/.6))
    col=np.stack([lum*2.55,lum*(.26+.86*np.exp(-a*6)+.15*np.sin(ph)),lum*(.016+.24*np.exp(-a*13))],axis=1)
    ok=q[:,1]>-.2
    yield pack(q[ok],r[ok],col[ok],.45+.49*np.sqrt(l[ok]))
    for side in [-1,1]:
        s=np.linspace(0,.41,75)
        tt=t-s
        h=np.stack(pot(tt,side),axis=1)
        h2=np.stack(pot(tt-.006,side),axis=1)
        glow=np.exp(-s*14)*smooth((t-3.32)/1.5)*(1.-smooth((t-12.5)/.6))
        yield pack(h,h2,glow[:,None]*[8.0,2.9,.28],1.55+2.3*glow)
        yield pack(h[:1],h[:1],glow[:1,None]*[3.5,.94,.08],10.)
    # impacts on wet planks and river
    mask=(q[:,1]<0)&(q[:,1]>-1.55)
    z=q[mask].copy()
    near=(z[:,0]**2+z[:,2]**2<3.4**2)
    z[:,1]=np.where(near,0,-.36)+.16*np.abs(np.sin(z[:,1]*3))+.01
    yield pack(z,z,col[mask]*.5,.78)
hits=[(6.95,7.8),(8.35,9.2),(9.75,11.7),(11.10,12.8),(12.55,14.4)]
@lru_cache(None)
def molten(n,i):
    g=np.random.default_rng(731+i)
    # parabolic umbrella of liquid metal separating into fine droplets
    az=g.uniform(-pi,pi,n)
    dr=g.uniform(.08,1.,n)**.7
    vy=(1.-dr**2*.49)*g.normal(1.03,.114,n)
    v=np.stack([dr*np.sin(az)*.94,vy,dr*np.cos(az)*.94],axis=1)
    return (v,g.uniform(0,.109,n)**1.1,g.lognormal(-.31,.9,n),g.uniform(.56,1.91,n),g.uniform(0,7,n))
def iron(t):
    for i,(start,power) in enumerate(hits):
        a=t-start
        if not 0<a<2.04:continue
        v,lag,pw,lifes,ph=molten(4300+i*1050,i)
        ag=a-lag
        k=(ag>=0)&(ag<lifes)
        v,ag,pw,lifes,ph=[x[k] for x in (v,ag,pw,lifes,ph)]
        def pos(x):
            h=v*(power*(-np.expm1(-.61*x)/.61))[:,None]
            h[:,1]+=1.85-4.95*x*x
            return h
        p=pos(ag)
        q=pos(np.maximum(ag-.047-.014*np.sin(ph),0))
        lum=pw*(.77+.23*np.cos(t*36+ph))*(1-(ag/lifes)**2.6)*(.48+1.4*np.exp(-ag*5))
        c=np.column_stack((2.94*lum,lum*(.94-np.minimum(.84,ag*.77)),lum*(.016+.33*np.exp(-ag*4))))
        ok=p[:,1]>-.28
        yield pack(p[ok],q[ok],c[ok],.46+.58*np.sqrt(pw[ok]))
        k=(p[:,1]>-.75)&(p[:,1]<.02)
        v=p[k].copy()
        v[:,1]=.014+np.abs(.12*np.sin(v[:,1]*4))
        yield pack(v,v,c[k]*.61,.86)

# t, world XYZ, radius, lifetime, primary and secondary stars, count
gold=[3.9,1.91,.54];white=[3.5,3.25,2.82];coral=[4.4,.135,.124];ice=[.47,1.77,3.9]
jade=[.15,3.41,2.38];pink=[3.87,.46,1.48]
bursts=[
    (14.04, -34,65,-21,36,2.44,gold,coral,198),
    (14.44,  43,71,-18,41,2.62,coral,gold,220),
    (15.02, -77,41,-33,17,1.97,white,ice,96),
    (15.24,  83,39,-27,19,2.1,gold,white,96),
    (15.69,   3,67,  2,52,2.85,ice,white,296),
    (16.30, -57,61,  0,27,2.22,pink,gold,166),
    (16.48,  59,60, -6,28,2.35,jade,white,148),
    (17.15,   2,58, 35,52,2.96,gold,coral,420),
    (17.83, -49,60,-10,23,2.03,coral,white,168),
    (17.93,  58,61,-10,23,2.06,coral,gold,157),
    (21.00,-134,55,-30,16,2.0,gold,coral,85),
    (21.09, 134,59,-30,15,1.92,gold,coral,80),
    (24.22,-133,52,-27,15,1.9,ice,white,78),
    (24.32, 134,53,-27,16,1.9,ice,white,83),
    (27.22, -93,86,-29,21,2.3,coral,gold,151),
    (27.31,  93,86,-29,21,2.3,coral,gold,151),
    (28.26,-122,48,-24,15,1.95,gold,white,114),
    (28.30, 122,48,-24,15,1.95,gold,white,114)]
@lru_cache(None)
def stars(i):
    start,x,y,z,r,d,c1,c2,n=bursts[i]
    g=np.random.default_rng(523+i)
    v=g.normal(size=(n,3));v/=np.linalg.norm(v,axis=1,keepdims=True)
    size=g.normal(1,.054,n)
    size[:n//3]*=g.uniform(.35,.68,n//3)
    colors=np.tile(c1,(n,1))
    colors[:n//3]=c2
    colors[g.random(n)<.087]=white
    v*=size[:,None]*r
    return v,g.uniform(.64,1.11,n)*d,colors,g.uniform(.32,1.4,n),g.uniform(0,10,n),g.uniform(.96,1.31,n)
def shells(t):
    for i,(start,x,y,z,r,d,c1,c2,n) in enumerate(bursts):
        age=t-start
        if age < -1.28 or age>d*1.13+.64:continue
        base=vec(x,y,z)
        if age<.52:
            j=np.linspace(0,.54,104)
            k=(age-j<=0)&(age-j>=-1.28)
            j=j[k]
            def fly(a):
                u=(a+1.28)/1.28
                return np.stack([x+np.sin(u*8)*.42*(1-u)+3*(1-u),1+(y-1)*u*(1.46-.46*u),z+8*(1-u)],axis=1)
            p=fly(age-j)
            q=fly(age-j-.006)
            g=np.exp(-8*j)*min(1,r/24.)
            yield pack(p,q,g[:,None]*[5.3,2.46,.72],.75+g*1.12)
        if age<0:continue
        v,life,color,powr,ph,drag=stars(i)
        def pos(a):
            p=v*(1-np.exp(-drag*2.27*a))[:,None]
            p[:,1]-=a*a*(4.3 if r>32 else 3.33)
            p[:,0]+=a*a*.8
            return p+base
        if age<.25:
            yield pack(base[None,:],base[None,:],np.array(c1)[None]*5*np.exp(-age*20),19+age*72)
        length=.56 if i in (0,4,7,14,15,16,17) else .31
        steps=24 if length>.5 else 14
        factor=.84 if start<19 else .62
        for j in range(steps):
            a=age-length*j/steps
            if a<0:break
            p=pos(a)
            q=pos(max(0,a-length/steps-.002))
            f=sat((life-a)/.36)
            flicker=.77+.23*np.sin(39*t+ph*14+.32*j)
            g=f*powr*factor*flicker*smooth((p[:,1]-6)/11.)
            if j==0:
                yield pack(p,p,color*g[:,None]*1.45,1.33+.69*powr)
            # star slag tails, cooling from white gold to red
            tail=(1-j/steps)**2.2
            cold=np.array(gold if i in (0,7,14,15) else c1)
            grey=np.exp(-j*.20)
            c=(color*grey+cold*(1-grey)*[.78,.59,.45])*g[:,None]*tail*.54
            yield pack(p,q,c,(.55+.49*powr)*(.69+.43*tail))
        if age> .32 and age <d+.54:
            # individual falling and twinkling fragments shed from main shell
            j=np.repeat(np.arange(n),6)
            delta=np.mod((j+np.arange(len(j))*7.753)*.3,1)*.61
            a=np.maximum(.01,age-delta)
            p=v[j]*(1-np.exp(-drag[j]*2.27*a))[:,None]+base
            p[:,1]-=a*a*3.9+delta*5
            p[:,0]+=np.sin(np.arange(len(j))*756.35)*delta*2.3
            g=sat((life[j]-a)/.6)*sat((a-.27)*4)*(1-delta/.66)*(.5+.5*np.sin(33*t+np.arange(len(j))*4414))**5
            g*=smooth((p[:,1]-6)/11.)
            yield pack(p,p,g[:,None]*np.array([3.1,1.79,.63]),1.07)
def elements(t):
    batches=[]
    if 3.32<t<14.65:
        near=list(spin(t))+list(iron(t))
        for arr in near:
            if t>=13.5:
                arr[:,0:3]=near_to_far(t)(arr[:,0:3])
                arr[:,3:6]=near_to_far(t)(arr[:,3:6])
                arr[:,6:9]*=1.-smooth((t-13.5)/.71)
        batches.extend(near)
    if t>=12.76:
        for arr in shells(t):
            if t<13.5:
                arr[:,0:3]=near_to_far(t)(arr[:,0:3],True)
                arr[:,3:6]=near_to_far(t)(arr[:,3:6],True)
                arr[:,9]*=2.2
            batches.append(arr)
    if t>=17.66:batches.append(pack(*drones(t)))
    return np.concatenate(batches) if batches else None
