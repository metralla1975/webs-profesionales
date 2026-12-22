import numpy as np
from sdf import *
from lion import ss,noise
def build(kind):
    A=Animal(); Z=kind=='zebra'; e=A.el;c=A.rc; A.kind=kind
    if Z:
        w,bk,cr,tb=(.50,0,1.16),(0,0,1.10),(-.55,0,1.14),(-.86,0,1.08); nb,hb,no=(.56,0,1.10),(1.00,0,1.50),(1.38,0,1.20)
        F=[(.42,.12,1.14),(.66,.16,.86),(.46,.17,.73),(.50,.15,.42),(.50,.15,.12),(.56,.15,.02)]; H=[(-.58,.13,1.02),(-.42,.19,.74),(-.80,.16,.50),(-.75,.16,.13),(-.69,.16,.02)]
    else:
        w,bk,cr,tb=(.45,0,1.20),(0,0,1.08),(-.55,0,1.03),(-.80,0,.98); nb,hb,no=(.56,0,1.08),(1.00,0,1.25),(1.30,0,.86)
        F=[(.40,.12,1.16),(.64,.16,.86),(.44,.16,.72),(.48,.14,.40),(.48,.14,.11),(.53,.14,.02)]; H=[(-.56,.12,.95),(-.42,.16,.70),(-.76,.14,.47),(-.71,.14,.12),(-.66,.14,.02)]
    for n,a,b in(('pelvis',cr,tb),('lumbar',bk,cr),('thorax',w,bk),('neck',nb,hb),('head',hb,no)): A.bone(n,a,b)
    tl=[tb,(tb[0]-.09,0,tb[2]-.12),(tb[0]-.13,0,tb[2]-.28),(tb[0]-.14,0,tb[2]-.44),(tb[0]-.13,0,tb[2]-.58),(tb[0]-.12,0,tb[2]-.70)]
    for i in range(5): A.bone('t%d'%(i+1),tl[i],tl[i+1]); c('t%d'%(i+1),tl[i],tl[i+1],.034-.004*i,.030-.004*i,k=.03)
    A.L={}
    for n,(a,b) in zip(['scap','hum','rad','mc','ftoe','fem','tib','mt','htoe'],[F[0:2],F[1:3],F[2:4],F[3:5],F[4:6],H[0:2],H[1:3],H[2:4],H[3:5]]):
        A.L[n]=[a,b]; A.bone(n+'.L',a,b); A.bone(n+'.R',(a[0],-a[1],a[2]),(b[0],-b[1],b[2]))
    if Z:
        e('thorax',(.22,0,.92),(.52,.25,.30),k=.1);e('thorax',(.58,0,.92),(.20,.17,.24),k=.1);c('thorax',(.46,0,1.17),(0,0,1.10),.075,.09,k=.1)
        e('lumbar',(-.22,0,.90),(.48,.26,.27),k=.12);c('lumbar',(0,0,1.09),(-.5,0,1.12),.09,.10,k=.1)
        e('pelvis',(-.60,0,1.0),(.28,.21,.23),k=.1);c('pelvis',(-.55,.08,1.09),(-.80,.06,1.0),.12,.11,k=.1,side=1)
        c('neck',(.50,0,1.04),(1.00,0,1.45),.23,.125,.52,k=.12); c('neck',(.60,0,1.0),(1.02,0,1.36),.14,.09,.62,k=.1)
        c('head',(1.0,0,1.48),(1.34,0,1.235),.112,.066,.78,k=.05); e('head',(1.07,.03,1.37),(.12,.055,.10),euler(0,38,0),k=.05,side=1); e('head',(1.365,0,1.205),(.072,.058,.064),k=.04)
        e('head',(.955,.075,1.665),(.026,.034,.095),euler(-14,-8,30),k=.02,side=1); A.sub((.978,.08,1.672),(.014,.022,.075),euler(-14,-8,30),k=.012)
        A.eyes=[((1.105,.082,1.445),.021)]; th=(.17,.09,.62)
    else:
        e('thorax',(.24,0,.93),(.50,.235,.31),k=.1);e('thorax',(.56,0,.94),(.20,.17,.24),k=.1);c('thorax',(.42,0,1.21),(0,0,1.06),.10,.085,k=.12)
        e('lumbar',(-.22,0,.88),(.46,.215,.235),k=.12);c('lumbar',(0,0,1.05),(-.5,0,1.0),.085,.09,k=.1)
        e('pelvis',(-.58,0,.93),(.25,.175,.19),k=.1);c('pelvis',(-.53,.07,1.0),(-.75,.05,.92),.10,.09,k=.1,side=1)
        c('neck',(.48,0,1.05),(.99,0,1.20),.22,.135,.60,k=.12)
        c('head',(1.0,0,1.23),(1.255,0,.90),.105,.072,.85,k=.05); e('head',(1.275,0,.865),(.072,.070,.062),euler(0,40,0),k=.04); e('head',(1.03,.03,1.14),(.09,.055,.11),k=.05,side=1)
        e('head',(.945,.135,1.27),(.028,.085,.032),euler(20,0,-18),k=.02,side=1)
        h=[(1.02,.02,1.325),(1.05,.16,1.315),(1.06,.27,1.36),(1.04,.305,1.47),(1.02,.25,1.57)]; rr=[.055,.042,.032,.022,.007]
        for i in range(4): c('head',h[i],h[i+1],rr[i],rr[i+1],k=.015,side=1)
        A.eyes=[((1.075,.088,1.165),.020)]; th=(.145,.075,.60)
    lr=1.0 if Z else .85
    c('scap',F[0],F[1],.10,.13,.55,k=.08,side=1); c('hum',F[1],F[2],.115,.075,.7,k=.08,side=1); c('rad',F[2],F[3],.082*lr,.043*lr,.85,k=.04,side=1); e('rad',F[3],(.047*lr,.044*lr,.055),k=.03,side=1)
    c('mc',F[3],F[4],.034*lr,.030*lr,k=.03,side=1); e('mc',F[4],(.038*lr,.036*lr,.042),k=.03,side=1)
    c('fem',H[0],H[1],*th,k=.08,side=1); c('fem',(H[0][0]-.16,.11,H[0][2]-.03),(H[1][0]-.10,.16,H[1][2]-.02),.115*lr,.07,.62,k=.08,side=1)
    c('tib',H[1],H[2],.09*lr,.042*lr,.75,k=.05,side=1); e('mt',H[2],(.046*lr,.040*lr,.055),k=.03,side=1); c('mt',H[2],H[3],.036*lr,.031*lr,k=.03,side=1); e('mt',H[3],(.038*lr,.036*lr,.042),k=.03,side=1)
    for q,n in((F,'ftoe'),(H,'htoe')): c(n,q[-2],(q[-1][0]-.012,q[-1][1],.055),.031*lr,.038*lr,k=.03,side=1); c(n,(q[-1][0]-.01,q[-1][1],.055),(q[-1][0]+.008,q[-1][1],.028),.042*lr,.050*lr,k=.015,side=1)
    A.subs+=[]; return A
def colors(A,v,n,seed=0):
    x,y,z=v.T; ay=np.abs(y); r=np.random.RandomState(seed); 
    blk=np.array([.014,.011,.010]); C=None
    def mix(c,w): nonlocal C; w=np.clip(w,0,1)[:,None]; C=C*(1-w)+c*w
    if A.kind=='zebra':
        px,pz=-.12,.66; R=.55
        th=np.arctan2(-(x-px),np.maximum(z-pz,1e-3)); ph=np.where(x>px,x-px,-R*th); low=z<pz; ph=np.where((x<px)&low,-R*np.pi/2-(pz-z)*1.0,ph)
        nk=ss(.45,.70,x)*ss(1.0,1.12,z); s=(x-.56)*.73+(z-1.10)*.68; ph=ph*(1-nk)+(.68+s*.95)*nk
        fl=ss(.78,.66,z)*ss(.2,.3,x); ph=ph*(1-fl)+(z*.95+.05)*fl
        hd=ss(1.0,1.08,x)*ss(1.5,1.42,z); lam=np.where(low,.075,.115)*(1-hd)+.055*hd; lam=np.where(nk*(1-hd)>.5,.095,lam); lam=np.where(fl>.5,.068,lam)
        w=np.sin(2*np.pi*ph/lam+1.1*noise(v+seed*3.1,7,seed)+.35*noise(v,22,seed+5)); st=ss(-.12,.22,w+ .15)
        wh=np.array([.62,.56,.47]); C=wh*(1-st[:,None])+blk*st[:,None]; mix(wh,ss(-.5,-.85,n[:,2])*(z<.8)*(z>.55)*.9); mix(blk,ss(1.27,1.33,x)); mix(blk,ss(.075,.06,z)); mix(np.array([.30,.24,.17]),ss(.3,1,n[:,2])*.18)
        mix(blk,(z>1.70)*.8)
        mix(np.array([.30,.22,.15]),ss(.55,.2,z)*.15)
    else:
        base=np.array([.105,.085,.072])*r.uniform(.8,1.25); C=np.tile(base,(len(v),1)); mix(np.array([.19,.155,.12]),ss(.2,.9,n[:,2])*.45); 
        st=ss(.1,.5,np.sin(2*np.pi*(x-.12*z)/.085+1.2*noise(v,6,3)))*ss(-.05,.25,x)*ss(.98,.85,x)*ss(.72,.85,z); mix(blk*1.5,st*.75)
        mix(blk,ss(1.02,1.12,x+.4*(1.25-z))*.9); mix(np.array([.19,.13,.08]),ss(.70,.55,z)*.55); mix(np.array([.085,.075,.065]),(z>1.30)*(x>.99)); mix(blk,(z>1.44)*.8); mix(blk,ss(.075,.06,z))
    mix(blk,ss(.75*.0+.0,-.02,x-(A.bones['pelvis'][1][0]-.10))*(ay<.05)*(z<.72)*.8)
    C=C*(1+.10*noise(v,15,1)+.08*noise(v,40,2))[:,None]; return np.clip(C,0,1).astype(np.float32)
def strands(A,seed=0):
    """mane, beard, tail tuft in rest pose; returns P(N,4,3), bonename list, colour, radius"""
    r=np.random.RandomState(seed); Z=A.kind=='zebra'; out=[]
    def add(n,p,d,L,bone,col,sag=0.,w=.0022):
        d=d+r.normal(size=(n,3))*.13; d/=np.linalg.norm(d,axis=1,keepdims=True); L=L*r.uniform(.7,1.2,n)
        t=np.linspace(0,1,4)[None,:,None]; P=p[:,None]+d[:,None]*L[:,None,None]*t; P[:,:,2]-=sag*L[:,None]*np.linspace(0,1,4)[None]**2
        out.append((P,[bone]*n,col,np.tile(np.array([w,w,w*.8,w*.3]),(n,1))))
    blk=np.array([.016,.013,.011])
    if Z:
        n=5000; u=r.rand(n); p=np.c_[.50+u*.46,r.normal(size=n)*.012,1.235+u*.385+.02*np.sin(u*3)]; w=np.sin(2*np.pi*((p[:,0]-.56)*.73+(p[:,2]-1.1)*.68)/.10+1); col=np.where((w>-.1)[:,None],blk,np.array([.55,.48,.38]))
        add(n,p,np.tile([-.45,0,.75],(n,1)),np.full(n,.11),'neck',col); m=700; add(m,np.c_[.97+r.rand(m)*.05,r.normal(size=m)*.02,1.60-r.rand(m)*.02],np.tile([.35,0,.8],(m,1)),np.full(m,.08),'head',np.tile(blk,(m,1)))
    else:
        n=5000; u=r.rand(n); p=np.c_[.42+u*.55,r.normal(size=n)*.02,1.295+u*.03]; add(n,p,np.c_[np.full(n,-.35),np.sign(r.normal(size=n))*.5,np.full(n,.55)],np.full(n,.20),'neck',np.tile(blk,(n,1)),sag=1.1)
        m=4000; u=r.rand(m); p=np.c_[.62+u*.50,r.normal(size=m)*.03,.90+u*.16]; add(m,p,np.tile([-.1,0,-1.],(m,1)),np.full(m,.22),'neck',np.tile(np.array([.055,.045,.036]),(m,1)))
        k=1200; u=r.rand(k); add(k,np.c_[1.12+u*.13,r.normal(size=k)*.03,1.13-u*.18],np.tile([.55,0,.1],(k,1)),np.full(k,.05),'head',np.tile(blk,(k,1)))
    tb=A.bones['t4'][0]; m=2600; u=r.rand(m); p=tb+np.array([.02,0,-.26])*u[:,None]+r.normal(size=(m,3))*.015; add(m,p,np.tile([.0,0,-1.],(m,1)),np.full(m,.30),'t5',np.tile(blk,(m,1)),w=.0026)
    return np.concatenate([o[0] for o in out]).astype(np.float32),sum([o[1] for o in out],[]),np.concatenate([o[2] for o in out]),np.concatenate([o[3] for o in out])
