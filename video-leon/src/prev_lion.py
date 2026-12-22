import sys,time,numpy as np; sys.path.insert(0,'.')
from bl import *; import lion,bpy
which=int(sys.argv[1]); t=time.time(); A=lion.build()
import os
v,f,n=A.mesh((-1.02,-.30,-.02),(1.18,.30,1.27),.0075)
C=lion.colors(v,n); nm,W=A.weights(v)
if which==0: np.savez('lion_rest.npz',v=v,f=f,n=n,C=C,W=W,names=nm)
clear(); m=attr_mat('fur',.75,0,.15); mesh_obj('lion',v,f,C,m)
P,_,cc,R=lion.fur(v,f,n,C,W,140000); curves_obj('fur',P,R,cc,attr_mat('hair',.55,.25,.25))
E=eye=solid('eye',(.40,.17,.02),.03); pu=solid('pu',(.002,.002,.002),.03)
for sgn in(1,-1):
    c,r=A.eyes[0]; d=np.array([.86,.48*sgn,.0]); d/=np.linalg.norm(d)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=r,location=(c[0],sgn*c[1],c[2])); bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(eye)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=r*.5,location=np.array((c[0],sgn*c[1],c[2]))+d*r*.56); bpy.context.object.data.materials.append(pu)
mesh_obj('g',np.array([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)]),np.array([[0,1,2,3]]),None,solid('g',(.35,.3,.24),.9))
world('../dl/hdri/p_kloppenheim_06_puresky.hdr',60,1.); sun(60,25,3.5,(1,.78,.55)); cyc(640,440,8)
bpy.context.scene.render.threads_mode='FIXED'; bpy.context.scene.render.threads=2
cam=camera((0,0,0),(1,0,0),50)
V=[((.1,4,.9),(.05,0,.62),55),((3.0,1.9,1.2),(.2,0,.65),60),((2.4,.45,1.1),(.86,0,1.02),100),((-2.8,1.6,1.3),(-.1,0,.65),55)]
for i in ([0,3],[1,2])[which]:
    l,t2,le=V[i]; cam.data.lens=le; aim(cam,l,t2); render(f'pl{i}.png')
print('done',time.time()-t)
