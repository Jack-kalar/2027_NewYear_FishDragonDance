from camera import *
from sparks import pot, angle, hits
from functools import lru_cache
# revolving surfaces and tapered joints, in metres
def tube(a,b,r,s,color,nd=10,material=0,rad2=1.0):
    a=np.asarray(a); b=np.asarray(b)
    w=b-a
    w=w/np.linalg.norm(w)
    x=np.cross(w,[0,0,1] if abs(w[2])<.87 else [0,1,0])
    x/=np.linalg.norm(x)
    y=np.cross(w,x)*rad2
    u=np.arange(nd+1)*pi*2/nd
    n=x*np.cos(u[:,None])+y*np.sin(u[:,None])
    v=np.empty((nd+1,2,12),'f')
    v[:,0,:3]=a+r*n;v[:,1,:3]=b+s*n
    v[:,:,3:6]=n[:,None,:]
    v[:,:,6:9]=color
    v[:,:,9]=material
    v[:,:,10]=u[:,None]
    v[:,:,11]=np.array([0,1])
    return np.concatenate([v[:-1,0:1],v[1:,0:1],v[:-1,1:],v[:-1,1:],v[1:,0:1],v[1:,1:]],axis=1).reshape(-1,12)
@lru_cache(None)
def raft():
    d=[]
    for r,y,z,m,c in [(3.40,-.52,-.13,1,[.07,.035,.02]),(3.45,-.13,-.08,1,[.31,.13,.038]),(3.46,-.08,-.027,1,[.075,.036,.016]),(3.44,-.027,.00,2,[.22,.095,.036])]:
        d.append(tube([0,y,0],[0,z,0],r,0 if m==2 else r,c,96,m))
    for a in np.arange(0,pi*2,.19635):
        x,z=3.36*cos(a),3.36*sin(a)
        d.append(tube([x,-.15,z],[x,.045,z],.053,.051,[.091,.043,.014],8))
    return np.vstack(d)
def artist(t):
    skin=[.088,.043,.019]; black=[.016,.012,.014]; maroon=[.11,.015,.008]
    body=[]
    a=angle(t)
    def V(x,y,z):
        return vec(x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a))
    def add(A,B,r,s,col=black,l=10,f=1):
        body.append(tube(A,B,r,s,col,l,0,f))
    step=sin(2*a)
    heave=.038*step+.08*sum(np.exp(-((t-start)*10)**2) for start,p in hits)
    waist=V(.045,.92+heave,0)
    shoulder=V(-.075,1.41+heave,.085)
    for side in [-1,1]:
        knee=V(.251*side,.46+heave,.09+.07*side)
        foot=V(.32*side,.082,-.12*side)
        add(foot,foot+V(.061*side,-.024,.201),.088,.07)
        add(foot,knee,.069,.109)
        add(knee,waist+V(side*.077,0,0),.12,.147)
    add(waist-V(0,.21,0),waist,.236,.168,black,18,.76)
    add(waist,shoulder,.185,.242,black,18,.70)
    add(waist,waist+V(-.01,.095,.015),.192,.197,maroon,16,.77)
    add(shoulder,shoulder+V(0,.081,0),.235,.115,black,18,.78)
    neck=shoulder+V(0,.13,.03)
    add(shoulder,neck,.082,.071,skin)
    add(neck,neck+V(.01,.12,.02),.09,.125,skin,15)
    add(neck+V(.01,.12,.02),neck+V(0,.25,.01),.125,.083,black,15)
    add(neck+V(0,.13,.01),neck+V(0,.16,.01),.129,.129,maroon,15)
    add(neck+V(0,.25,.01),neck+V(0,.269,.01),.082,0)
    for side in [-1,1]:
        h=np.array(pot(t,side))
        arm=shoulder+V(side*.175,.012,0)
        hand=V(side*.70,h[1]*.43+.852,.04)
        elbow=(arm+hand)/2.+V(0,-.109,.112)
        add(arm,elbow,.109,.084)
        add(elbow,hand,.083,.052)
        add(hand,hand+V(.081*side,0,0),.058,.042,skin)
        add(hand,h,.018,.011,[.19,.09,.035])
        add(h-V(0,.085,0),h+V(0,.09,0),.089,.142,[.6,.15,.014])
    return np.vstack(body)
def lantern(t,x,y,z,r,seed):
    # illuminated silk panels, wire ribs, brass caps, tassel and suspension
    d=[]
    sway=.056*sin(2.9*t+seed)
    def P(height):
        return vec(x+height*r*sway,y+height*r,z+.07*r*cos(seed+t*1.9)*height)
    def seg(lo,hi,r0,r1,mat,c,n=24):
        a=tube(P(lo),P(hi),r*r0,r*r1,c,n,mat)
        if mat==4:a[:,11]=(a[:,1]-y)/r
        d.append(a)
    brass=[1.03,.41,.05];red=[.43,.015,.004]
    yy=[(-1.07,.4),(-1.,.57),(-.87,.74),(-.67,.87),(-.35,.97),(0,1),(.35,.97),(.67,.87),(.87,.74),(1.,.57),(1.07,.4)]
    for (a,b),(c,e) in zip(yy,yy[1:]):
        seg(a,c,b,e,4,[2.35,.147,.012],48)
    for s in [-1,1]:
        seg(1.045*s,1.172*s,.432,.411,3,brass)
        seg(1.173*s,1.19*s,.424,0,3,brass)
        seg(1.139*s,1.16*s,.438,.437,3,red)
        seg(.87*s,.90*s,.743,.716,3,brass,48)
    seg(1.17,15.,.008,.008,0,[.06,.019,.003],6)
    seg(-1.15,-1.39,.029,.029,3,brass,6)
    seg(-1.38,-1.53,.089,.08,3,brass,10)
    seg(-1.52,-2.38,.092,.162,5,red)
    return np.vstack(d)
def meshes(t):
    if t<3.2:
        u=[]
        for i,(z,r,h,lr) in enumerate([(1.45,.39,.43,1.36),(-1.37,.335,1.03,2.65),(-4.7,.36,1.81,3.68),(-7.8,.33,2.51,4.23),(-11.9,.335,3.31,5.32)]):
            if z>3.5-2.7*t:continue
            for s in [-1,1]:
                u.append(lantern(t,s*lr,h+.20*s,z,r,i*3.7+s))
        return np.vstack(u) if u else None
    if t<14.65:return np.vstack([raft(),artist(t)])
