import OpenEXR,numpy as np,cv2,sys
def load(p):
    f=OpenEXR.File(p); c=z=None
    for q in f.parts:
        for k,v in q.channels.items():
            if k.endswith('Combined'): c=v.pixels[:,:,:3].astype(np.float32)
            if k.endswith('Depth.Z'): z=v.pixels
    return c,z
def tone(x):
    a,b,c,d,e=2.51,.03,2.43,.59,.14; x=x*.8; return np.clip((x*(a*x+b))/(x*(c*x+d)+e),0,1)**(1/2.2)
def fog(c,z,col=(.80,.56,.36),L=170.):
    f=1-np.exp(-np.minimum(z,2500)/L*.55); f=np.where(z>5000,0,f*.92); return c*(1-f[...,None])+np.array(col)*f[...,None]
if __name__=='__main__':
    for p in sys.argv[1:]:
        c,z=load(p); im=tone(c*1.2); cv2.imwrite(p[:-3]+'png',(im[:,:,::-1]*255).astype(np.uint8)); print(p,np.percentile(c,[5,50,95]),z.min())
