import numpy as np
from lion import ss
def Ry(a): # pitch: positive raises +x end
    c,s=np.cos(a),np.sin(a); return np.array([[c,0,-s],[0,1,0],[s,0,c]])
def Rz(a): c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def Rx(a): c,s=np.cos(a),np.sin(a); return np.array([[1.,0,0],[0,c,-s],[0,s,c]])
def frame(d,lat):
    d=d/np.linalg.norm(d); l=lat-d*(lat@d); l/=np.linalg.norm(l); return np.stack([d,l,np.cross(d,l)],1)
def ik2(H,T,l1,l2,pole):
    D=T-H; L=np.linalg.norm(D); m=(l1+l2)*.992
    if L>m: T=H+D*m/L; D=T-H; L=m
    L=max(L,abs(l1-l2)*1.05+1e-3); d=D/np.linalg.norm(D); a=np.clip((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1); p=pole-d*(pole@d); p/=np.linalg.norm(p)
    return H+d*l1*a+p*l1*np.sqrt(1-a*a),T
P_CAT=dict(name='cat',gal=dict(HL=.0,HR=.10,FL=.42,FR=.54,duty=.21),flexP=.50,flexT=.24,bob=.045,amax=.50,lift=(.20,.26),reach=1.28,zf=.05,zh=.05)
P_UNG=dict(name='ung',gal=dict(HL=.0,HR=.13,FL=.36,FR=.52,duty=.20),flexP=.20,flexT=.10,bob=.06,amax=.60,lift=(.30,.26),reach=1.12,zf=.12,zh=.13)
P_POV=dict(P_CAT,lift=(.60,.26),reach=1.5,late=3.4,xw=.30,xg=.34,calm=.85,fold=0.,ext=55,wide=.30)
WALK=dict(HL=.0,FL=.22,HR=.5,FR=.72,duty=.66)
class Rig:
    def __init__(s,A,P):
        s.B={k:(np.array(a,float),np.array(b,float)) for k,(a,b) in A.bones.items()}; s.P=P; s.names=list(s.B); s.L=A.L
        s.rest={k:frame(b-a,np.array([0,1.,0])) for k,(a,b) in s.B.items()}
        s.len={k:np.linalg.norm(b-a) for k,(a,b) in s.B.items()}
    def foot(s,ph,ho,a,duty,lift,reach,front,gallop):
        """returns dx (rel), dz, alpha (metapodial lean), toe pitch"""
        u=(ph-ho)%1.
        if u<duty:
            q=u/duty; return a*(1-2*q),0.,(np.radians(-22+ (52 if gallop else 40)*q**1.4)),0.-np.radians(25)*ss(.75,1,q)*0
        q=(u-duty)/(1-duty); e=q-np.sin(2*np.pi*q)/(2*np.pi)*.75; x=a*(-1+2*e); x+=a*(reach-1)*np.exp(-((q-.82)/.15)**2); z=lift*np.sin(np.pi*np.clip(q,0,1)**(s.P['late'] if (gallop and front and s.P.get('late')) else .85))**1.2
        fold=np.exp(-((q-.38)/.24)**2); al=np.radians(30*(1-q)-22*q+(75 if front else 45)*fold*(1 if gallop else .55)*(s.P.get('fold',1) if front and gallop else 1)); 
        if front and gallop and s.P.get('ext'): al-=np.radians(s.P['ext'])*np.exp(-((q-.82)/.20)**2); return x,z,al,-np.radians(20)*np.exp(-((q-.40)/.27)**2)
        return x,z,al,-np.radians(65)*np.exp(-((q-.40)/.27)**2)
    def pose(s,ph,g=0.,amp=1.,a_walk=.3,a_gal=.5,crouch=0.,hy=0.,hp=0.,neckp=None,tail=(0.,0.),t=0.,bank=0.,lift_mul=1.,leap=0.,jaw=0.,twist=0.):
        """local-space bone matrices dict name->(R,head)"""
        B,P=s.B,s.P; O={}; cat=P['name']=='cat'; fl=np.cos(2*np.pi*(ph-.92))*g*(1-leap)-1.*leap
        bob=P['bob']*np.cos(4*np.pi*(ph-.87))*g+.012*np.cos(4*np.pi*ph)*(1-g)*amp; rock=np.radians(5 if cat else 7)*np.sin(2*np.pi*(ph-.12))*g*(1-leap)+(-.06 if P.get('late') else .30)*leap
        M=B['lumbar'][0]; off=np.array([0,0,bob-crouch-(.05 if cat else .03)*g]); sway=.03*np.sin(2*np.pi*ph)*(1-g)*amp; RB=Rx(bank)@Rz(twist)
        rt=RB@Ry((rock-P['flexT']*fl)*(1-P.get('calm',0)*g*(1-leap)))@Rz(sway); rl=RB@Ry(rock+P['flexP']*.45*fl)@Rz(-sway); rp=RB@Ry(rock+P['flexP']*fl)@Rz(-sway*1.6)
        m=M+off; O['thorax']=(rt,m,M); O['lumbar']=(rl,m,M); X=B['lumbar'][1]; pv=m+rl@(X-M); O['pelvis']=(rp,pv,X)
        tr=lambda k,p: O[k][0]@(p-O[k][2])+O[k][1]
        nb=B['neck'][0]; hb=B['head'][0]; n0=tr('thorax',nb); npz=(neckp if neckp is not None else 0.); rn=Rx(bank*.4)@Rz(hy*.5+twist*.5)@Ry(npz+rock*.25); O['neck']=(rn,n0,nb); h0=n0+rn@(hb-nb); O['head']=(Rz(hy)@Rx(bank*.2)@Ry(hp),h0,hb)
        J={}
        for sd,sg in(('L',1),('R',-1)):
            for fr in(True,False):
                k=('F' if fr else 'H')+sd; q=(lambda n:B[n+'.'+sd])
                nm=('scap','hum','rad','mc','ftoe') if fr else (None,'fem','tib','mt','htoe')
                xw,zw,aw,tw=s.foot(ph,WALK[k],a_walk*amp,WALK['duty'],(.10 if cat else .12)*amp*lift_mul,1.05,fr,False)
                G=P['gal']; xg,zg,ag,tg=s.foot(ph,G[k],min(a_gal,P['amax']),G['duty'],P['lift'][0 if fr else 1]*lift_mul,P['reach'],fr,True)
                dx,dz,al,tp=[u*(1-g)+w*g for u,w in((xw,xg),(zw,zg),(aw,ag),(tw,tg))]
                if fr and s.P.get('late'): al=al-np.radians(30)*(1-g)*(1-leap)
                if amp<1 and g<1: al=al*amp+np.radians(-14)*(1-amp)*(1-g)
                Fr=q(nm[4])[0]; dx=dx+((s.P.get('xw',0)*(1-g)+s.P.get('xg',0)*g) if fr else 0); Fk=np.array([Fr[0]+dx+(-.06 if fr else .06)*g,Fr[1]*(1-(.35 if not P.get('wide') else -P['wide']*fr)*g),Fr[2]+dz]); 
                if leap: 
                    LF=np.array([1.34,.23*sg,1.00]) if fr else np.array([-1.05,.12*sg,.30]); Fk=Fk*(1-leap)+LF*leap; al=al*(1-leap)+(np.radians(-108) if fr else np.radians(70))*leap; tp=tp*(1-leap)+(.45 if fr else -1.2)*leap
                Lm=s.len[nm[3]+'.'+sd]; md=np.array([np.sin(al),0,np.cos(al)])
                H=q(nm[1])[0]
                if fr:
                    sg2=.11*np.clip(dx/.5,-1,1)*(.5+.5*g); H1=tr('thorax',H)+rt@np.array([sg2,0,.10*crouch+.03*(dz==0)*(1-g)-.02*g]); st=tr('thorax',q('scap')[0])+rt@np.array([-sg2*.35,0,.16*crouch*(1.4 if dz==0 else .5)]); O['scap.'+sd]=(frame(H1-st,np.array([0,1.,0]))@s.rest['scap.'+sd].T,st,q('scap')[0])
                else: H1=tr('pelvis',H)
                hock=Fk+md*Lm; pole=np.array([-1.,.10*sg,-.15]) if fr else np.array([1.,.22*sg,.25]); K,hock2=ik2(H1,hock,s.len[nm[1]+'.'+sd],s.len[nm[2]+'.'+sd],pole); Fk=Fk+(hock2-hock)
                lat=np.array([0,1.,0]); rd=B[nm[4]+'.'+sd]; toe=Ry(tp)@(rd[1]-rd[0])
                for n,a,b in((nm[1],H1,K),(nm[2],K,hock2),(nm[3],hock2,Fk),(nm[4],Fk,Fk+toe)):
                    kk=n+'.'+sd; O[kk]=(frame(b-a,lat)@s.rest[kk].T,a,s.B[kk][0])
                J[k]=(Fk,dz<=.004)
        # tail
        base=tr('pelvis',B['t1'][0]); d0=np.arctan2(*(B['t1'][1]-B['t1'][0])[[2,0]]); p=base; lift,wave=tail
        for i in range(1,6):
            a,b=B['t%d'%i]; an=lift*(1.0-.12*i)+wave*.22*np.sin(t*5.-i*.9)+rock*.5-.25*fl*g; yw=wave*.20*np.sin(t*3.1-i*.8)*i*.6; r=Rz(yw)@Ry(-an); O['t%d'%i]=(r,p,a); p=p+r@(b-a)
        s.J=J; return O
    def mats(s,O,names,pos,yaw,sc=1.):
        W=Rz(yaw); M=np.zeros((len(names),12))
        for i,n in enumerate(names):
            R,h,r=O[n]; R2=W@R; M[i,:9]=R2.ravel()*sc; M[i,9:]=W@(h-R@r)*sc+pos
        return M
def skin(M,W,v):
    T=(W@M.astype(np.float32)); return np.stack([T[:,3*i]*v[:,0]+T[:,3*i+1]*v[:,1]+T[:,3*i+2]*v[:,2]+T[:,9+i] for i in range(3)],1)
