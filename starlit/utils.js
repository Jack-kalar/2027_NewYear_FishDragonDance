import * as T from 'three'
export {T,V,R,rand,lerp,clamp,S,bell,pulse,put,group,attr,dots,glow,n2,sin,cos,exp,abs,pow,PI,max,min,sqrt,tau}
const {sin,cos,exp,abs,pow,PI,max,min,sqrt}=Math, tau=2*PI
let seed=4193
const V=(...p)=>new T.Vector3(...p),R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*R(),lerp=(x,y,q)=>x+(y-x)*q,clamp=x=>Math.max(0,Math.min(1,x))
function S(a,b,t){let k=clamp((t-a)/(b-a));return k*k*(3-2*k)}
const bell=(t,x,w)=>exp(-(((t-x)/w)**2)),pulse=(t,x,d)=>t<x?0:exp(-(t-x)/d)
function put(root,obj,x=0,y=0,z=0){root.add(obj);obj.position.set(x,y,z);return obj}
const group=(root,...pos)=>put(root,new T.Group(),...pos)
function attr(g,k,arr,n=3){g.setAttribute(k,new T.Float32BufferAttribute(arr,n))}
function dots(root,uniforms,attributes,shader,fragment,opt={}){
 const g=new T.BufferGeometry()
 for(let k of Object.keys(attributes))attr(g,k,...attributes[k])
 const m=new T.ShaderMaterial({uniforms,vertexShader:shader,fragmentShader:fragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending,...opt})
 let a=put(root,new T.Points(g,m));a.frustumCulled=false;return a
}
const glow=`varying vec3 col;void main(){vec2 p=gl_PointCoord*2.-1.;float k=dot(p,p);gl_FragColor=vec4(col*(exp(-7.*k)+.09*exp(-2.8*k)),1.);}`
const n2=`float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float ns(vec2 p){vec2 ip=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(ip),hash(ip+vec2(1,0)),u.x),mix(hash(ip+vec2(0,1)),hash(ip+1.),u.x),u.y);}
float neb(vec2 p){return ns(p)*.5+ns(p*2.04+3.)*.28+ns(p*4.3)*.14+ns(p*8.7)*.08;}`
