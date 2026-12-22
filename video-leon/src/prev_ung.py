import sys,time,numpy as np; sys.path.insert(0,'.')
from bl import *; import ung,bpy
k=sys.argv[1]; t=time.time(); A=ung.build(k); v,f,n=A.mesh((-1.12,-.42,-.03),(1.5,.42,1.82),.014); C=ung.colors(A,v,n); nm,W=A.weights(v); np.savez(k+'_rest.npz',v=v,f=f,n=n,C=C,W=W,names=nm); print(len(v))
clear(); mesh_obj('a',v,f,C,attr_mat('fur',.7,0,.2)); P,b,cc,R=ung.strands(A); curves_obj('h',P,R,cc,attr_mat('hair',.5,.2,.3))
for s in(1,-1):
    c,r=A.eyes[0]; bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(c[0],s*c[1],c[2])); bpy.context.object.data.materials.append(solid('eye',(.01,.006,.004),.05))
mesh_obj('g',np.array([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)]),np.array([[0,1,2,3]]),None,solid('g',(.35,.3,.24),.9))
world('../dl/hdri/p_kloppenheim_06_puresky.hdr',60,1.); sun(60,25,3.5,(1,.78,.55)); cyc(640,440,8); bpy.context.scene.render.threads_mode='FIXED'; bpy.context.scene.render.threads=2
cam=camera((0,0,0),(1,0,0),50)
for i,(l,t2,le) in enumerate([((.2,5.4,1.1),(.15,0,.82),55),((3.4,2.6,1.5),(.25,0,.85),55)]): cam.data.lens=le; aim(cam,l,t2); render(f'{k}{i}.png')
print('done',time.time()-t)
