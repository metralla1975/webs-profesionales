import bpy,numpy as np,time
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh_obj(name,v,f,col=None,mat=None):
    me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',np.asarray(v,np.float32).ravel())
    f=np.asarray(f); k=f.shape[1]; me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype=np.int32)); 
    me.update(calc_edges=True); me.shade_smooth()
    if col is not None:
        a=me.attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[col,np.ones(len(col))].astype(np.float32).ravel())
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def curves_obj(name,P,rad,col,mat):
    """P: (n,k,3)"""
    n,k,_=P.shape; cu=bpy.data.hair_curves.new(name); cu.add_curves([k]*n)
    cu.attributes['position'].data.foreach_set('vector',P.astype(np.float32).ravel())
    r=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT'); r.data.foreach_set('value',rad.astype(np.float32).ravel())
    a=cu.attributes.new('Col','FLOAT_COLOR','CURVE'); a.data.foreach_set('color',np.c_[col,np.ones(n)].astype(np.float32).ravel())
    o=bpy.data.objects.new(name,cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(mat); return o
def nodes(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); return m,nt
def link(nt,a,ai,b,bi): nt.links.new(a.outputs[ai],b.inputs[bi])
def attr_mat(name,rough=.8,transl=0.,spec=.2,mult=1.):
    m,nt=nodes(name); N=nt.nodes; o=N.new('ShaderNodeOutputMaterial'); a=N.new('ShaderNodeAttribute'); a.attribute_name='Col'
    p=N.new('ShaderNodeBsdfPrincipled'); p.inputs['Roughness'].default_value=rough; p.inputs['Specular IOR Level'].default_value=spec
    link(nt,a,'Color',p,'Base Color')
    if transl:
        t=N.new('ShaderNodeBsdfTranslucent'); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=transl
        link(nt,a,'Color',t,'Color'); link(nt,p,0,mx,1); link(nt,t,0,mx,2); link(nt,mx,0,o,0)
    else: link(nt,p,0,o,0)
    return m
def solid(name,c,rough=.5,spec=.5,em=0):
    m,nt=nodes(name); o=nt.nodes.new('ShaderNodeOutputMaterial'); p=nt.nodes.new('ShaderNodeBsdfPrincipled'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=rough; p.inputs['Specular IOR Level'].default_value=spec
    link(nt,p,0,o,0); return m
def world(hdr,sun_az,strength=1.,img_sun_az=-38.):
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; nt=w.node_tree; N=nt.nodes
    e=N.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(hdr); mp=N.new('ShaderNodeMapping'); tc=N.new('ShaderNodeTexCoord')
    mp.inputs['Rotation'].default_value=(0,0,-np.radians(sun_az-img_sun_az)); link(nt,tc,'Generated',mp,0); link(nt,mp,0,e,0); link(nt,e,0,N['Background'],0); N['Background'].inputs[1].default_value=strength
def sun(az,el,energy,col,ang=1.5):
    from mathutils import Vector
    l=bpy.data.lights.new('sun','SUN'); l.energy=energy; l.color=col; l.angle=np.radians(ang); o=bpy.data.objects.new('sun',l); bpy.context.scene.collection.objects.link(o)
    a,e=np.radians([az,el]); d=Vector((np.cos(a)*np.cos(e),np.sin(a)*np.cos(e),np.sin(e))); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def camera(loc,tgt,lens=50):
    from mathutils import Vector
    s=bpy.context.scene; c=bpy.data.cameras.new('cam'); c.lens=lens; o=bpy.data.objects.new('cam',c); s.collection.objects.link(o); s.camera=o; aim(o,loc,tgt); return o
def aim(o,loc,tgt):
    from mathutils import Vector
    o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def cyc(w,h,spp,denoise=True,bounces=3):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=spp; c.use_denoising=denoise; c.max_bounces=bounces; c.diffuse_bounces=min(2,bounces); c.glossy_bounces=1; c.transmission_bounces=2; c.transparent_max_bounces=4; c.use_adaptive_sampling=False; c.caustics_reflective=c.caustics_refractive=False
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=100; s.view_settings.view_transform='AgX'
def render(path):
    bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
