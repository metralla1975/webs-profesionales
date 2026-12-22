import numpy as np
from lion import ss
FPS=24; TC=10.0; TL=21.55; TB=22.15; T3=23.4; TE=31.0; NF=int(TE*FPS)
def keys(t,K):
    """smooth piecewise: list of (time,value)"""
    v=K[0][1]
    for (t0,a),(t1,b) in zip(K[:-1],K[1:]):
        if t>=t0: v=a+(b-a)*ss(t0,t1,t)
    return v
def gait(kind,v,ph,dt):
    g=float(ss(2.2,5.5,v)); 
    if kind in('lion','pov','male'): fw=.30+.62*v/1.2; fg=2.05+.022*v; d=.21
    else: fw=.30+.50*v/1.2; fg=1.95+.025*v; d=.20
    f=fw*(1-g)+fg*g; return (ph+f*dt)%1.,g,float(ss(.03,.30,v)),np.clip(v*.66/(2*max(fw,.2)),.05,.36),np.clip(v*d/(2*fg),.1,.62)
def sim():
    r=np.random.RandomState(11); dt=1/FPS; F=[]
    herd=[dict(kind='zebra',id=0,p=np.array([39.5,.6]),yaw=1.9,off=0,lat=0,delay=.32,target=1)]
    init=[('gnu',43,5.5,1.2,9,7),('zebra',46,-3.2,2.6,12,-6),('gnu',41,-6.5,-1.6,6,-7.5),('gnu',50,2.6,.7,16,3.5),('zebra',44.5,9.5,2.2,7.5,10),('gnu',52,-8,3.0,17,-10),('zebra',55,6.5,-2.4,20,7.5),('gnu',48,13.5,1.0,12,15),('gnu',47,-12,1.9,10,-14),('gnu',58,-1.5,2.3,24,-2.5),('zebra',60,-13,1.5,24,-15),('gnu',62,11,-.8,27,12),('gnu',57,18,2.7,19,21)]
    for i,(k,x,y,yw,o,l) in enumerate(init): herd.append(dict(kind=k,id=i+1,p=np.array([x,y],float),yaw=yw,off=o,lat=l,delay=r.uniform(.15,.7),target=0))
    pride=[dict(kind='lion',id=20,s0=(2.0,2.55)),dict(kind='lion',id=21,s0=(1.9,-2.7)),dict(kind='lion',id=22,s0=(7.5,-10.5)),dict(kind='lion',id=23,s0=(6.0,11.5))]
    for h in herd: h.update(ph=r.rand(),v=0.,g0=r.rand()*6)
    for q in pride: q.update(ph=r.rand(),prev=None,yaw=0.)
    P=np.array([3.0,0.]); vy=0.; yaw=0.; ph=.1; lookf=np.array([0.,0.]); tail=0
    for f in range(NF):
        t=f*dt; fr=dict(t=t,an=[],shot=1 if t<TC else 2 if t<TB+.05 else 3)
        if t<TB+.05:
            v=keys(t,[(0,.0),(.6,.0),(1.2,.50),(8.3,.42),(9.0,.03),(TC,.03)]) if t<TC else 15.*(1-np.exp(-(t-TC)/.75))
            tg=herd[0]; d=tg['p']-P; want=np.arctan2(d[1],d[0]); 
            if t>TC: yaw+=np.clip(want-yaw,-.9,.9)*2.2*dt
            P=P+v*dt*np.array([np.cos(yaw),np.sin(yaw)]); ph,g,amp,aw,ag=gait('pov',v,ph,dt); leap=float(ss(TL,TL+.35,t))
            hd=np.array([np.cos(yaw),np.sin(yaw)]); lt=np.array([-hd[1],hd[0]])
            cr=.24*(1-ss(TC,TC+.6,t)); lz=.55*np.sin(np.pi*np.clip((t-TL)/.95,0,1))
            fr['pov']=dict(kind='pov',p=(P[0],P[1]),z=lz,yaw=yaw,ph=ph,g=g,amp=amp,aw=aw,ag=ag,crouch=cr,leap=leap,hy=0,hp=0,neckp=0,tail=(0,0))
            # herd
            gap=keys(t,[(TC,36.),(TC+4.4,8.8),(TC+7.2,6.2),(TL,3.35),(TB,1.9)])
            for h in herd:
                tr=t-TC-h['delay']
                if tr<0:
                    gz=np.sin(t*.35+h['g0']); up=ss(.3,.6,gz) if not h['target'] else ss(8.5,8.9,t); up=max(up,ss(8.9+h['delay']*.8,9.3+h['delay']*.8,t))
                    h['up']=up; vv=0.
                else:
                    rel=h['p']-P; ah=rel@hd; la=rel@lt
                    if h['target']:
                        want_v=v+2.6*(gap-ah); sw=1.6*np.sin((t-TC)*.85)*ss(TC+1,TC+3,t)+ (3.2*ss(17.2,18.2,t)-1.5*ss(19.0,20.4,t)); dir_=.10*np.sin((t-TC)*.9)+.42*np.exp(-((t-17.7)/.42)**2)-.22*np.exp(-((t-19.6)/.5)**2)
                        want_v=np.clip(want_v,8.6*ss(0,1.,tr),16.)
                    else:
                        want_v=np.clip(v+1.2*(h['off']-ah),9.2*ss(0,1.1,tr),16.8); dir_=np.clip((h['lat']-la)*.09,-.35,.35)
                    for o in herd:
                        if o is not h:
                            q=h['p']-o['p']; dd=np.linalg.norm(q)
                            if dd<3.0: dir_+=np.sign(q@lt)*(3.0-dd)*.12; 
                    vv=h['v']+np.clip(want_v-h['v'],-9*dt,15*dt); tgt=yaw+dir_; dy=(tgt-h['yaw']+np.pi)%(2*np.pi)-np.pi; h['yaw']+=np.clip(dy*5,-4.6,4.6)*dt; h['up']=1.
                h['v']=vv; h['p']=h['p']+vv*dt*np.array([np.cos(h['yaw']),np.sin(h['yaw'])]); h['ph'],g2,am,aw2,ag2=gait(h['kind'],vv,h['ph'],dt); z=h['kind']=='zebra'; up=h['up']
                nk=(-1.22 if z else -.95)*(1-up)+(.05 if z else .12)*up; nk=nk*(1-g2)+(-.30 if z else -.32)*g2+.07*g2*np.sin(2*np.pi*(h['ph']-.25)); hp=(-.55 if z else -.35)*(1-up)+(.05 if z else .0)*up; hp=hp*(1-g2)+(.20 if z else .22)*g2; look=(.5*np.sin(h['g0']*3)+(np.arctan2(*(P-h['p'])[::-1])-h['yaw']+np.pi)%(2*np.pi)-np.pi)*up*(1-g2)*.55
                fr['an'].append(dict(kind=h['kind'],id=h['id'],p=tuple(h['p']),z=0.,yaw=h['yaw'],ph=h['ph'],g=g2,amp=am,aw=aw2,ag=ag2,crouch=0.,leap=0.,hy=float(np.clip(look,-1.1,1.1)),hp=hp,neckp=nk,tail=(.15+.75*g2,.5)))
            for q in pride:
                a,l=q['s0']; i=q['id']-20
                if i==0: a=keys(t,[(0,a),(TC,a),(12.6,2.5),(16,3.6),(20,4.3),(22,4.0)]); l=keys(t,[(0,l),(TC,l),(12.6,3.0),(17,4.4),(22,2.6)])
                elif i==1: a=keys(t,[(0,a),(TC,a),(12.5,2.6),(15.6,3.0),(17.6,7.2),(22,5.4)]); l=keys(t,[(0,l),(TC,l),(15.6,-3.1),(17.6,-3.3),(20,-3.2),(22,-2.4)])
                elif i==2: a=keys(t,[(0,a),(TC,a),(14,9),(22,10)]); l=keys(t,[(0,l),(TC,l),(14,-9),(22,-6.5)])
                else: a=keys(t,[(0,a),(TC,a),(14,8.5),(22,9)]); l=keys(t,[(0,l),(TC,l),(14,9.5),(22,7)])
                pos=P+hd*a+lt*l; q['prev']=pos if q['prev'] is None else q['prev']; dv=(pos-q['prev'])/dt; vv=np.linalg.norm(dv); q['prev']=pos
                if vv>1.: dy=(np.arctan2(dv[1],dv[0])-q['yaw']+np.pi)%(2*np.pi)-np.pi; q['yaw']+=np.clip(dy*6,-3,3)*dt
                q['ph'],g2,am,aw2,ag2=gait('lion',vv,q['ph'],dt); c2=.21*(1-ss(TC,TC+.7,t))
                hy=0.; 
                if i==0: hy=-1.75*(ss(4.5,4.95,t)-ss(5.55,5.95,t))
                if i==1: hy=1.70*(ss(6.9,7.3,t)-ss(7.75,8.1,t))
                fr['an'].append(dict(kind='lion',id=q['id'],p=tuple(pos),z=0.,yaw=q['yaw'],ph=q['ph'],g=g2,amp=am,aw=aw2,ag=ag2,crouch=c2,leap=0.,hy=hy,hp=-.03-.05*g2+.04*g2*np.sin(2*np.pi*q['ph']),neckp=-.34*(1-g2)-.22*g2,tail=(.25+.85*g2,.55)))
            # camera
            tv=herd[0]['p']-P; ty=(np.arctan2(tv[1],tv[0])-yaw+np.pi)%(2*np.pi)-np.pi
            ly=keys(t,[(0,0),(3.9,0),(4.5,.80),(5.7,.84),(6.5,-.80),(7.7,-.84),(8.4,0),(12.1,0),(12.55,.62),(13.35,.66),(13.8,0),(15.2,0),(15.65,-.60),(16.4,-.55),(16.9,0),(30,0)])
            lp=keys(t,[(0,.02),(1.1,.02),(1.7,-.93),(2.9,-.95),(3.5,.02),(4.5,-.02),(8.4,.02),(TC,.02),(TC+.6,-.15),(TL,-.16),(TL+.3,-.24),(TB,-.34)])
            if t>TC: ly+=ty*.75
            lookf=lookf+(np.array([ly,lp])-lookf)*min(1,14*dt); cg=g*(1-leap)
            eh=.70+.34*ss(TC,TC+.6,t)+.18*leap; fo=.66-.24*ss(TC,TC+.6,t)+.34*leap+.30*abs(np.sin(lookf[0]))*ss(TC,TC+.6,t); bz=.010*np.sin(4*np.pi*ph)*amp*(1-g)+.006*np.sin(t*2.2)*(1-g)+.060*cg*np.cos(2*np.pi*(ph-.42)); pt=lookf[1]+.004*np.sin(t*2.2+1)*(1-g)+.040*cg*np.sin(2*np.pi*(ph-.30)); rl=.010*np.sin(2*np.pi*ph)*(1-g)*amp+.026*cg*np.sin(2*np.pi*(ph-.1))+.10*leap*np.sin((t-TL)*4)
            rl-=.05*np.clip(yaw-F[-1]['pov']['yaw'] if F and 'pov' in F[-1] else 0,-.1,.1)*FPS*.5
            C=P+hd*fo; foc=keys(t,[(0,34),(1.1,34),(1.75,.62),(2.95,.62),(3.6,34),(4.0,34),(4.6,3.0),(5.8,3.0),(6.5,3.0),(7.8,3.0),(8.4,30),(TC+1,30)]); lens=keys(t,[(0,27),(9.4,29),(TC,28),(TC+.7,17.5),(40,17.5)]); fst=keys(t,[(0,2.8),(1.1,2.8),(1.7,6.5),(2.95,6.5),(3.6,2.8),(TC,2.8),(TC+.6,11),(40,11)])
            fr['cam']=dict(p=(C[0]+lt[0]*.012*np.sin(2*np.pi*ph)*amp,C[1]),z=eh+bz+lz*1.15,yaw=yaw+lookf[0],pitch=pt,roll=rl,lens=lens,focus=foc,fstop=fst)
        else:
            u=t-T3; base=np.array([120.,-14.]); a0=np.radians(12.); hd=np.array([np.cos(a0),np.sin(a0)]); lt=np.array([-hd[1],hd[0]])
            def put(kind,i,a,l,yw,v,**k):
                pos=base+hd*a+lt*l; dr=np.array([np.cos(yw),np.sin(yw)]); pos=pos+dr*v*u; frq=.30+.62*v/1.2; fr['an'].append(dict(dict(kind=kind,id=i,p=tuple(pos),z=0.,yaw=yw,ph=(i*.37+frq*u)%1.,g=0.,amp=float(ss(.03,.3,v)),aw=np.clip(v*.66/(2*frq),.05,.36),ag=.3,crouch=0.,leap=0.,hy=0.,hp=-.02,neckp=-.12,tail=(.10,.5)),**k))
            put('male',30,5.3,1.55,a0-1.45,0.,hy=.10-1.55*ss(2.2,3.3,u),hp=.05-.02*np.sin(u*2),neckp=.10)
            put('lion',31,4.0,-4.4,a0+1.75,.62,hy=.35*ss(2.6,3.6,u),hp=-.05,neckp=-.16); put('lion',32,8.6,3.9,a0-1.2,.42,neckp=-.2); put('lion',33,11.5,-2.2,a0+.5,.0,hy=.5*np.sin(u*.6),neckp=.12); put('lion',34,14.5,6.5,a0-1.9,.5)
            for j,(a,l) in enumerate([(120,-60),(128,-52),(135,-66),(140,-45),(150,-58),(118,-75)]): put(('gnu','zebra')[j%2],40+j,a,l,2.8+.3*j,0.,neckp=-.9)
            ly=.04*np.sin(u*.5)+keys(u,[(0,.10),(1.0,.10),(2.4,.02),(8,-.03)]); fr['cam']=dict(p=tuple(base),z=.92+.012*np.sin(u*1.9),yaw=a0+ly,pitch=.035+.006*np.sin(u*1.9+.6),roll=.012*np.sin(u*.7),lens=30,focus=5.4,fstop=2.0)
        F.append(fr)
    return F
if __name__=='__main__':
    F=sim()
    for t in(0,5,9.9,11,12,13,14,16,18,20,21.5,22.1):
        f=F[int(t*FPS)]; P=np.array(f['pov']['p']); tg=np.array(f['an'][0]['p'])-P; print(t,'pov',P.round(1),'yaw',round(f['pov']['yaw'],2),'tgt dist',np.linalg.norm(tg).round(1),'g',round(f['pov']['g'],2),'herd',[tuple((np.array(a['p'])-P).round(0).astype(int)) for a in f['an'][1:8]])
