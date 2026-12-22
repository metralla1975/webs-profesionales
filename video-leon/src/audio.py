import numpy as np, sys; sys.path.insert(0,'.')
from scipy.signal import butter,sosfilt,fftconvolve,lfilter
from scipy.io import wavfile
import film; from film import FPS,TC,TL,TB,T3,TE; from anim import WALK,P_CAT,P_UNG
SR=48000; N=int((TE)*SR); r=np.random.RandomState(5); T=np.arange(N)/SR; ss=film.ss
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def nz(n): return r.normal(size=n)
def slow(f,seed): q=np.random.RandomState(seed).normal(size=int(TE*f)+4); x=np.arange(len(q))/f; return np.interp(T,x,q)
OUT=np.zeros((N,2))
def add(s,t,g=1.,pan=0.):
    i=int(t*SR); 
    if i<0: s=s[-i:]; i=0
    if i>=N: return
    s=s[:N-i]; a=(pan+1)*np.pi/4; OUT[i:i+len(s),0]+=s*g*np.cos(a)*1.2; OUT[i:i+len(s),1]+=s*g*np.sin(a)*1.2
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)/d)
F=film.sim(); tf=np.array([f['t'] for f in F])
stalk=1-ss(TC-.1,TC+.5,T); chase=ss(TC,TC+.8,T)*(1-ss(TB-.02,TB+.05,T)); calm=ss(T3-.4,T3+1.5,T)
# ambience
for c in(0,1):
    w=lp(nz(N),650)*(.55+.25*slow(.7,c+1))+bp(nz(N),900,2600)*.16*(.6+.5*slow(1.1,c+7)); OUT[:,c]+=w*(.16*stalk+.10*calm+.05)*(1-.8*ss(TB,TB+.05,T)*(1-calm))
    rush=bp(nz(N),250,3800)*(.55+.35*slow(9,c+20)); OUT[:,c]+=rush*.17*chase
    ci=bp(nz(N),4300,5600)*(.5+.5*np.sign(np.sin(2*np.pi*(27+c)*T)))*(.5+.5*np.clip(slow(.6,c+40),-1,1)); cr=np.sin(2*np.pi*(3900+130*c)*T)*(np.sin(2*np.pi*31*T)>0)*(np.sin(2*np.pi*(1.15+.1*c)*T+c)>.2); OUT[:,c]+=(ci*.035+lp(cr,6000)*.006)*(stalk+.8*calm)
def bird(t,f0,pan,g):
    for k in range(3):
        n=int(.13*SR); q=np.arange(n)/SR; add(np.sin(2*np.pi*(f0*q+420*np.sin(2*np.pi*9*q)/(2*np.pi*9)*2))*np.hanning(n),t+k*.21,g,pan)
bird(1.6,2300,-.7,.018); bird(4.0,2700,.6,.013); bird(7.2,2250,-.3,.012); bird(25.3,2450,.7,.014); bird(28.2,2600,-.6,.010)
# breath
def breath(t,d,g,lo=350,hi=1700,ex=True): n=int(d*SR); s=bp(nz(n),lo,hi)*np.sin(np.pi*np.linspace(0,1,n)**(.6 if ex else 1.3))**1.5; s+=lp(nz(n),260)*.4*np.hanning(n); add(s,t,g)
t=.5
while t<9.4: breath(t,.95,.13,280,1100); breath(t+1.2,.8,.09,500,1900,False); t+=2.35-.06*t
ph=np.array([f['pov']['ph'] if 'pov' in f else np.nan for f in F]); g=np.array([f['pov']['g'] if 'pov' in f else np.nan for f in F])
def crossings(ph,ho,gsel):
    q=(ph-ho)%1; return [tf[i]+(1-q[i])/max((q[i+1]-q[i])%1,1e-3)/FPS for i in range(len(q)-1) if q[i]==q[i] and q[i+1]==q[i+1] and q[i]>.5 and q[i+1]<.5 and gsel[i]]
for t0 in crossings(ph,.40,g>.5): breath(t0,.20,.30,300,1500); breath(t0+.21,.16,.16,700,2600,False)
def thud(f,d,noise,dn): n=int(.30*SR); q=np.arange(n)/SR; s=np.sin(2*np.pi*(f*q+f*.8*.02*(1-np.exp(-q/.02))))*np.exp(-q/d)*np.minimum(q/.002,1); return s+bp(nz(n),500,3800)*env(n,.002,dn)*noise
for k in('HL','HR','FL','FR'):
    for t0 in crossings(ph,P_CAT['gal'][k],g>.5): 
        if t0<TL+.02: add(thud(72+r.rand()*14,.055,.22,.05),t0,.42*r.uniform(.8,1.1),.15*(1 if k[1]=='R' else -1))
    for t0 in crossings(ph,WALK[k],(g<.5)&(np.abs(np.array([f['pov']['amp'] if 'pov' in f else 0 for f in F]))>.5)):
        n=int(.42*SR); add(bp(nz(n),1300,6500)*np.hanning(n)**1.3*(.5+.5*lp(np.abs(nz(n)),40)*3),t0-.15,.085,.3*(1 if k[1]=='R' else -1))
# herd + pride hooves
bank=[thud(95+10*i,.040,.55,.025) for i in range(6)]; pb=[thud(66+6*i,.05,.2,.04) for i in range(4)]
ids={}
for i,f in enumerate(F):
    if f['shot']==3: continue
    c=f['cam']
    for a in f['an']:
        d=np.array(a['p'])-np.array(c['p']); y=np.arctan2(d[1],d[0])-c['yaw']; ids.setdefault((a['id'],a['kind']),[]).append((f['t'],a['ph'],a['g'],np.hypot(*d),-np.sin(y)))
for (i,k),v in ids.items():
    v=np.array(v); P=P_CAT if k=='lion' else P_UNG
    for kk in('HL','HR','FL','FR'):
        q=(v[:,1]-P['gal'][kk])%1
        for j in np.nonzero((q[:-1]>.5)&(q[1:]<.5)&(v[:-1,2]>.3))[0]:
            s=(pb if k=='lion' else bank); s=s[r.randint(len(s))]; dist=v[j,3]; add(s,v[j,0]+r.rand()/FPS+dist/340*.6,(.34 if k!='lion' else .25)/(1+dist/6.)*r.uniform(.7,1.2)*3.0/2.2,v[j,4]*.85)
rum=lp(nz(N),75,3); OUT+=(rum*1.5*ss(TC+.3,TC+2,T)*(1-ss(TB-.02,TB+.1,T)))[:,None]
# voices
def voice(d,f0,f1,form,rough,seed):
    n=int(d*SR); q=np.linspace(0,1,n); rr=np.random.RandomState(seed); j=np.interp(q,np.linspace(0,1,int(d*28)+2),rr.normal(size=int(d*28)+2)); f=(f0+(f1-f0)*q)*(1+.06*j); p=np.cumsum(f)/SR; s=2*(p%1)-1; s+=.7*(2*((p*.5)%1)-1); s*=1+rough*np.sin(2*np.pi*np.cumsum(23+6*j)/SR); s+=rr.normal(size=n)*.35; o=sum(bp(s,a*.82,a*1.2)*b for a,b in form); return np.tanh(o*2.2)
def gnu(t,g,pan): n=voice(.24,150,112,[(330,1.),(820,.5),(1500,.15)],.4,int(t*100)); add(n*np.hanning(len(n)),t,g,pan)
for t0,p0,g0 in((2.4,.2,.045),(3.5,-.3,.035),(6.1,.5,.03),(8.8,-.1,.055),(10.4,.3,.10),(10.8,-.4,.10),(11.6,.1,.09),(13.2,-.5,.10),(14.6,.5,.11),(16.8,.6,.10),(18.7,-.4,.12),(20.3,.4,.11)): gnu(t0,g0,p0)
def bark(t,g,pan):
    for k,(a,b,d) in enumerate(((900,1250,.10),(1250,700,.13),(900,1250,.09),(1200,680,.13))): n=voice(d,a*.5,b*.5,[(900,1.),(1700,.7),(2900,.25)],.2,k+int(t*10)); add(n*np.hanning(len(n)),t+k*.15,g,pan)
bark(8.72,.055,.02); bark(9.35,.05,.35); bark(10.35,.09,0.); bark(19.0,.10,-.1)
def snort(t,g,p): n=int(.35*SR); add(bp(nz(n),700,4200)*env(n,.02,.09),t,g,p)
snort(8.55,.10,0.); snort(17.75,.2,0.)
FR=[(210,.9),(480,1.),(920,.55),(1700,.22)]
def growl(t,d,f0,f1,g,pan=0.,rough=.75,sd=1): s=voice(d,f0,f1,FR,rough,sd); n=len(s); q=np.linspace(0,1,n); add(s*np.minimum(q/.12,1)*np.minimum((1-q)/.35,1),t,g,pan)
growl(5.0,.9,42,38,.06,-.5,.9,3); growl(9.75,.7,48,60,.16,0,.9,4); growl(TL-.10,.95,70,118,.62,0,.6,5); growl(TL-.05,.9,52,84,.35,0,.9,6)
ir=nz(int(2.6*SR))*np.exp(-np.arange(int(2.6*SR))/SR/.55); ir=lp(ir,1500); ir/=np.sqrt((ir**2).sum())
def far(t,d,f0,f1,g,pan,sd): 
    s=voice(d,f0,f1,FR,.5,sd); n=len(s); q=np.linspace(0,1,n); s=fftconvolve(lp(s*np.sin(np.pi*q**.7)**.8,900),ir); add(s,t,g,pan)
far(26.2,1.7,92,60,.16,.25,8); far(28.2,.8,80,56,.12,.25,9); far(29.2,.6,76,55,.09,.25,10)
# heartbeat
t=5.2
while t<TC-.05:
    k=ss(5,9.4,t); 
    for o,gg in((0,1.),(.17,.7)): n=int(.25*SR); q=np.arange(n)/SR; add(np.sin(2*np.pi*(46*q+1.1*(1-np.exp(-q/.03))))*np.exp(-q/.07)*np.minimum(q/.004,1),t+o,(.08+.50*k)*gg)
    t+=1.0-.38*k
for o in(.10,.95,1.05+.75): 
    for q0,gg in((0,1.),(.18,.7)): n=int(.25*SR); q=np.arange(n)/SR; add(np.sin(2*np.pi*(44*q+1.1*(1-np.exp(-q/.03))))*np.exp(-q/.08)*np.minimum(q/.004,1),TB+.12+o+q0,.42*gg*(1-.3*o))
# score
def note(f,t0,t1,g,a,rl,br=900):
    n=int((t1-t0)*SR); q=np.arange(n)/SR
    for c,dt in((-.6,-.0035),(.6,.0035),(0,0)): s=sum(np.sin(2*np.pi*f*(1+dt)*h*q+h)/h**1.7*(1+.15*np.sin(2*np.pi*(4.1+c)*q)) for h in range(1,8)); add(lp(s,br)*np.minimum(q/a,1)*np.minimum((t1-t0-q)/rl,1),t0,g,c)
note(36.7,1.0,TC,.045,4,.3,300); note(55,4.0,TC,.028,4,.3,400); note(73.4,7.5,TC,.03,2.2,.05,700); note(77.8,8.3,TC,.028,1.6,.05,900)
n=int(1.6*SR); q=np.linspace(0,1,n); add(bp(nz(n),400,5000)*q**3,TC-1.6,.16)
def drum(t,g,f=58,d=.16,pan=0.): n=int(.8*SR); q=np.arange(n)/SR; add((np.sin(2*np.pi*(f*q+f*.055*(1-np.exp(-q/.035))))*np.exp(-q/d)+bp(nz(n),200,1800)*np.exp(-q/.02)*.30)*np.minimum(q/.0015,1),t,g,pan)
drum(TC,.95,46,.35); bt=60/148.; pat=[1,0,.35,.55,0,.35,.8,.3, 1,0,.35,.55,.3,.45,.8,.6]; i=0; t=TC+bt
while t<TL-.05:
    a=pat[i%16]*(.55+.45*ss(TC,TL,t)); 
    if a>0: drum(t,.50*a,58 if a>.5 else 96,.17 if a>.5 else .08,0 if a>.5 else (.45 if i%2 else -.45))
    i+=1; t+=bt/2
for k,(f,a) in enumerate(((36.7,.075),(73.4,.05),(110,.035))): note(f,TC+.2,TL+.1,a,1.,.05,500+300*k)
for k,f in enumerate((146.8,155.6,174.6,185.0,196.)): note(f,13.5+k*1.6,TL+.1,.012+.003*k,1.2,.05,1400)
drum(TB-.02,1.15,40,.5); add(lp(nz(int(1.4*SR)),420)*env(int(1.4*SR),.004,.28),TB-.02,.7)
for f,a in((73.4,.045),(110,.04),(146.8,.034),(185.,.024),(220,.022),(277.2,.010)): note(f,T3-.3,TE,a,2.6,1.6,1100)
t=T3+.2
while t<TE-1.2: breath(t,1.0,.13*(1-.5*ss(T3,TE,t)),260,1100); breath(t+1.05,.8,.08*(1-.5*ss(T3,TE,t)),500,1900,False); t+=1.75+.12*(t-T3)
# room + master
wet=np.stack([fftconvolve(OUT[:,c],ir)[:N] for c in(1,0)],1); m=hp(OUT.T,28).T+wet*.05; m*=(ss(0,.8,T)*(1-ss(TE-1.3,TE-.05,T)))[:,None]
pk=np.abs(m).max(1); e=np.maximum.reduce([np.roll(pk,-k*240) for k in range(6)]); e=lfilter([1-.9995],[1,-.9995],e)*1.5; m=m/np.maximum(1,e/.42)[:,None]**.6; m*=np.interp(T,[0,TC,TC+.8,TC+2.5,TL-1,TL,TE],[1,1,1,.66,.95,1.,1.])[:,None]; m=np.tanh(m*1.5)*.93; wavfile.write('audio.wav',SR,(m*32000).astype(np.int16))
for a,b in((0,4),(4,8),(8,10),(10,14),(14,21),(21.5,22.2),(22.3,23.3),(24,31)): x=m[int(a*SR):int(b*SR)]; print((a,b),'rms dB',round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1),'pk',np.abs(x).max().round(2))
