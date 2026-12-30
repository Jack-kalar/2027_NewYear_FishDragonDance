screen="""#version 330
out vec2 uv;
void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,.5,1.);
}"""
matrices="""
uniform mat4 cam;
uniform vec2 resolution;
uniform float t;
vec4 proj(vec3 p){
    vec4 q=cam*vec4(p,1.);
    return vec4(q.xy,q.z-.14,q.z);
}
"""
spark_v="#version 330\n"+matrices+"""
in vec3 a;in vec3 b;in vec3 col;in float rad;
flat out vec3 c;
flat out vec2 p0;
flat out vec2 p1;
flat out float r;
void main(){
    vec4 q=proj(a),h=proj(b);
    p0=(q.xy/q.w*.5+.5)*resolution;
    p1=(h.xy/h.w*.5+.5)*resolution;
    vec2 delta=p1-p0;
    vec2 d=length(delta)<.0001?vec2(1.,0.):normalize(delta);
    int j=gl_VertexID;
    float s=j==1||j==2||j==4?1.:-1.;
    float k=j==2||j==4||j==5?1.:-1.;
    float scale=resolution.y/1080.;
    float radius=rad*scale;
    radius*=mix(.54,1.,smoothstep(5.89,6.98,t));
    if(t<13.5)radius*=clamp(16./q.w,.54,3.7);
    c=col*min(1.,radius/.67);
    r=max(.64,radius);
    vec2 pos=(s>0.?p1:p0)+(d*s+vec2(-d.y,d.x)*k)*(r*2.85+.9);
    gl_Position=vec4((pos/resolution*2.-1.)*q.w,q.z,q.w);
    if(min(q.w,h.w)<.2||length(delta)>resolution.x*.5||dot(c,c)<.00006)gl_Position=vec4(2.,2.,1.,1.);
}
"""
spark_f="""#version 330
flat in vec3 c; flat in vec2 p0,p1; flat in float r;
out vec4 result;
void main(){
    vec2 a=gl_FragCoord.xy-p0;
    vec2 dir=p1-p0;
    float h=clamp(dot(a,dir)/max(.00001,dot(dir,dir)),0.,1.);
    vec2 d=(a-dir*h)/r;
    float l=dot(d,d);
    result=vec4(c*(exp(-l*1.58)+.064*exp(-.39*l))*(1.-.31*h),0.);
}"""
mesh_v="#version 330\n"+matrices+"""
in vec3 pt;in vec3 normal;in vec3 color;in vec3 attr;
out vec3 n;out vec3 p;out vec3 c;out vec3 tex;
void main(){
    gl_Position=proj(pt);
    n=normal;p=pt;c=color;tex=attr;
}"""
mesh_f="""#version 330
in vec3 n;in vec3 p;in vec3 c;in vec3 tex;
uniform vec3 eye;
uniform float heat;
uniform float t;
out vec4 result;
float sq(float x){return x*x;}
void main(){
    int mat=int(tex.x+.5);
    vec3 v=normalize(eye-p);
    vec3 N=normalize(n);
    float fres=pow(1.-abs(dot(v,N)),2.);
    vec3 color=c;
    if(mat==4){
        float lines=pow(abs(cos(tex.y*8.)),82.);
        float silk=.89+.11*cos(tex.z*84.);
        float ribs=1.-.43*lines;
        float diff=max(0.,dot(v,N));
        float lum=.22+.63*diff+.15*pow(diff,3.);
        float fall=1.-smoothstep(.49,1.13,abs(tex.z));
        color=mix(vec3(.2,.002,.001),vec3(3.,.047,.001),lum*fall);
        float trim=smoothstep(.68,.696,abs(tex.z))*(1.-smoothstep(.805,.82,abs(tex.z)));
        float pattern=step(.72,cos(tex.y*32.)*.5+.5*cos(tex.z*42.));
        color+=vec3(.73,.186,.013)*trim*(.21+.77*pattern);
        color+=vec3(1.,.15,.01)*step(.968,abs(tex.z))*.31;
        color+=vec3(.68,.155,.009)*pow(diff,4.)*fall;
        color*=silk*ribs*(.98+.04*sin(5.*t+p.z));
    }else if(mat==3){
        color=c*(.29+.12*sin(tex.y*16.)+.21*abs(dot(v,N)));
    }else if(mat==5){
        color=c*(.4+.39*cos(tex.y*38.)+.4*abs(dot(v,N)));
    }else if(mat==2){
        float r=length(p.xz);
        float planks=fract(p.x*3.8);
        float g=.78+.13*sin(p.z*.8+sin(p.x*95.+sin(p.z*2.)))+.08*sin(p.x*82.+p.z*1.2);
        color=c*g*(.04+.31*heat)*smoothstep(0.,.036,planks);
        color+=vec3(.45,.109,.01)*heat*exp(-sq(r-1.77)*1.17)*(.52+.38*sin(19.*p.x-p.z*3.));
        color+=vec3(.71,.23,.04)*heat*smoothstep(3.34,3.40,r);
    }else{
        color*=.28+.21*max(0.,dot(N,normalize(vec3(.5,1.,.2))));
        color+=vec3(.5,.15,.024)*heat*fres*(.48+.23*sin(p.y*44.));
        if(mat==1)color*=.3+.2*cos(p.x*9.);
    }
    result=vec4(color,1.);
}"""
# multi-scale gradient texture to build animated spray and smoke
common="""
uniform sampler2D noiseMap;
uniform float t;
uniform vec2 resolution;
float n2(vec2 p){return textureLod(noiseMap,p/256.,0.).r;}
float fbm(vec2 q){
    float n=n2(q)*.5;
    mat2 m=mat2(1.62,1.21,-1.21,1.62);
    q=m*q+13.;n+=n2(q)*.25;
    q=m*q+21.;n+=n2(q)*.125;
    q=m*q+4.;n+=n2(q)*.0625;
    return n+.032;
}
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
vec3 normalLight(vec3 a){
    return -log(max(vec3(.014),1.-pow(a,vec3(2.15))));
}
mat2 roll(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
"""
back_f="#version 330\n"+common+"""
uniform sampler2D plate;
uniform sampler2D bank;
uniform sampler2D fx;
uniform sampler2D mesh;
uniform mat4 cam;
uniform mat4 invRot;
uniform vec3 eye;
uniform float heat;
uniform int count;
uniform vec4 centers[12];
uniform vec3 lights[12];
in vec2 uv;
out vec4 result;
vec2 project(vec3 v){
    vec4 q=cam*vec4(v,1.);
    return q.xy/q.z*.5+.5;
}
vec3 smoke(vec2 p){
    float density=fbm(vec2(p.x*8.7-.21*t,p.y*5.2+.31*t)+22.);
    vec3 col=vec3(0.);
    for(int i=0;i<count;i++){
        vec2 d=(p-centers[i].xy)*vec2(1.77778,1.)/centers[i].z;
        float dist=dot(d,d);
        float glow=exp(-2.4*dist);
        float w=exp(-dist*(1.78+1.3*density));
        col+=lights[i]*((.064+2.6*sq(max(0.,density-.29)))*w+centers[i].w*glow);
    }
    return col;
}
vec3 glimmer(vec2 q){
    vec3 tex=texture(plate,q).rgb;
    float lights=smoothstep(.55,.97,tex.r);
    float twinkle=sin(7.0*t+texture(noiseMap,q*1.68).x*35.);
    return tex*(1.+lights*(.026*twinkle+.037*sin(q.x*24.+t*2.)));
}
vec3 market(vec2 p){
    // First intersect the view with the road, shop fronts and sloping tiled eaves.
    float u=t/3.2;
    vec2 dir=roll(.018*sin(t*1.55))*((p-.5)*vec2(1.778,1.));
    float ground=max(.025,dir.y+.74)/.74;
    float wall=abs(dir.x)*1.89;
    float invd=mix(ground,max(wall,ground*.85),smoothstep(.19,.48,abs(dir.x)-.30*dir.y));
    float dz=.304*u*invd;
    vec2 ray=dir+vec2(.025*sin(t*1.63),-.068*u+.018);
    vec2 q=.5+(ray-vec2(0.,.66*dz)+vec2(.014*invd*u,.079*u*invd))/(vec2(1.778,1.)*(1.09+dz));
    q.y+=.091*u;
    vec3 bg=normalLight(glimmer(q)*.982);
    float walk=smoothstep(.42,.74,bg.r)*smoothstep(.015,.17,bg.g);
    float band=exp(-sq((q.x-.466-.296*q.y)/.074));
    bg+=vec3(.72,.165,.007)*walk*band*pow(.5+.5*cos(37.*q.y+7.2*t),3.);
    float steam=fbm(q*vec2(39.,25.)+vec2(-.31*t,1.32*t));
    float fog=exp(-sq((q.x-.157)/.064)-sq((q.y-.73)/.21))+exp(-sq((q.x-.77)/.057)-sq((q.y-.529)/.198));
    bg+=vec3(.196,.125,.089)*fog*max(steam-.32,0.);
    // loose sparks, lantern light reflections on hand-held phone screens
    vec2 cell=q*vec2(61.,45.);
    vec2 id=floor(cell);
    float seed=n2(id*4.46);
    float pulse=pow(max(0.,sin(5.5*t+seed*223.)),21.);
    float k=length((fract(cell)-.5)+vec2(.18*cos(3.*t+seed*43.),.14*sin(t*2.+seed*12.)));
    bg+=vec3(1.,.83,.63)*exp(-k*49.)*pulse*step(.4,seed)*step(abs(q.x-.5),.305*q.y+.09);
    return bg;
}
vec2 waves(vec2 p,float nearWater){
    vec2 drift=vec2(t*.73,-t*1.31);
    vec2 wp=p*vec2(61.,331.);
    float s=n2(wp+drift)-.5;
    float k=n2(wp*vec2(.32,.48)-drift*1.12)-.5;
    float b=n2(wp*vec2(.053,.23)+drift*.64)-.5;
    return vec2(.009*(s+.7*k),.006*(k+b)+.004*s)*nearWater;
}
vec3 aerial(vec2 p){
    float u=(t-3.2)/3.1;
    vec2 mid=project(vec3(0.));
    vec2 d=roll((u-.48)*.125)*((p-mid)*vec2(1.778,1.));
    vec2 q=vec2(.765,.702)+d/((1.29+.595*u+.72*smoothstep(6.2,7.76,t))*vec2(1.778,1.));
    float water=smoothstep(.683,.741,q.x+.337*(q.y-.33));
    water*=smoothstep(.098,.241,q.y);
    float dark=1.-smoothstep(.23,.67,texture(bank,q).r);
    vec2 w=waves(p,water);
    vec3 bg=normalLight(texture(bank,q+.34*dark*w).rgb*.97);
    bg+=vec3(.18,.037,.001)*exp(-dot(d,d)*47.)*heat;
    bg+=textureLod(fx,vec2(p.x,2.*mid.y-p.y+.019)+w*1.32,3.).rgb*.81*water*smoothstep(mid.y,mid.y+.1,p.y);
    return bg;
}
vec3 lake(vec2 p){
    vec3 dir=normalize((invRot*vec4(p*2.-1.,1.,0.)).xyz);
    float h=dir.y/length(dir.xz);
    float phi=atan(dir.x,-dir.z);
    float r=t<13.5?atan(eye.x,eye.z):0.;
    float x=(phi+r*(.77+.23*smoothstep(11.,13.5,t)))*.447+.50;
    float y=.691-.993*h-.035*smoothstep(17.9,20.9,t);
    vec2 q=vec2(1.-abs(mod(x,2.)-1.),y);
    float water=smoothstep(.69,.71,y);
    float nearWater=smoothstep(.696,.99,y);
    vec2 w=waves(p,water*(.17+nearWater));
    vec3 ref=glimmer(vec2(q.x,clamp(y,.001,.998))+w*.42);
    vec3 sky=normalLight(ref*.965);
    sky*=1.-smoothstep(.74,1.27,y)*.80;
    vec3 bg=mix(sky,vec3(.0028,.0043,.0096)*(.49+.83*n2(p*vec2(19.,145.)+t*.71)),smoothstep(.91,1.1,y));
    if(water>0.){
        vec3 refl=reflect(dir,vec3(0,1,0));
        float sc=t<13.5?length(eye.xz):161.;
        vec3 pt=eye+refl*sc;
        pt.y-=2.*(eye.y+.38);
        vec2 at=project(pt);
        if(t<13.5){
            vec3 center=vec3(0,-.38,0);
            at=vec2(p.x,2.*project(center).y-p.y);
        }
        float mask=smoothstep(.0,.031,at.y)*(1.-smoothstep(.965,1.,at.y));
        float noise=n2(p*vec2(22.,356.)+vec2(t*.31,t*1.1));
        at+=w*vec2(3.4,6.4)+vec2(.007,.023)*(noise-.5);
        vec3 shiny=textureLod(fx,at,2.).xyz*.28+textureLod(fx,at,4.).xyz*.88;
        bg+=shiny*mask*water*(.07+noise*noise*1.7);
        if(t<13.5){
            vec3 pt=eye-dir*((eye.y+.38)/dir.y);
            float halo=exp(-sq((length(pt.xz)-3.9)*.32));
            float towards=1.-smoothstep(8.44,10.21,t);
            vec2 ch=vec2(pt.x*.019+pt.z*.009,pt.z*.025-pt.x*.004);
            vec2 way=vec2(.48,.905)+.23*sin(ch*2.6)+.16*vec2(cos(ch.x*7.),sin(ch.y*.72));
            way.y=clamp(.902+.068*sin(ch.y*2.7),.80,.975);
            vec3 mirror=textureLod(plate,way+w*1.56,1.45).rgb;
            float bank=exp(-sq((ch.x+.31)/.19))+.32*exp(-sq((ch.x-.46)/.17));
            bg+=towards*(vec3(.0003,.001,.003)+pow(mirror,vec3(2.))*bank*.38*(.2+noise));
            bg+=vec3(.185,.043,.004)*halo*(.08+noise*noise)*heat;
            bg+=vec3(.019,.009,.006)*heat*nearWater*noise;
        }else{
            bg+=textureLod(fx,vec2(p.x+w.x*5.,.38+noise*.13),6.).xyz*nearWater*.43*noise;
        }
    }
    return bg;
}
void main(){
    vec3 bg=t<3.2?market(uv):(t<5.94?aerial(uv):(t<7.55?mix(aerial(uv),lake(uv),smoothstep(5.94,7.55,t)):lake(uv)));
    bg+=smoke(uv);
    vec4 solid=textureLod(mesh,uv,0.);
    if(t<3.2){
        float radius=1.25+1.1*smoothstep(.23,.51,abs(uv.x-.5));
        vec4 s=textureLod(mesh,uv,radius);
        vec2 off=exp2(radius)/resolution*.62;
        s+=textureLod(mesh,uv+off,radius)+textureLod(mesh,uv-off,radius);
        s+=textureLod(mesh,uv+off*vec2(-1,1),radius)+textureLod(mesh,uv-off*vec2(-1,1),radius);
        s*=.2;
        solid=vec4(s.rgb/max(.001,s.a),s.a);
    }
    vec3 c=mix(bg,solid.rgb,solid.a);
    c+=textureLod(fx,uv,0.).rgb;
    result=vec4(c,1.);
}"""
finish_f="#version 330\n"+common+"""
uniform sampler2D src;
in vec2 uv;out vec4 result;
vec3 blur(vec2 p,float mip){
    vec2 d=vec2(.54,-.54)*exp2(mip)/resolution;
    return .25*(textureLod(src,p+d.xx,mip).rgb+textureLod(src,p+d.yy,mip).rgb+
                textureLod(src,p+d.xy,mip).rgb+textureLod(src,p+d.yx,mip).rgb);
}
void main(){
    vec3 c=textureLod(src,uv,0.).rgb;
    if(abs(t-3.2)<.30){
        float whip=sq(1.-abs(t-3.2)/.30);
        vec2 direction=vec2(.098,-.014)*whip;
        vec2 point=.5+(uv-.5)*(1.-.233*whip)+direction*(t<3.2?.59:-.59);
        c=vec3(0.);
        for(int j=-21;j<=21;j++){
            c+=textureLod(src,clamp(point+direction*(float(j)/40.),vec2(.0),vec2(1.)),2.07*whip).xyz/43.;
        }
    }
    vec3 bloom=.21*blur(uv,1.)+.25*blur(uv,2.)+.26*blur(uv,3.)+.34*blur(uv,4.)+.46*blur(uv,5.)+.38*blur(uv,6.);
    float gain=t<3.2?.024:(t<19.?mix(.039,.182,smoothstep(5.94,7.43,t))+.066*smoothstep(13.,14.,t):.162);
    vec2 q=uv-.5;
    c=c*(1.-.41*dot(q,q)) + bloom*gain*vec3(1.,.89,.77);
    c=pow(1.-exp(-max(c,vec3(0.))),vec3(1./2.15));
    float noise=n2(gl_FragCoord.xy+t*151.44)-.5;
    c+=vec3(noise*.016);
    c*=1.-smoothstep(29.28,30.,t);
    result=vec4(c,1.);
}"""
