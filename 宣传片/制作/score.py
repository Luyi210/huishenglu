"""风起，出发！ • Original music and sound design for 云端邮差 (40s / 120 BPM)
Run python3 score.py with numpy and scipy. Everything is synthesized here.
The melody, syncopated synths and drums follow a 20-bar score in G; action
cues use absolute picture time, independent of the musical grid.
"""
import os
from pathlib import Path
import numpy as np
from scipy import signal, ndimage
from scipy.io.wavfile import write

SR = 48000
N = 40 * SR
rng = np.random.default_rng(120619)
rnd = rng.uniform
sin, exp, tau = np.sin, np.exp, 2*np.pi
def time(d): return np.arange(round(SR*d),dtype=np.float64)/SR
def note(n): return 440*2**((n-69)/12)
def step(t): return .5-.5*np.cos(np.pi*np.clip(t,0,1))
def sh(t,*points): return np.interp(t,*zip(*points))
def osc(freq): return tau/SR*np.cumsum(freq)
def env(t,a,g,r): return step(t/a)*exp(-np.maximum(0,t-g)/r)*step((t[-1]-t)/.012)
def filt(x,hz,typ='low',k=2):
    return signal.sosfilt(signal.butter(k,hz,fs=SR,btype=typ,output='sos'),x,axis=0)
def hiss(t,lo,hi):
    return filt(rng.standard_normal(len(t)),[lo,hi],'band')
lead,bg,arp,low,kit,fx,room,taps=[np.zeros((N,2)) for _ in range(8)]
def add(bus,at,x,amp,pan=0,air=.1,echo=0):
    i=round(at*SR)
    x=x[max(0,-i):N-i]
    i=max(0,i)
    sl=slice(i,i+len(x))
    y=x[:,None]*(amp*np.sqrt([1-pan,1+pan]))
    bus[sl]+=y
    if air:room[sl]+=y*air
    if echo:taps[sl]+=y*echo

# Soft-edged pulse lead with an accelerating scoop, subtle vibrato and
# narrow, detuned triangle doubles. Band-limit the pulse before filtering.
def voice(at,n,gate,vel,port=0,bright=1):
    t=time(gate+.23)
    f=note(n)
    hz=f*2**((port*exp(-t/.024)+.122*sin(tau*5.45*t)*step((t-.065)/.12))/12)
    a=osc(hz)
    y=.87*sin(a)
    for h in range(2,min(13,int(9600/f))):
        y+=.77*(bright**.7)*sin(np.pi*h*(.35+.035*sin(t*9)))/h*sin(h*a+.18)*(.63+.37*exp(-t/.12))
    y+=.15*sin(a*1.997+.49)*exp(-t/.088)
    y*=env(t,.006,gate,.045)*(.71+.29*exp(-t/.039))
    y=filt(y,3750)
    add(lead,at,y,vel*.19,-.025,.3,.155)
    for p in [-1,1]:
        y=sin(a*(1+p*.0053)+p*.4)+.12*sin(2*a*(1+p*.004))
        add(lead,at+.01,y*env(t,.013,gate,.058),vel*.043,.68*p,.31,.07)
    if bright>.86:
        z=sin(a*.5)+.38*sin(a*1.5)*exp(-t/.16)
        add(lead,at+.004,z*env(t,.005,gate,.028),.048*vel,0,.15)
def bell(at,n,level,pan=0,tail=.35):
    t=time(tail*5)
    p=tau*note(n)*t
    r=sin(p+.75*sin(2*p)*exp(-t/.029))*exp(-t/tail)
    r+=.22*sin(p*2.003)*exp(-t/.108)+.073*sin(p*3.963)*exp(-t/.035)
    add(arp,at,r*env(t,.0025,t[-1],.03),level,pan,.42,.19)
def pluck(at,n,level,pan,d=.136):
    t=time(d*4.2)
    p=tau*note(n)*(t+.00013*(1-exp(-t/.016)))
    y=sin(p)+.3*sin(2*p)*exp(-t/.05)+.20*sin(3*p)*exp(-t/.085)
    y+=.16*sin(4*p)*exp(-t/.018)
    y+=.11*hiss(t,1240,5500)*exp(-t/.009)
    y*=env(t,.003,d,.058)*exp(-t/d)
    add(arp,at,filt(y,4100),level,pan,.35,.18)
# PWM cloud synth. Plucked, pitched saw layers have separate envelopes for
# the body, the pick and a drifting stereo sheen.
def cloud(at,ns,d,gain,pad=False):
    t=time(d+.31)
    for k,n in enumerate(ns):
        pan=(-1 if k%2==0 else 1)*(.37+.055*k)
        for s in [1,-1]:
            f=note(n)
            p=tau*f*(t*(1+s*rnd(.0017,.0063))+.000145*sin(4*t+rnd(-3,3)))+rnd(-1.5,1.5)
            y=sin(p)
            for h,lev in [(2,.44),(3,.29),(4,.19),(5,.16),(6,.085),(7,.096),(8,.052)]:
                y+=lev*sin(h*p)*(.23+.77*exp(-t*(1 if pad else 3.7)*(h*.55)))
            z=env(t,.14 if pad else .005,d,.116 if pad else .045)*(.42+.58*exp(-t/(1.4 if pad else .154)))
            add(bg,at+rnd(0,.004),y*z,gain*(.81 if k==len(ns)-1 else 1),pan*s,.34,.04)
def bass(at,n,gate,level,slide=0):
    t=time(gate+.17)
    p=osc(note(n)*2**((.61*exp(-t/.018)+slide*exp(-t/.031))/12))
    y=sin(p)+.33*sin(2*p-.25)+.193*sin(3*p)*exp(-t/.16)
    y+=.22*sin(4*p-.17)*exp(-t/.061)+.081*sin(6*p)*exp(-t/.031)
    add(low,at,np.tanh(y*1.32)*env(t,.005,gate,.035),level,0,0)

# Dance drums with noise chips, clap layers and a tuned low drum.
hits=[]
def kick(at,level=1):
    hits.append((at,level))
    t=time(.40)
    p=osc(50.1 + 85*exp(-t/.031) + 196*exp(-t/.005))
    y=sin(p)*exp(-t/.118)*step((.36-t)/.125)
    y+=.17*hiss(t,950,4200)*exp(-t/.009)
    add(kit,at,np.tanh(y*1.9)*step(t/.0012),.485*level,0,.013)
def snare(at,level=1):
    t=time(.31)
    p=osc(194+143*exp(-t/.009))
    tone=sin(p)*exp(-t/.055)+.32*sin(1.85*p)*exp(-t/.022)
    add(kit,at,tone*step(t/.0015),.23*level,0,.21)
    add(kit,at,hiss(t,650,7700)*exp(-t/.069)*step(t/.0011),.225*level,.03,.25)
    for i,pan in enumerate([-.56,.42,-.48,.23,.54]):
        y=hiss(t,910,5600)*exp(-t/(.034 if i==4 else .013))*step(t/.001)
        add(kit,at-.008+.0095*i,y,.16*level,pan,.35)
def hat(at,level=1,pan=.32,open=False):
    t=time(.34 if open else .135)
    y=hiss(t,5600,13800)
    s=sum(sin(tau*f*t) for f in (4237,5320,6733,8890))*.054
    z=(y+s)*exp(-t/(.085 if open else .024))*step(t/.002)
    add(kit,at,z,.076*level,pan,.15)
def zap(at,n,v,pan=0):
    t=time(.145)
    z=sin(tau*note(n)*t)+.47*sin(tau*note(n)*t*2.15)+.27*hiss(t,1400,5000)
    add(kit,at,z*exp(-t/.017)*step(t/.001),.096*v,pan,.28)
def wash(at,length,level=1,reverse=False):
    t=time(length)
    z=step(t/.04)*exp(-t/(length*.27))*step((length-t)/.13)
    for p in [-.7,.7]:
        x=(hiss(t,3300,13400)+hiss(t,1700,6700)*.46)*z
        add(kit,at,x[::-1] if reverse else x,.058*level,p,.19)

# Score. Each row below is a two-second bar, except the tonic release.
C=(36,[55,60,64,71])        # Cmaj7
D=(38,[57,62,66,69])        # D
E=(40,[55,59,64,67])        # Em
G=(31,[55,59,62,69])        # Gadd9
B=(35,[54,59,63,69])        # B7
Bm=(35,[54,59,62,69])
A=(33,[55,60,64,69])
chords=[G,D,C,D,G,E,C,D,E,B,C,D,Bm,E,A,D,G,D,G]
# onsets and holds measured in sixteenths. Small gaps leave the pulse articulation.
mel=[
 [(1,67,2),(4,71,1.5),(6,74,3),(11,71,1.3),(13,74,2)],
 [(0,76,4),(5,74,1.5),(7,69,3),(11,66,1.5),(13,69,1),(14,71,1)],
 [(0,76,4),(5,74,1.6),(7,72,3),(11,71,1.5),(13,67,2.2)],
 [(0,69,2.6),(3,74,4),(8,69,1.6),(10,71,1.6),(12,74,2.8)],
 [(0,79,3.2),(4,78,1.55),(6,74,4),(11,71,1.5),(13,69,2)],
 [(0,67,3),(4,71,2),(7,64,4),(12,67,1.5),(14,71,1.5)],
 [(0,72,2.7),(3,76,2),(6,79,3.3),(10,76,1.5),(12,74,1.6),(14,72,1.5)],
 [(0,74,4),(5,71,1.6),(7,69,3),(11,66,1.4),(13,67,1.1),(14.5,69,1.2)],
 [(0,71,2.1),(3,74,1.5),(5,76,5),(11,79,2),(13,78,1.5)],
 [(0,75,2.2)],
 [(0,76,3.2),(4,79,1.5),(6,83,3.5),(10,79,1.4),(12,76,1.6),(14,72,1.6)],
 [(0,74,2),(3,78,2),(6,81,3.6),(10,78,1.5),(12,76,1.5),(14,74,1.5)],
 [(0,71,3),(4,66,1.4),(6,69,3.4),(10,71,1.6),(12,74,1.6),(14,78,1.5)],
 [(0,76,4),(5,74,1.6),(7,71,4),(12,67,1.5),(14,64,1.5)],
 [(0,69,3),(4,72,1.5),(7,76,3),(10,79,2),(13,76,2)],
 [(0,78,4),(4,74,3.2)],
 [(0,79,2.6),(3,74,2.6),(6,71,1.2),(12,74,1.5),(14,79,1.5)],
 [(0,81,3),(3,78,2),(6,74,3.6),(10,71,1.6),(12,69,1.6),(14,74,1.6)],
 [(0,79,7),(8,74,1.5),(10,76,1.5),(12,79,6)]
]
for i,((root,ns),phrase) in enumerate(zip(chords,mel)):
    a=2*i
    for j,(b,n,d) in enumerate(phrase):
        at=a+.125*b
        vol=(1 if j==0 else .91 if d>=2.55 else .79)*(1 if 2<=i<18 else .88)
        if i in (12,13):vol*=.86
        if i==15:vol*=.8
        if i<2:
            pluck(at,n,.19,-.2,.224)
            bell(at+.005,n+12,.07,.26,.22)
            voice(at,n,d*.119,vol*.47,-.8 if j==0 else 0,.65)
        else:
            voice(at,n,d*.117,vol,-1.75 if j==0 and i!=18 else -.3,.78 if i in [12,13] else 1)
            if i in (2,3,6,7,10,11,16,17,18) and (j==0 or d>2.6):
                bell(at+.01,n+(12 if n<80 else 0),.029,.21,.238)
    if i==9:
        cloud(a,ns,.23,.032)
        bass(a,root,.26,.224)
        kick(a,.85)
        continue
    if i==18:
        cloud(a,ns+[74],2.83,.029,True)
        cloud(a,[55,59,62,67],1.35,.036)
        bass(a,root,2.33,.231)
        kick(a,.97)
        for j,n in enumerate([55,59,62,67,71,74,79,83,86,91]):
            bell(a+.123*j,n,.084-.0047*j,-.55+j*.116,.448)
        continue
    drop=i in [0,1,8,12,15]
    level=[.6,.8,1,1,1,.97,1,1,.82,.4,1,1,.68,.92,.98,.81,.98,1][i]
    cloud(a,ns,1.94,.017*level,True)
    stabs=([0,6,12] if drop else ([0,3,6,10,14] if i%2==0 else [0,3,6,11,14]))
    for k,b in enumerate(stabs):
        if i in (15,17) and b>=11:continue
        cloud(a+b*.125,ns,.18 if b!=0 else .271,.038*level*(1 if b in [0,6,11] else .77))
    if i in (0,1,12,15): line=[(0,root,5),(6,root+12,1.5),(8,root,4),(13,root+7,1.5)]
    else: line=[(0,root,2.5),(3,root+12,1.9),(6,root+7,1.65),(8,root,2.55),(11,root,1.5),(14,root+12,1.6)]
    for b,n,d in line:
        bass(a+b*.125,n,d*.121,level*(.285 if n==root else .222),-2 if b==14 else 0)
    for j,k in enumerate([0,2,1,3,2,0,3,2,1,2,0,1,3,2,1,2]):
        if (drop and j%2==0) or (i in (15,17) and j>=8) or (i==0 and j<=3):continue
        pluck(a+.125*j,ns[k]+(12 if j%4 in (1,2) else 0),.069*level*(1 if j%4==2 else .79),-.52 if j%2 else .54,.132)
    if i==0:continue
    for b in ([0,8] if drop else [0,4,8,12]):
        if i==17 and b>=12: continue
        kick(a+b*.125,level*(1 if b%8==0 else .77))
    if i in [3,7,11,14]:kick(a+1.754,.53)
    for b in ([8] if drop else [4,12]):
        if i==17 and b==12:continue
        snare(a+b*.125+.008,level*.92)
    for j in range(8):
        if i==17 and j>=6: continue
        hat(a+.25*j+.006*(j%2),level*(1 if j%2 else .52),.36 if j%4==1 else -.33,j%2 and not drop)
        if i in [5,6,7,10,11,14,16] and j%4==3:hat(a+.25*j+.125,.44,-.45)
    if i in (1,3,5,7,11,13,14,17):
        for k,n in enumerate([67,71,74]):
            zap(a+1.627+.125*k,n,1.01-.05*k,-.54+.54*k)
for at in (4,12,16,20,24,28,30,36):
    wash(at-.55,.55,.91,True)
    wash(at,.85,.95)

# Pixel instrument sound design. Each action has its own interval and envelope.
def glide(at,frequencies,duration,level,pan=0,quant=.010,release=.06):
    t=time(duration)
    stairs=(t//quant)*quant
    a=osc(np.interp(stairs,*zip(*frequencies)))
    z=sin(a)+.35*sin(a*2+.21)+.17*sin(3*a)+.08*sin(5*a)
    z=filt(z,4150)*step(t/.006)*step((duration-t)/release)
    add(fx,at,z*exp(-t/(duration*2.1)),level,pan,.24,.076)
def keytap(t,v,p):
    x=time(.12)
    body=(.65*sin(tau*rnd(370,470)*x)+.4*sin(tau*740*x)+hiss(x,900,5400))*exp(-x/.013)
    add(fx,t,body*step(x/.0009),.17*v,p,.17)
    add(fx,t+.039,hiss(x,1350,6100)*exp(-x/.008)*step(x/.0005),.09*v,p,.18)
def air(at,d,v):
    t=time(d)
    y=(hiss(t,410,2100)+.195*hiss(t,2100,8800))*sin(np.pi*t/d)**2
    add(fx,at,y,.115*v,-.4,.28)
    add(fx,at+.051,y[::-1],.085*v,.55,.24)
def jump(at):
    glide(at,[(0,236),(.052,345),(.11,440),(.22,711),(.29,844)],.297,.165,-.15,.015,.063)
    zap(at,64,.96)
def success(at,n,pan,level=1):
    bell(at,n,.153*level,pan,.128)
    bell(at+.065,n+7,.145*level,pan,.193)
    glide(at,[(0,note(n)),(.027,note(n)),(.04,note(n+7))],.153,.074*level,pan)
for i,(t,v) in enumerate([(0,1.12),(.065,.75),(.156,.65),(.57,.78),(.74,.65),(.844,.51),(.977,.63),(1.12,.5),(1.226,.53),(1.35,.6),(1.55,.88),(16.3,.51),(17.1,.6),(18.24,.88),(19.67,.9),(24.1,.59),(24.17,.51),(28.56,.69),(30.87,.88),(32.9,1.0)]):
    keytap(t,v,rnd(-.32,.32))
glide(.034,[(0,98),(.064,175),(.066,392),(.12,392),(.123,587)],.245,.131)
for t in (1.65,30.95):jump(t)
for t,v,d in [(3.6,.85,.64),(7.63,.82,.56),(9.058,.57,.469),(11.7,.69,.48),(15.71,.9,.42),(19.57,.75,.65),(23.7,.91,.63),(27.7,.95,.52),(29.62,.85,.45),(35.47,1.07,.67)]:
    air(t,d,v)
glide(9.49,[(0,570),(.076,126),(.21,79)],.22,.18)
success(9.54,76,.13,.63)
for i,n in enumerate([60,64,67,71,76]):
    bell(12.03+.17*i,n,.093,-.55+.255*i,.177)
glide(18.395,[(0,622),(.076,814),(.495,242),(.876,85)],.916,.188,.06,.027,.124)
zap(19.29,52,1.35)
glide(19.69,[(0,349),(.06,349),(.066,493.88),(.128,493.88),(.138,740)],.265,.145)
for j,n in enumerate([60,64,67,71,72,76,79,83]):
    bell(20.07+j*.153,n,.097,-.48+j*.139,.193)
    pluck(20.07+j*.153,n+12,.056,-.38+j*.102,.1)
success(28.6,81,-.12,.9)
for t,n,p in [(31.28,78,-.43),(31.58,81,-.02),(31.88,86,.42)]:
    success(t,n,p,1.02)
air(32.69,.28,.87)
glide(32.886,[(0,297),(.066,165),(.114,114)],.145,.161)
for j,n in enumerate([67,71,74,79,83,81]):
    t=32.9+j*.127
    bell(t,n,.125,-.43+.15*j,.23)
    pluck(t+.01,n,.101,-.42+j*.16,.23)

# Keep the beat and melody breathing with stereo room, ping-pong and ducking.
def reverb(n):
    t=time(1.46)
    generator=np.random.default_rng(n)
    z=generator.standard_normal(len(t))
    y=(filt(z,[190,4100],'band')*exp(-t/.17)+filt(z,[250,1380],'band')*exp(-t/.24))*step((t-.027)/.014)
    y/=np.linalg.norm(y)
    for d,b in [(.022,.21),(.035,-.18),(.041,.22),(.052,.14)]:
        y[round((d+generator.uniform(-.002,.002))*SR)]+=b
    return y
wet=np.zeros_like(room)
for c in range(2):
    wet[:,c]=signal.fftconvolve(.67*room[:,c]+.33*room[:,1-c],reverb(12+c))[:N]*.58
for j,d in enumerate([.375,.75]):
    k=round(SR*d)
    wet[k:]+=filt(taps[:-k,::-1] if j==0 else taps[:-k],[420,5300],'band')*(.81 if not j else .31)
duck=np.ones(N)
for at,v in hits:
    p=round(at*SR)
    t=time(.395)
    duck[p:p+len(t)]*=1-.47*v*step(t/.004)*exp(-t/.117)
duck=duck[:,None]
clock=time(40)
tension=sh(clock,(0,1),(3.5,1),(4,.96),(17.98,.97),(18.43,.64),(19.89,.82),(20,.96),(24,1),(30.9,.95),(31.18,.76),(31.95,.76),(32.2,.95),(32.82,.86),(33.57,.99),(35.95,1),(38,1),(39,1.1))[:,None]
music=lead*(.68+.32*duck)+(bg+arp+wet)*duck+low*duck**1.58
mix=music*tension+kit+fx
mix=filt(filt(mix,29,'high'),15750)
mix=.98*np.tanh(.91*mix)
peak=ndimage.maximum_filter1d(np.max(np.abs(mix),axis=1),round(.034*SR))
guard=ndimage.uniform_filter1d(np.minimum(1,.81/np.maximum(peak,.001)),round(.025*SR))
mix*=guard[:,None]
mix*=step((40-clock)/.67)[:,None]
mix*=1.000  # print trim
mix+=(rng.random((N,2))-rng.random((N,2)))/65536
print('peak',20*np.log10(np.max(abs(mix))),'RMS',20*np.log10(np.sqrt(np.mean(mix**2))),'stereo correlation',np.corrcoef(mix.T)[0,1])
base = os.environ.get('ECHO_PROMO_OUT') or Path(__file__).resolve().parents[1] / '输出'
out = Path(base).resolve() / 'game'
out.mkdir(parents=True, exist_ok=True)
write(out / 'score.wav',SR,np.round(np.clip(mix,-.999,.999)*32767).astype('<i2'))
