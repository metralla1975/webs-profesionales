import sys,os; sys.path.insert(0,'.')
import numpy as np,cv2; cv2.setNumThreads(1)
from post0 import load
import film; from film import *; from anim import P_CAT,P_UNG
from sav_ground import ground_h
OW,OH=1920,1080; F=film.sim(); SUN=np.radians([24.,9.]); SD=np.array([np.cos(SUN[0])*np.cos(SUN[1]),np.sin(SUN[0])*np.cos(SUN[1]),np.sin(SUN[1])])
def tex(seed,n=256):
    r=np.random.RandomState(seed); q=np.zeros((n,n),np.float32)
    for o,a in((4,1.),(8,.6),(16,.35),(32,.2)): q+=a*cv2.resize(r.rand(o,o).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC)
    q=(q-q.min())/(q.max()-q.min()); y,x=np.mgrid[-1:1:n*1j,-1:1:n*1j]; g=np.clip(1-np.sqrt(x*x+y*y),0,1); return (np.clip(g*1.7,0,1)**1.4*np.clip(q*1.6-.25,0,1)).astype(np.float32)
TX=[tex(i) for i in range(10)]
def events():
    r=np.random.RandomState(2); E=[]
    for i in range(len(F)-1):
        A,B=F[i],F[i+1]
        if A['shot']!=2: continue
        for a,b in zip(A['an'],B['an']):
            if a['id']!=b['id'] or a['g']<.3: continue
            P=P_CAT if a['kind']=='lion' else P_UNG
            for k in('HL','HR','FL','FR'):
                q0,q1=(a['ph']-P['gal'][k])%1,(b['ph']-P['gal'][k])%1
                if q0>.5 and q1<.5:
                    c,s=np.cos(a['yaw']),np.sin(a['yaw']); xo=(.75 if k[0]=='F' else -.35); yo=.14*(1 if k[1]=='L' else -1); x=a['p'][0]+c*xo-s*yo; y=a['p'][1]+s*xo+c*yo; v=(np.array(b['p'])-np.array(a['p']))*FPS*.22+r.normal(size=2)*.45; m=.55 if a['kind']=='lion' else 1.
                    for _ in range(2 if m==1. else 1): E.append((A['t'],x+r.normal()*.12,y+r.normal()*.12,v[0]*r.uniform(.6,1.2),v[1]*r.uniform(.6,1.2),r.uniform(.35,1.1),m*r.uniform(.7,1.3),r.randint(10),r.rand()*360))
    return np.array(E)
EV=events()
def basis(c):
    y,p,ro=c['yaw'],c['pitch'],c['roll']; f=np.array([np.cos(p)*np.cos(y),np.cos(p)*np.sin(y),np.sin(p)]); r=np.array([np.sin(y),-np.cos(y),0]); u=np.cross(r,f); return f,r*np.cos(ro)+u*np.sin(ro),u*np.cos(ro)-r*np.sin(ro)
def dust(fr,z,w=640,h=360):
    t=fr['t']; c=fr['cam']; f,r,u=basis(c); C=np.array([*c['p'],c['z']+float(ground_h(*map(np.float64,c['p'])))]); A=np.zeros((h,w),np.float32); L=np.zeros((h,w),np.float32); fp=c['lens']/36*w; age=t-EV[:,0]; E=EV[(age>.01)&(age<2.6)]; age=t-E[:,0]
    dr=1-np.exp(-age/.5); X=E[:,1]+E[:,3]*dr*.6; Y=E[:,2]+E[:,4]*dr*.6; R=(.16+.62*(1-np.exp(-age/.7)))*E[:,6]**.5; Z=ground_h(X,Y)+.10+E[:,5]*.55*(1-np.exp(-age/.9)); D=np.stack([X,Y,Z],1)-C; d=D@f; o=np.argsort(-d); zz=cv2.resize(z,(w,h),interpolation=cv2.INTER_NEAREST)
    for i in o:
        if d[i]<1.0 or d[i]>90: continue
        x,y=w/2+fp*(D[i]@r)/d[i],h/2-fp*(D[i]@u)/d[i]; s=int(min(2*fp*R[i]/d[i]*1.5,520)); 
        if s<3 or x<-s or x>w+s or y<-s or y>h+s: continue
        a=.23*E[i,6]*np.exp(-age[i]/.95)*ss(0,.10,age[i])*ss(1.0,3.2,d[i]); tx=TX[int(E[i,7])]
        tx=cv2.resize(np.rot90(tx,int(E[i,8]//90)),(s,s),interpolation=cv2.INTER_AREA if s<256 else cv2.INTER_LINEAR); x0,y0=int(x-s/2),int(y-s/2); a0,b0,a1,b1=max(0,x0),max(0,y0),min(w,x0+s),min(h,y0+s)
        if a1<=a0 or b1<=b0: continue
        q=tx[b0-y0:b1-y0,a0-x0:a1-x0]*a*np.clip((zz[b0:b1,a0:a1]-d[i]+R[i])/(2*R[i]),0,1); A[b0:b1,a0:a1]=A[b0:b1,a0:a1]*(1-q)+q
    yy,xx=np.mgrid[0:h,0:w]; V=f+((xx-w/2)/fp)[...,None]*r-((yy-h/2)/fp)[...,None]*u; V/=np.linalg.norm(V,axis=2,keepdims=True); g=np.clip(V@SD,0,1)**6; col=np.array([.72,.50,.31])*(1-g[...,None])+np.array([2.3,1.45,.75])*g[...,None]
    return cv2.GaussianBlur(A,(0,0),1.2),col.astype(np.float32)
def lids(t):
    k=film.keys
    o=min(k(t,[(0,0),(.25,0),(.75,.55),(.95,.30),(1.35,1.15)]),1.15-1.15*np.exp(-((t-3.75)/.085)**2),1.15-1.15*np.exp(-((t-8.25)/.08)**2)) if t<TB+.1 else min(k(t,[(T3,0),(T3+.2,0),(T3+.9,.45),(T3+1.2,.25),(T3+1.8,1.15)]),1.15-1.15*np.exp(-((t-27.6)/.10)**2),k(t,[(0,1.15),(29.2,1.15),(29.9,.55),(30.2,.62),(30.85,0)]))
    return max(o,0.)
yy,xx=np.mgrid[-1:1:OH*1j,-1:1:OW*1j].astype(np.float32) if False else [q.astype(np.float32) for q in np.mgrid[-1:1:OH*1j,-1:1:OW*1j]]
def tone(x): a,b,c,d,e=2.51,.03,2.43,.59,.14; return np.clip((x*(a*x+b))/(x*(c*x+d)+e),0,1)
def frame(i,src):
    fr=F[i]; t=fr['t']; p=f'{src}/f{i:04d}.exr'
    if TB+.04<t<T3-.001: return np.zeros((OH,OW,3),np.uint8)
    c,z=load(p); c=np.nan_to_num(np.clip(c,0,60)); 
    if fr['shot']==2: A,col=dust(fr,cv2.medianBlur(np.minimum(z,3000).astype(np.float32),3)); A=cv2.resize(A,(OW,OH),interpolation=cv2.INTER_CUBIC)[...,None].clip(0,1); col=cv2.resize(col,(OW,OH))
    c=cv2.resize(c,(OW,OH),interpolation=cv2.INTER_LANCZOS4).clip(0); b=cv2.GaussianBlur(c,(0,0),1.3); c=np.clip(c+(c-b)*.55,0,None)
    if fr['shot']==2: c=c*(1-A)+col*A
    s=cv2.resize(np.clip(c-1.3,0,6),(OW//8,OH//8),interpolation=cv2.INTER_AREA); bl=cv2.GaussianBlur(s,(0,0),5)*.5+cv2.GaussianBlur(s,(0,0),18)*.5; c=c+cv2.resize(bl,(OW,OH))*np.array([.30,.22,.13],np.float32)
    f,r,u=basis(fr['cam']); sd=np.array([SD@f,SD@r,SD@u])
    if sd[0]>.1:
        fp=fr['cam']['lens']/18; sx,sy=sd[1]/sd[0]*fp,-sd[2]/sd[0]*fp*OW/OH; q=np.exp(-(((xx-sx)*1.0)**2+((yy-sy)*.62)**2)/.42); sk=cv2.GaussianBlur(cv2.resize((z>1200).astype(np.float32),(OW,OH),interpolation=cv2.INTER_AREA if z.shape[0]>OH else cv2.INTER_LINEAR),(0,0),5); c=c+(q*(.28+.72*sk))[...,None]*np.array([.27,.155,.06],np.float32)
    c=c*np.array([1.045,1.,.93],np.float32)*(.90 if fr['shot']!=3 else .86); 
    vg=1-(.34 if fr['shot']!=2 else .46)*np.clip((xx**2*.8+yy**2*.6),0,1.6)**1.5; c=c*vg[...,None]; y=tone(c)**(1/2.2); l=y@np.array([.3,.59,.11],np.float32); y=l[...,None]+(y-l[...,None])*1.12; y=y+(y-.5)*.06*(1-np.abs(2*y-1))
    o=lids(t)
    if o<1.14:
        cv=o*(1-.42*xx**2); w=.10; m=ss(-w,w,cv-(-yy)*1.0)*ss(-w,w,cv*.85-yy); y=y*m[...,None]
    if fr['shot']==2 and t>TB-.10: y=y*(1-ss(TB-.10,TB+.04,t)*.75)
    rg=np.random.RandomState(i); g=cv2.GaussianBlur(rg.normal(size=(OH,OW)).astype(np.float32),(0,0),.7)*.026; y=y+(g*(1-.5*l))[...,None]; return (np.clip(y,0,1)[:,:,::-1]*255+.5).astype(np.uint8)
if __name__=='__main__':
    src,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); w,n=int(sys.argv[3]),int(sys.argv[4]); L=[int(x) for x in sys.argv[5].split(',')] if len(sys.argv)>5 else range(len(F))
    for i in list(L)[w::n]:
        q=f'{out}/{i:04d}.jpg'; p=f'{src}/f{i:04d}.exr'
        blk=TB+.04<F[i]['t']<T3-.001
        if os.path.exists(q) or (not blk and (os.path.exists(p+'.lock') or not os.path.exists(p))): continue
        cv2.imwrite(q,frame(i,src),[cv2.IMWRITE_JPEG_QUALITY,97])
