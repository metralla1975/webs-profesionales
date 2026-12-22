import numpy as np
from skimage.measure import marching_cubes
def rcone(p,a,b,ra,rb,ys=1.0):
    a=np.array(a,np.float32);b=np.array(b,np.float32)
    s=np.array([1,1/ys,1],np.float32)
    q=(p-a)*s; d=(b-a)*s
    t=np.clip((q@d)/max(d@d,1e-9),0,1)
    r=ra+(rb-ra)*t
    return (np.linalg.norm(q-t[:,None]*d,axis=1)-r)*min(1,ys)**.5
def ell(p,c,r,rot=None):
    q=p-np.array(c,np.float32)
    if rot is not None: q=q@np.array(rot,np.float32)
    r=np.array(r,np.float32)
    k0=np.linalg.norm(q/r,axis=1);k1=np.linalg.norm(q/(r*r),axis=1)
    return k0*(k0-1)/np.maximum(k1,1e-6)
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k
    return np.minimum(a,b)-h*h*k*.25
def euler(rx=0,ry=0,rz=0):
    rx,ry,rz=np.radians([rx,ry,rz]);cx,sx,cy,sy,cz,sz=np.cos(rx),np.sin(rx),np.cos(ry),np.sin(ry),np.cos(rz),np.sin(rz)
    return np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])
class Animal:
    """prims: (bone, kind, args, k, side) side: 0 centre, 1 paired (given for y>0)"""
    def __init__(s): s.prims=[];s.subs=[];s.bones={}
    def bone(s,name,a,b): s.bones[name]=(np.array(a,float),np.array(b,float))
    def rc(s,bone,a,b,ra,rb,ys=1,k=.05,side=0): s.prims.append((bone,'c',(a,b,ra,rb,ys),k,side))
    def el(s,bone,c,r,rot=None,k=.05,side=0): s.prims.append((bone,'e',(c,r,rot),k,side))
    def sub(s,c,r,rot=None,k=.02): s.subs.append((c,r,rot,k))
    def ev(s,p,parts=False):
        q=p.copy();q[:,1]=np.abs(q[:,1]);D=None;per={}
        for b,kd,ar,k,side in s.prims:
            d=rcone(q,*ar) if kd=='c' else ell(q,*ar)
            D=d if D is None else smin(D,d,k)
            if parts:
                key=b if not side else b
                per[key]=np.minimum(per[key],d) if key in per else d
        for c,r,rot,k in s.subs: D=-smin(-D,ell(q,c,r,rot),k)
        return (D,per) if parts else D
    def mesh(s,lo,hi,h,tau=.03):
        # coarse pass -> only evaluate fine cells near the surface
        ax=[np.arange(lo[i],hi[i],h,dtype=np.float32) for i in range(3)]
        shp=[len(a) for a in ax]
        c=4; cax=[a[::c] for a in ax]
        G=np.stack(np.meshgrid(*cax,indexing='ij'),-1).reshape(-1,3)
        D=s.ev(G).reshape([len(a) for a in cax])
        from scipy.ndimage import zoom
        near=np.abs(D)<h*c*2.6
        V=np.repeat(np.repeat(np.repeat(D,c,0),c,1),c,2)[:shp[0],:shp[1],:shp[2]].copy()
        N=np.repeat(np.repeat(np.repeat(near,c,0),c,1),c,2)[:shp[0],:shp[1],:shp[2]]
        idx=np.argwhere(N); P=np.stack([ax[i][idx[:,i]] for i in range(3)],1)
        out=np.empty(len(P),np.float32)
        for i in range(0,len(P),400000): out[i:i+400000]=s.ev(P[i:i+400000])
        V[N]=out
        v,f,_,_=marching_cubes(V,0.0,spacing=(h,h,h)); v=v+np.array(lo)
        f=f[:,::-1].copy()
        e=h*.7; n=np.stack([s.ev((v+np.eye(3)[i]*e).astype(np.float32))-s.ev((v-np.eye(3)[i]*e).astype(np.float32)) for i in range(3)],1)
        n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        return v.astype(np.float32),f,n.astype(np.float32)
    def weights(s,v,tau=.03,taus={}):
        _,per=s.ev(v.astype(np.float32),True)
        names=[];cols=[]
        for b,d in per.items():
            t=taus.get(b,tau); w=np.exp(-np.clip(d,-.02,None)/t)
            if b+'.L' in s.bones:
                sd=1/(1+np.exp(-v[:,1]/.012))
                names+=[b+'.L',b+'.R'];cols+=[w*sd,w*(1-sd)]
            else: names.append(b);cols.append(w)
        W=np.stack(cols,1); W[W<W.max(1,keepdims=True)*.02]=0
        return names,(W/W.sum(1,keepdims=True)).astype(np.float32)
