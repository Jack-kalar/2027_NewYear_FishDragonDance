import math, numpy as np
from math import sin,cos,pi
from scipy.interpolate import PchipInterpolator
def sat(x):return np.clip(x,0.,1.)
def smooth(x):
    x=sat(x)
    return x*x*(3.-2.*x)
def vec(*v):return np.array(v,dtype='f')
def path(keys):
    k=np.array(keys)
    return PchipInterpolator(k[:,0],k[:,1:],axis=0)
flight=path([
    [6.20,5.7,24.5,-1.55,1.25,1.15,-.06],
    [7.65,8.8,18.8,-.95,1.5,1.13,-.068],
    [9.4,12.3,9.0,-.25,2.35,1.17,-.032],
    [10.7,13.0,4.5,.08,3.0,1.09,.011],
    [12.,14.4,3.1,.24,3.75,1.04,.018],
    [12.77,15.7,3.6,.306,4.25,1.02,.012],
    [13.5,18.5,6.3,.37,9.5,1.058,-.006]])
vista=path([
    [13.5,0,6.3,.17127,1.058,-.006],
    [14.55,-1,6.8,.196,1.025,.021],
    [15.9,-2,9.2,.215,1.04,.012],
    [17.73,-3.5,12,.30,1.155,-.024],
    [18.56,-2,13,.273,1.14,-.015],
    [20.6,0,14,.177,1.042,.002],
    [24.,2.,15,.16,1.005,.001],
    [27.,3.2,15.7,.146,.984,0.],
    [30.,4,16,.14,.958,0.]])
def pose(t):
    if t<3.2:
        return vec(.24*sin(t*1.4),.27*t,3.6-2.7*t),vec(0.,.12*t-1.,-12.),1.12,.021*sin(t*1.6)
    if t<6.3:
        u=(t-3.2)/3.1
        a=-1.94+u*.445
        r=17.5-10.99*u
        return vec(r*sin(a),26-2.*u,r*cos(a)),vec(0.,1.2*u,0.),1.15,-.13+.07*u
    if t<13.5:
        r,h,a,y,lens,roll=flight(t)
        return vec(r*sin(a),h,r*cos(a)),vec(0,y,0),lens,roll
    x,y,p,lens,roll=vista(t)
    z=158-1.42*(t-13.5)
    return vec(x,y,z),vec(0,y+z*math.tan(p),0),lens,roll
def near_to_far(t):
    a=flight(min(t,13.5))[2]
    rotation=np.array([[cos(a),0,-sin(a)],[0,1,0],[sin(a),0,cos(a)]],dtype='f')
    if t<13.5:
        c=pose(t)[0]
        d=vec(0,c[1],158.-1.42*(t-13.5))
    else:
        d=pose(t)[0]
        c=vec(18.5*sin(a),6.3+(t-13.5)*13.,18.5*cos(a))
    def convert(p,reverse=False):
        return (p-d)@rotation+c if reverse else (p-c)@rotation.T+d
    return convert
def camera(t):
    c,tgt,lens,roll=pose(t)
    f=tgt-c
    f/=np.linalg.norm(f)
    ri=np.cross(f,vec(0,1,0))
    ri/=np.linalg.norm(ri)
    up=np.cross(ri,f)
    rt=ri*cos(roll)+up*sin(roll)
    u=up*cos(roll)-ri*sin(roll)
    rot=np.array([rt*(lens*2*9/16),-u*lens*2,f],dtype='f')
    m=np.column_stack((rot,-rot@c))
    return m,c,lens
def project(m,points):
    q=points@m[:,:3].T+m[:,3]
    return q[...,:2]/q[...,2:]*.5+.5
