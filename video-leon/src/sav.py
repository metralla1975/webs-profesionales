import bpy,numpy as np
from bl import *
from lion import noise,ss
S='/tmp/claude-0/s/410735878970/scratchpad/'
SUN_AZ,SUN_EL=24.,9.
def ground_h(x,y): return .10*np.sin(x*.11+1.)*np.sin(y*.09)+.05*np.sin(x*.31+y*.23)+.8*ss(60,220,np.abs(y))*np.sin(x*.02+2)
def tall(x,y):
    n=noise(np.stack([x,y,0*x],-1),.35,7); c=1-.50*np.exp(-(y/1.0)**2)*ss(30,20,x); return np.clip((.42*ss(27,17,x+3*n)+.33+.15*n)*c,.14,.95)
REAL=(True,True,True)
class Clump:
    def __init__(s,seed,blades=46,spread=.17,seg=4,wm=1.):
        r=np.random.RandomState(seed); s.n=blades; s.seg=seg; k=seg+1
        a=r.rand(blades)*6.283; rad=spread*np.sqrt(r.rand(blades)); s.base=np.c_[rad*np.cos(a),rad*np.sin(a),np.zeros(blades)]
        az=a+r.normal(size=blades)*.9; s.h=r.uniform(.45,1.08,blades); bend=r.uniform(.10,.75,blades)*s.h; t=np.linspace(0,1,k)
        s.t=t; s.dir=np.c_[np.cos(az),np.sin(az),0*az]; s.bend=bend; tw=az+1.57+r.normal(size=blades)*.6; s.side=np.c_[np.cos(tw),np.sin(tw),0*tw]; s.w=r.uniform(.0022,.0052,blades)*wm
        s.ph=r.rand(blades)*6.28; F=[]
        for b in range(blades):
            for i in range(seg): q=(b*k+i)*2; F.append((q,q+1,q+3,q+2))
        s.F=np.array(F)
        tip=np.array([.62,.44,.20]);mid=np.array([.50,.33,.13]);lo=np.array([.17,.115,.05]); g=np.array([.26,.25,.09])
        c=np.where(t[:,None]<.45,lo+(mid-lo)*(t[:,None]/.45),mid+(tip-mid)*((t[:,None]-.45)/.55)); c=np.tile(c,(blades,1,1)); gg=(r.rand(blades)<.16)[:,None,None]*.6; c=c*(1-gg)+g*gg; c*=r.uniform(.65,1.25,blades)[:,None,None]
        s.C=np.repeat(c[:,:,None],2,2).reshape(-1,3)
        s.seedh=r.rand(blades)<.30
    def verts(s,time,wind=.10):
        t=s.t[None,:,None]; sw=wind*(np.sin(time*2.1+s.ph*.5)+.5*np.sin(time*5.3+s.ph))[:,None,None]*np.array([.8,.5,0]); P=s.base[:,None]+s.dir[:,None]*(s.bend[:,None,None]*t**2.2)+sw*t**2; P=P.copy(); P[:,:,2]=s.h[:,None]*(s.t[None]-.18*(s.bend/s.h)[:,None]*s.t[None]**2)
        w=s.w[:,None]*(1-.75*s.t[None]**2); w=np.where(s.seedh[:,None]&(s.t[None]>.7),s.w[:,None]*1.7*(1-.6*(s.t[None]>.95)),w)
        o=s.side[:,None]*w[:,:,None]; return np.stack([P-o,P+o],2).reshape(-1,3).astype(np.float32)
def grass_mat():
    m,nt=nodes('grass'); N=nt.nodes; o=N.new('ShaderNodeOutputMaterial'); a=N.new('ShaderNodeAttribute'); a.attribute_name='Col'; oi=N.new('ShaderNodeObjectInfo'); hs=N.new('ShaderNodeHueSaturation')
    mr=N.new('ShaderNodeMapRange'); mr.inputs[3].default_value=.7; mr.inputs[4].default_value=1.3; link(nt,oi,'Random',mr,0); link(nt,mr,0,hs,'Value'); link(nt,a,'Color',hs,'Color')
    d=N.new('ShaderNodeBsdfDiffuse'); t=N.new('ShaderNodeBsdfTranslucent'); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.5
    link(nt,hs,0,d,0); link(nt,hs,0,t,0); link(nt,d,0,mx,1); link(nt,t,0,mx,2); link(nt,mx,0,o,0); return m
def inst_tree(coll,real=False):
    g=bpy.data.node_groups.new('inst','GeometryNodeTree'); g.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry'); g.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    N=g.nodes; i=N.new('NodeGroupInput'); o=N.new('NodeGroupOutput'); p=N.new('GeometryNodeInstanceOnPoints'); c=N.new('GeometryNodeCollectionInfo'); c.inputs[0].default_value=coll; c.inputs['Separate Children'].default_value=True; c.inputs['Reset Children'].default_value=True
    def at(n,t): a=N.new('GeometryNodeInputNamedAttribute'); a.data_type=t; a.inputs[0].default_value=n; return a
    r,s,k=at('rot','FLOAT_VECTOR'),at('scl','FLOAT_VECTOR'),at('vi','INT'); L=g.links.new
    L(i.outputs[0],p.inputs['Points']); L(c.outputs[0],p.inputs['Instance']); p.inputs['Pick Instance'].default_value=True; L(k.outputs[0],p.inputs['Instance Index']); L(r.outputs[0],p.inputs['Rotation']); L(s.outputs[0],p.inputs['Scale']); 
    if real: rr=N.new('GeometryNodeRealizeInstances'); L(p.outputs[0],rr.inputs[0]); L(rr.outputs[0],o.inputs[0])
    else: L(p.outputs[0],o.inputs[0])
    return g
class Points:
    def __init__(s,name,coll,real=False):
        s.me=bpy.data.meshes.new(name); s.o=bpy.data.objects.new(name,s.me); bpy.context.scene.collection.objects.link(s.o); m=s.o.modifiers.new('i','NODES'); m.node_group=inst_tree(coll,real)
    def set(s,p,rot,scl,vi):
        me=s.me; me.clear_geometry(); me.vertices.add(len(p)); me.vertices.foreach_set('co',p.astype(np.float32).ravel())
        for n,t,k,d in(('rot','FLOAT_VECTOR','vector',rot.astype(np.float32)),('scl','FLOAT_VECTOR','vector',scl.astype(np.float32)),('vi','INT','value',vi.astype(np.int32))):
            a=me.attributes.get(n) or me.attributes.new(n,t,'POINT'); a.data.foreach_set(k,d.ravel())
        me.update()
class Savanna:
    NV=8
    def __init__(s,seed=1):
        r=np.random.RandomState(seed); s.mat=grass_mat(); s.lod=[]
        for k,(bl,sg,wm,sp) in enumerate(((44,4,1.,.17),(18,2,1.7,.19),(8,1,3.2,.24))):
            cl=[Clump(i+20*k,bl,sp,sg,wm) for i in range(s.NV)]; co=bpy.data.collections.new('cl%d'%k); ob=[]
            for i,c in enumerate(cl):
                o=mesh_obj('c%d_%02d'%(k,i),c.verts(0),c.F,c.C,s.mat); bpy.context.scene.collection.objects.unlink(o); co.objects.link(o); ob.append(o)
            p=Points('grass%d'%k,co,REAL[k]); s.lod.append((cl,ob,p))
            if k==2: p.o.visible_shadow=False; p.o.visible_diffuse=False
            if k==2: 
                for o in ob: o.visible_shadow=False; o.visible_diffuse=False
        def scat(x0,x1,y0,y1,d): n=int((x1-x0)*(y1-y0)*d); return np.c_[r.uniform(x0,x1,n),r.uniform(y0,y1,n)]
        P=np.concatenate([scat(-6,300,-12,12,13),scat(-6,60,12,40,5),scat(60,300,12,46,11),scat(-6,300,-40,-12,6),scat(-6,380,40,140,1.3),scat(-6,380,-140,-40,1.3),scat(300,420,-140,140,1.0)])
        x,y=P.T; n1=noise(np.c_[P,0*x],.5,3); keep=r.rand(len(P))<np.clip(.75+.9*n1+.6*ss(26,18,x),.10,1); P=P[keep]; x,y=P.T
        s.P=np.c_[P,ground_h(x,y)-.01]; k=len(P); s.rot=np.c_[r.normal(size=(k,2))*.10,r.rand(k)*6.28]; s.H=tall(x,y)*r.uniform(.7,1.25,k); s.vi=r.randint(0,s.NV,k); s.u=r.rand(k); s.u2=r.rand(k); s.wd=r.uniform(.8,1.3,k)
        s.ground(); s.trees(r); s.hills(r)
    def update(s,time,cam,fwd,hfov,bodies=()):
        for c,o in [q for l in s.lod for q in zip(l[0],l[1])]: o.data.vertices.foreach_set('co',c.verts(time).ravel()); o.data.update()
        d=s.P[:,:2]-cam[:2]; dist=np.linalg.norm(d,axis=1); f=np.array(fwd[:2])/np.linalg.norm(fwd[:2]); al=d@f; la=np.abs(d@np.array([-f[1],f[0]])); tn=np.tan(np.radians(hfov/2+4))
        dens=np.clip(1.25/(1+(dist/26)**1.5),.06,1.2); g=np.clip((dens-s.u)/.12,0,1)
        vis=(la<al*tn+2.2)&(al>-1.5)&(g>0)&(dist>.42)
        i=np.nonzero(vis)[0]; dd=dist[i]; near=np.clip((dd-.40)/.5,0,1); wide=1+1.5*ss(10,70,dd); h=s.H[i]*g[i]
        for bx,by,yw,hl,k in bodies:
            q=s.P[i,:2]-np.array([bx,by]); ax=np.array([np.cos(yw),np.sin(yw)]); u=np.clip(q@ax,-hl,hl); dd2=np.linalg.norm(q-u[:,None]*ax,axis=1); h=h*(k+(1-k)*ss(.12,.55,dd2))
        scl=np.c_[s.wd[i]*wide,s.wd[i]*wide,h*(.35+.65*near)]; 
        u=s.u2[i]; lv=np.where(dd<6.5+3*u,0,np.where(dd<22+8*u,1,2))
        for k in range(3): m=lv==k; s.lod[k][2].set(s.P[i][m],s.rot[i][m],scl[m],s.vi[i][m])
        return [int((lv==k).sum()) for k in range(3)]
    def ground(s):
        X=np.concatenate([np.linspace(-40,320,361),np.linspace(340,1500,40)]); Y=np.concatenate([-np.geomspace(1200,42,24),np.linspace(-40,40,81),np.geomspace(42,1200,24)]); gx,gy=np.meshgrid(X,Y,indexing='ij'); v=np.c_[gx.ravel(),gy.ravel(),ground_h(gx,gy).ravel()]
        a,b=len(X),len(Y); i=np.arange(a*b).reshape(a,b); f=np.c_[i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()]
        m,nt=nodes('gr'); N=nt.nodes; o=N.new('ShaderNodeOutputMaterial'); p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Roughness'].default_value=.95; p.inputs['Specular IOR Level'].default_value=.1; tc=N.new('ShaderNodeTexCoord')
        def tex(n,sc,cs='sRGB'):
            mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(sc,)*3; link(nt,tc,'Object',mp,0); t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(S+'dl/tex/'+n); t.image.colorspace_settings.name=cs; link(nt,mp,0,t,0); return t
        t=tex('brown_mud_dry_diff.jpg',.45); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=.35; link(nt,tc,'Object',nz,'Vector'); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; 
        cr=N.new('ShaderNodeMapRange'); cr.inputs[1].default_value=.35; cr.inputs[2].default_value=.65; cr.inputs[3].default_value=.25; cr.inputs[4].default_value=.8; link(nt,nz,0,cr,0); link(nt,cr,0,mx,0); link(nt,t,0,mx,6); mx.inputs[7].default_value=(.36,.25,.11,1); link(nt,mx,2,p,'Base Color')
        nn=tex('brown_mud_dry_nor_gl.jpg',.45,'Non-Color'); nm=N.new('ShaderNodeNormalMap'); link(nt,nn,0,nm,1); link(nt,nm,0,p,'Normal'); link(nt,p,0,o,0); s.g=mesh_obj('ground',v,f,None,m)
    def trees(s,r):
        bark=solid('bark',(.07,.05,.035),.9,.1); leaf,nt=nodes('leaf'); N=nt.nodes; o=N.new('ShaderNodeOutputMaterial'); d=N.new('ShaderNodeBsdfDiffuse'); t=N.new('ShaderNodeBsdfTranslucent'); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.4
        for q in(d,t): q.inputs[0].default_value=(.085,.095,.028,1)
        link(nt,d,0,mx,1); link(nt,t,0,mx,2); link(nt,mx,0,o,0); T=[]
        for k in range(3):
            V=[];F=[];LV=[]
            def tube(a,b,ra,rb):
                a,b=np.array(a),np.array(b); d=(b-a)/np.linalg.norm(b-a); u=np.cross(d,[.3,.9,.2]); u/=np.linalg.norm(u); w=np.cross(d,u); q=sum(len(z) for z in V); an=np.linspace(0,6.283,7)[:-1]; c=np.cos(an)[:,None]*u+np.sin(an)[:,None]*w; V.append(np.r_[a+c*ra,b+c*rb]); F.extend([(q+i,q+(i+1)%6,q+6+(i+1)%6,q+6+i) for i in range(6)])
            def grow(p,d,L,ra,lv):
                e=p+d*L; tube(p,e,ra,ra*.68)
                if lv==0 or e[2]>5.3: LV.append(e); return
                for j in range(r.randint(2,4)):
                    az=r.rand()*6.28; nd=d*.55+np.array([np.cos(az),np.sin(az),.12+.15*lv/4])*.8; nd/=np.linalg.norm(nd); grow(e,nd,L*r.uniform(.68,.9),ra*.66,lv-1)
            grow(np.zeros(3),np.array([.12*(k-1),.08,1.]),1.7,.17,5); LV=np.array(LV); LV[:,2]=4.7+.35*(LV[:,2]-LV[:,2].mean())
            c=LV[r.randint(0,len(LV),5200)]+r.normal(size=(5200,3))*np.array([.42,.42,.13]); q=r.normal(size=(5200,3)); q/=np.linalg.norm(q,axis=1,keepdims=True); w=np.cross(q,r.normal(size=(5200,3))); w/=np.linalg.norm(w,axis=1,keepdims=True); sz=r.uniform(.07,.16,5200)[:,None]; lv=np.stack([c-q*sz,c-w*sz*.6,c+q*sz,c+w*sz*.6],1).reshape(-1,3); lf=np.arange(len(lv)).reshape(-1,4); a=np.concatenate(V)
            oo=mesh_obj('tree%d'%k,np.r_[a,lv],np.r_[np.array(F),lf+len(a)],None,bark); oo.data.materials.append(leaf); mi=np.r_[np.zeros(len(F),np.int32),np.ones(len(lf),np.int32)]; oo.data.polygons.foreach_set('material_index',mi); bpy.context.scene.collection.objects.unlink(oo); T.append(oo)
        cl=bpy.data.collections.new('trees'); [cl.objects.link(q) for q in T]; pos=[(95,34,1.3),(70,-30,1.0),(150,-46,1.5),(210,26,1.5),(260,-24,1.4),(300,60,1.7),(130,75,1.3),(46,42,1.1),(180,-90,1.4),(340,-70,1.6),(385,8,1.8)]
        pos+=[(r.uniform(260,900),r.uniform(-520,520),r.uniform(1.2,2.)) for _ in range(150)]; pos=np.array(pos); Q=Points('treepts',cl); Q.o.visible_shadow=False; Q.o.visible_diffuse=False
        for q in T: q.visible_shadow=False; q.visible_diffuse=False
        Q.set(np.c_[pos[:,:2],ground_h(pos[:,0],pos[:,1])-.05],np.c_[0*pos[:,:2],r.rand(len(pos))*6.28],np.c_[pos[:,2],pos[:,2],pos[:,2]*r.uniform(.85,1.1,len(pos))],r.randint(0,3,len(pos)))
    def hills(s,r):
        y=np.linspace(-2600,2600,260); z=38+45*noise(np.c_[y,0*y,0*y],.0032,4)+14*noise(np.c_[y,0*y,0*y],.013,5); z=np.maximum(z,2); v=np.r_[np.c_[0*y+1450,y,0*y-5],np.c_[0*y+1700,y,z]]; n=len(y); i=np.arange(n-1); mesh_obj('hills',v,np.c_[i,i+1,i+1+n,i+n],None,solid('hill',(.16,.13,.10),1,0))
def setup(w=1280,h=720,spp=10,threads=None):
    clear(); s=bpy.context.scene; cyc(w,h,spp,True,3); c=s.cycles; c.denoising_quality='BALANCED'; c.denoising_prefilter='FAST'
    world(S+'dl/hdri/sky4k.hdr',SUN_AZ,.85); sun(SUN_AZ,SUN_EL,4.2,(1.,.66,.36),1.2); s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5; s.render.use_persistent_data=True; s.view_settings.view_transform='Raw' if False else s.view_settings.view_transform
    vl=bpy.context.view_layer; vl.use_pass_z=True
    im=s.render.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; im.exr_codec='ZIP'
    if threads: s.render.threads_mode='FIXED'; s.render.threads=threads
