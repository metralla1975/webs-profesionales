import sys; sys.path.insert(0,'.')
import numpy as np,cv2,lion,film; from anim import *; from sav_ground import ground_h
ST=[]
def run(fr,ov={},cam={},P=None):
    P=dict(P_POV,**ov); d=np.load('pov_rest.npz'); nm=[str(x) for x in d['names']]; W=d['W']; v=d['v']; k=~((W[:,[nm.index('head'),nm.index('neck')]].sum(1)>.25)&(v[:,0]>.44)); v,W,C=v[k][::4],W[k][::4],d['C'][k][::4]; R=Rig(lion.build(True),P); F=film.sim(); out=[]
    for f in fr:
        a=F[f]['pov']; c=F[f]['cam']; O=R.pose(ph=a['ph'],g=a['g'],amp=a['amp'],a_walk=a['aw'],a_gal=a['ag'],crouch=a['crouch'],hy=0,hp=0,neckp=0,tail=(0,0),t=0,leap=a['leap']); x,y=a['p']; p=skin(R.mats(O,nm,np.array([x,y,a['z']+float(ground_h(np.float64(x),np.float64(y)))]),a['yaw']),W,v)
        yw,pt,ro=c['yaw'],c['pitch'],c['roll']; fw=np.array([np.cos(pt)*np.cos(yw),np.cos(pt)*np.sin(yw),np.sin(pt)]); r=np.array([np.sin(yw),-np.cos(yw),0]); u=np.cross(r,fw); r,u=r*np.cos(ro)+u*np.sin(ro),u*np.cos(ro)-r*np.sin(ro); hd=np.array([np.cos(a['yaw']),np.sin(a['yaw']),0]); Cc=np.array([*c['p'],c['z']+float(ground_h(*map(np.float64,c['p'])))])+hd*cam.get('fo',0)+np.array([0,0,cam.get('eh',0)])
        q=p-Cc; z=q@fw; m=z>.03; fp=c['lens']/36*480; X=240+fp*(q[m]@r)/z[m]; Y=135-fp*(q[m]@u)/z[m]; zz=z[m]; im=np.full((270,480,3),40,np.uint8); inn=(X>=0)&(X<480)&(Y>=0)&(Y<270); o=np.argsort(-zz[inn]); XX,YY,ZZ,CC=X[inn][o],Y[inn][o],zz[inn][o],C[m][inn][o]
        for x_,y_,z_,c_ in zip(XX,YY,ZZ,CC): cv2.circle(im,(int(x_),int(y_)),max(1,int(1.6/max(z_,.08))) if z_>.05 else 12,tuple(int(q_) for q_ in (255*np.clip(c_[::-1],0,1)**.45)*(np.clip(z_/.8,.25,1))),-1)
        ST.append((f,float((im!=40).any(2).mean()),float(ZZ.min()) if len(ZZ) else 9.,float((im[:135]!=40).any(2).mean())))
        cv2.putText(im,f"{f} ph{a['ph']:.2f} zmin{ZZ.min() if len(ZZ) else 9:.2f} top{100-YY.min()/2.7 if len(YY) else 0:.0f}%",(4,14),0,.45,(255,255,255),1); out.append(im)
    return out
if __name__=='__main__':
    o=run(range(480,492)); cv2.imwrite('pv/chk.png',np.vstack([np.hstack(o[i:i+4]) for i in range(0,12,4)]))
