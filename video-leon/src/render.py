import sys,os,time; sys.path.insert(0,'.')
from sav import *; import lion,ung,anim,film
from anim import *
from mathutils import Vector,Quaternion
W,H,SPP=1280,720,int(os.environ.get('SPP','3')); LOW=os.environ.get('LOW')
def mane(v,f,n,W_,N=52000):
    r=np.random.RandomState(4); a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1); q=(a+b+c)/3; x,y,z=q.T; ay=np.abs(y)
    w=ss(.30,.46,x)*ss(.925,.86,x+.35*np.clip(1.03-z,0,1)*0)*ss(.60,.70,z); w=w*(1-ss(.855,.90,x)*ss(.96,1.0,z)); w*=np.where((x>.80)&(ay<.055)&(z>1.1),ss(.87,.83,x),1); w*=np.where((x>.44)&(x<.62)&(z<.72)&(ay>.10),.15,1)
    fi=r.choice(len(f),N,p=ar*w/(ar*w).sum()); u=r.rand(N,2); u=np.where(u.sum(1,keepdims=True)>1,1-u,u); bc=np.c_[1-u.sum(1),u]; g=lambda Q:(Q[f[fi]]*bc[:,:,None]).sum(1); p,nn,ww=g(v),g(n),g(W_); nn/=np.linalg.norm(nn,axis=1,keepdims=True); x,y,z=p.T
    face=ss(.70,.88,x); L=(.19-.075*face+.06*ss(1.0,.8,z)*(1-face))*r.uniform(.55,1.2,N); cl=np.stack([lion.noise(p,42,k+30) for k in range(3)],1)
    d=nn*.75+np.array([-.75,0,-.10])+r.normal(size=(N,3))*.15+.45*cl; d/=np.linalg.norm(d,axis=1,keepdims=True); t=np.linspace(0,1,5); P=p[:,None]+d[:,None]*L[:,None,None]*t[None,:,None]; P[:,:,2]-=.75*L[:,None]*t[None]**2; P[:,:,0]-=.10*L[:,None]*t[None]**2
    gold=np.array([.36,.20,.085]); dk=np.array([.075,.036,.018]); k=np.clip(ss(.84,.52,x)*.62+ss(.98,.76,z)*.30+.25*lion.noise(p,16,8),0,1)[:,None]; C=(gold*(1-k)+dk*k)*r.uniform(.6,1.4,N)[:,None]
    R=np.tile(np.array([.0012,.0013,.0012,.0009,.0002]),(N,1)); return P.astype(np.float32),ww.astype(np.float32),C.astype(np.float32),R
def sphere(c,r,n=14):
    th=np.linspace(0,np.pi,n); ph=np.linspace(0,2*np.pi,2*n,endpoint=False); V=np.stack([np.outer(np.sin(th),np.cos(ph)),np.outer(np.sin(th),np.sin(ph)),np.outer(np.cos(th),np.ones(2*n))],-1).reshape(-1,3); F=[(i*2*n+j,(i+1)*2*n+j,(i+1)*2*n+(j+1)%(2*n),i*2*n+(j+1)%(2*n)) for i in range(n-1) for j in range(2*n)]; F=np.array(F); F=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]]; return V*r+c,F,V
class Actor:
    M={}
    def __init__(s,kind,idn,fur=0,wmul=1.):
        s.kind=kind; base='lion' if kind in('lion','male','pov') else kind; d=np.load(('pov' if kind=='pov' else base)+'_rest.npz'); s.A=lion.build(kind=='pov') if base=='lion' else ung.build(kind); s.rig=Rig(s.A,P_POV if kind=='pov' else P_CAT if base=='lion' else P_UNG); s.names=[str(x) for x in d['names']]
        v,f,n,W_=d['v'],d['f'],d['n'],d['W']; C=lion.colors(v,n,seed=idn) if base=='lion' else ung.colors(s.A,v,n,seed=idn); s.sc={'male':1.13,'lion':1.+.03*np.sin(idn*2.3)}.get(kind,1.+.04*np.sin(idn*1.7))
        if kind=='pov':
            hn=W_[:,[s.names.index('head'),s.names.index('neck')]].sum(1); keep=~((hn>.25)&(v[:,0]>.44)); mp=np.cumsum(keep)-1; f=mp[f[keep[f].all(1)]]; v,n,W_,C=v[keep],n[keep],W_[keep],C[keep]
        P=[];
        if fur:
            q=lion.fur(v,f,n,C,W_,fur,seed=idn,width=.00085*wmul)
            if kind=='pov': k=W_ is not None and q[1][:,[i for i,nn in enumerate(s.names) if nn.split('.')[0] in('scap','hum','rad','mc','ftoe')]].sum(1)>.5; q=tuple(z[k] for z in q)
            P.append(q)
        if kind=='male': P.append(mane(v,f,n,W_))
        if base!='lion':
            p,b,c,R=ung.strands(s.A,idn); w=np.zeros((len(p),len(s.names)),np.float32); w[np.arange(len(p)),[s.names.index(x) for x in b]]=1
            # follow the body skinning along the neck for a seamless mane
            from scipy.spatial import cKDTree
            nk=np.array([x=='neck' for x in b]); 
            if nk.any(): w[nk]=W_[cKDTree(v).query(p[nk,0])[1]]
            P.append((p,w,c,R))
        nf=len(f); hi=s.names.index('head')
        if kind!='pov':
            c0,r0=s.A.eyes[0]
            for sg in(1,-1):
                cc=np.array([c0[0],sg*c0[1],c0[2]]); V,F,D=sphere(cc,r0); ax=np.array([.86,.50*sg,.05]); ax/=np.linalg.norm(ax); k=D@ax
                col=np.where((k>.93)[:,None],[.002]*3,np.where((k>.62)[:,None],[.42,.20,.03],[.02,.012,.008])) if base=='lion' else np.tile([.008,.005,.004],(len(V),1)); f=np.r_[f,F+len(v)]; v=np.r_[v,V]; C=np.r_[C,col]; w=np.zeros((len(V),W_.shape[1]),np.float32); w[:,hi]=1; W_=np.r_[W_,w]
        if kind=='pov':
            for sg,sd in((1,'L'),(-1,'R')):
                for cl in s.A.claws:
                    q=[np.array([a,b*sg,c_]) for a,b,c_ in cl]; rr=[.0085,.0055,.0008]; an=np.linspace(0,2*np.pi,9)[:-1]; V=np.concatenate([p_+r_*(np.cos(an)[:,None]*np.array([0,1,0])+np.sin(an)[:,None]*np.array([.35,0,.94])) for p_,r_ in zip(q,rr)]); F=[]
                    for i in range(2):
                        for j in range(8): a_,b_=i*8+j,i*8+(j+1)%8; F+=[(a_,b_,b_+8),(a_,b_+8,a_+8)]
                    f=np.r_[f,np.array(F)+len(v)]; v=np.r_[v,V]; C=np.r_[C,np.repeat(np.array([[.16,.12,.08],[.30,.24,.17],[.42,.36,.27]]),8,0)]; w=np.zeros((len(V),W_.shape[1]),np.float32); w[:,s.names.index('ftoe.'+sd)]=1; W_=np.r_[W_,w]
        s.v,s.W=v.astype(np.float32),W_.astype(np.float32)
        if not Actor.M: Actor.M=dict(fur=attr_mat('fur',.75,0,.12),hair=attr_mat('hair',.5,.28,.25),eye=attr_mat('eye',.04,0,.8))
        s.o=mesh_obj(kind+str(idn),v,f,C,Actor.M['fur']); s.o.data.materials.append(Actor.M['eye']); mi=np.zeros(len(f),np.int32); mi[nf:]=1; s.o.data.polygons.foreach_set('material_index',mi); s.vel=s.o.data.attributes.new('velocity','FLOAT_VECTOR','POINT'); s.h=[]
        for i,(p,w,c,R) in enumerate(P):
            h=curves_obj(kind+str(idn)+'h%d'%i,p,R,c,Actor.M['hair']); h.data.attributes.new('velocity','FLOAT_VECTOR','POINT'); s.h.append((h,p,w))
    def hide(s,b):
        for o in [s.o]+[h[0] for h in s.h]: o.hide_render=b
    def mat(s,a,t):
        O=s.rig.pose(ph=a['ph'],g=a['g'],amp=a['amp'],a_walk=a['aw'],a_gal=a['ag'],crouch=a['crouch'],hy=a['hy'],hp=a['hp'],neckp=a['neckp'],tail=a['tail'],t=t+a.get('id',0)*1.7,leap=a['leap']); x,y=a['p']; return s.rig.mats(O,s.names,np.array([x,y,a['z']+float(ground_h(np.float64(x),np.float64(y)))]),a['yaw'],s.sc)
    def set(s,a,a0,a1,t,dt2):
        M=s.mat(a,t); dM=(s.mat(a1,t+dt2/2)-s.mat(a0,t-dt2/2))/dt2; me=s.o.data; me.vertices.foreach_set('co',skin(M,s.W,s.v).ravel()); me.attributes['velocity'].data.foreach_set('vector',skin2(dM,s.W,s.v).ravel()); me.update()
        for h,p,w in s.h:
            n,k,_=p.shape; q=p.reshape(-1,3); ww=np.repeat(w,k,0); h.data.attributes['position'].data.foreach_set('vector',skin(M,ww,q).ravel()); h.data.attributes['velocity'].data.foreach_set('vector',skin2(dM,ww,q).ravel()); h.data.update_tag()
skin2=skin
def add_fog(m,Lf=235.):
    nt=m.node_tree; N=nt.nodes; o=[n for n in N if n.type=='OUTPUT_MATERIAL']
    if not o or not o[0].inputs[0].links: return
    o=o[0]; src=o.inputs[0].links[0].from_socket; lp=N.new('ShaderNodeLightPath'); ge=N.new('ShaderNodeNewGeometry')
    def ma(op,a,b=None):
        q=N.new('ShaderNodeMath'); q.operation=op
        for i,z in enumerate((a,b)):
            if z is None: continue
            if isinstance(z,(int,float)): q.inputs[i].default_value=z
            else: nt.links.new(z,q.inputs[i])
        return q.outputs[0]
    e=ma('EXPONENT',ma('MULTIPLY',lp.outputs['Ray Length'],-1./Lf)); fac=ma('MULTIPLY',ma('MULTIPLY',ma('SUBTRACT',1.,e),.95),lp.outputs['Is Camera Ray'])
    dt=N.new('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; a,b=np.radians([SUN_AZ,SUN_EL]); dt.inputs[1].default_value=(-np.cos(a)*np.cos(b),-np.sin(a)*np.cos(b),-np.sin(b)); nt.links.new(ge.outputs['Incoming'],dt.inputs[0]); gl=ma('POWER',ma('MAXIMUM',dt.outputs['Value'],0.),7.)
    mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; nt.links.new(gl,mc.inputs[0]); mc.inputs[6].default_value=(.98,.76,.58,1); mc.inputs[7].default_value=(2.5,1.55,.74,1); em=N.new('ShaderNodeEmission'); nt.links.new(mc.outputs[2],em.inputs[0]); mx=N.new('ShaderNodeMixShader'); nt.links.new(fac,mx.inputs[0]); nt.links.new(src,mx.inputs[1]); nt.links.new(em.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs[0]); 
    try: m.cycles.emission_sampling='NONE'
    except Exception: pass
def main(frames,out,threads=2,tag='f'):
    F=film.sim(); setup(W,H,SPP,threads); s=bpy.context.scene; c=s.cycles; c.max_bounces=2; c.diffuse_bounces=1; c.use_light_tree=False; s.world.cycles.sampling_method='MANUAL'; s.world.cycles.sample_map_resolution=512; s.cycles_curves.shape='RIBBONS'; s.render.fps=film.FPS; c.sample_clamp_indirect=3.; c.denoising_input_passes=os.environ.get('DNP','RGB_ALBEDO_NORMAL'); c.denoising_prefilter=os.environ.get('DPF','ACCURATE'); c.denoising_quality=os.environ.get('DQ','BALANCED')
    sv=Savanna(); cam=camera((0,0,1),(1,0,1),24); cd=cam.data; cd.dof.use_dof=True; cd.dof.aperture_blades=0; cam.rotation_mode='QUATERNION'; cd.clip_end=6000; cd.clip_start=.03
    st=[]; lq=None
    for f,fr in enumerate(F):
        k=fr['cam']; x,y=k['p']; st.append((x,y,k['z']+float(ground_h(np.float64(x),np.float64(y)))))
    need=set(range(min(frames)-1,max(frames)+2)) if len(frames)>40 else {g for f in frames for g in(f-1,f,f+1)}
    for f in sorted(need):
        if 0<=f<len(F):
            k=F[f]['cam']; d=Vector((np.cos(k['pitch'])*np.cos(k['yaw']),np.cos(k['pitch'])*np.sin(k['yaw']),np.sin(k['pitch']))); q=d.to_track_quat('-Z','Y')@Quaternion((0,0,1),k['roll'])
            if lq is not None and q.dot(lq)<0: q.negate()
            lq=q.copy(); cam.location=st[f]; cam.rotation_quaternion=q; cam.keyframe_insert('location',frame=f); cam.keyframe_insert('rotation_quaternion',frame=f)
    act={}; FUR={'pov':(420000,.9),20:(100000,1.),21:(100000,1.),22:(26000,1.8),23:(26000,1.8),30:(90000,1.),31:(100000,1.),32:(45000,1.4),33:(30000,1.7),34:(26000,1.8)}
    [add_fog(m) for m in bpy.data.materials]; Actor.M=dict(fur=attr_mat('fur',.75,0,.12),hair=attr_mat('hair',.5,.28,.25),eye=attr_mat('eye',.04,0,.8)); [add_fog(m) for m in Actor.M.values()]
    print('ready',flush=True)
    for f in frames:
        p=f'{out}/{tag}{f:04d}.exr'; lk=p+'.lock'
        if os.path.exists(p): continue
        try: os.close(os.open(lk,os.O_CREAT|os.O_EXCL))
        except FileExistsError: continue
        fr=F[f]; t=fr['t']
        if film.TB+.04<t<film.T3-.001: open(p+'.black','w').close(); continue
        t0=time.time(); g0=F[f-1] if f and F[f-1]['shot']==fr['shot'] or (f and {F[f-1]['shot'],fr['shot']}=={1,2}) else fr; g1=F[f+1] if f+1<len(F) and (F[f+1]['shot']==fr['shot'] or {F[f+1]['shot'],fr['shot']}=={1,2}) else fr; dt2=(int(g0 is not fr)+int(g1 is not fr))/film.FPS
        k=fr['cam']; C=np.array(st[f]); fw=np.array([np.cos(k['yaw']),np.sin(k['yaw'])]); hf=2*np.degrees(np.arctan(18/k['lens'])); tn=np.tan(np.radians(hf/2+3)); vis=set(); bod=[]
        L=[('pov',fr.get('pov'),g0.get('pov'),g1.get('pov'))]+[(a['id'],a,g0['an'][i],g1['an'][i]) for i,a in enumerate(fr['an'])]
        for key,a,a0,a1 in L:
            if a is None: continue
            d=np.array(a['p'])-C[:2]; al=d@fw; la=abs(d@np.array([-fw[1],fw[0]]))
            if key!='pov':
                if a['kind']in('lion','male'): bod.append((*a['p'],a['yaw'],.75,.55))
                if la>al*tn+1.7 or al<-1.: continue
            vis.add(key)
            if key not in act: act[key]=Actor(a['kind'],a.get('id',0),*FUR.get(key,(0,1.)))
            act[key].set(a,a0,a1,t,dt2)
        for key,q in act.items(): q.hide(key not in vis)
        lo=246<=f<=512; c.samples=SPP+int(lo); s.render.resolution_x,s.render.resolution_y=(480,270) if LOW else (960,540) if lo else (W,H); cd.lens=k['lens']; cd.dof.focus_distance=k['focus']; cd.dof.aperture_fstop=k['fstop']; s.frame_set(f); n=sv.update(t,C,np.r_[fw,0],hf,bod); s.render.filepath=p; t1=time.time(); bpy.ops.render.render(write_still=True); os.remove(lk); print('F',f,'prep',round(t1-t0,1),'render',round(time.time()-t1,1),len(vis),n,flush=True)
if __name__=='__main__':
    a=sys.argv[1:]; os.makedirs(a[0],exist_ok=True); fs=[int(x) for x in a[1].split(',')] if ',' in a[1] or a[1].isdigit() else list(range(*[int(x) for x in a[1].split(':')])); fs=sorted(fs,key=lambda i:([0,4,2,6,1,5,3,7].index(i%8),i)) if len(fs)>40 else fs; main(fs,a[0],int(a[2]) if len(a)>2 else 2)
