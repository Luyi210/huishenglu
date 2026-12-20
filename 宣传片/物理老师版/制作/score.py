"""再试一次 • original chamber score for 回声录 / 物理老师版
45 seconds, 18 bars in D at 96 BPM. The 5 second pendulum interlude
temporarily stretches four quarter notes to five ticks across two bars.
Run with Python, numpy and scipy. No instrument samples are required.
"""
import numpy as np
from scipy import ndimage, signal
from scipy.io.wavfile import write
import os
from pathlib import Path

SR=48000
N=SR*45
rng=np.random.default_rng(261217)
R=rng.uniform
tau=2*np.pi
S,E=np.sin,np.exp
T=lambda d:np.arange(round(d*SR))/SR
def note(n):
    return 440*2**((n-69)/12)
def ramp(x):
    return .5-.5*np.cos(np.pi*np.clip(x,0,1))
def window(t,attack,cut,release):
    return ramp(t/attack)*E(-np.maximum(0,t-cut)/release)*ramp((t[-1]-t)/.026)
def filt(x,hz,kind='bandpass',order=2):
    return signal.sosfilt(signal.butter(order,hz,btype=kind,fs=SR,output='sos'),x,axis=0)
def dust(t,lo,hi):
    x=filt(rng.normal(size=len(t)),[lo,hi])
    return x/np.std(x)
pno,arc,wood,pulse,scene,hall=[np.zeros((N,2)) for _ in range(6)]
def put(bus,when,y,vol,pan=0,send=.25):
    i=round(SR*when)
    y=y[max(0,-i):N-i,None]*(vol*np.sqrt([1-pan,1+pan]))
    start=max(0,i)
    s=slice(start,start+len(y))
    bus[s]+=y
    hall[s]+=y*send

# Slightly stretched strings sharing one felt hammer impulse. Register-
# dependent strike point, duplex shimmer and rapid high partial damping.
def piano(when,n,hold,v,pan=None):
    if pan is None:pan=np.clip((n-63)*.013,-.41,.37)
    t=T(hold+.54)
    f=note(n)
    z=f/440
    k=.000044+.000161*z**1.64+.000054/z
    strike=.116+.012*S(n*1.89)
    pitch=t+.000034*(1-E(-155*t))
    a=tau*f*pitch
    y=0
    det=R(.00047,.0011)
    for h in range(1,min(20,1+int(7200/f))):
        stretch=(1+k*(h*h-1))**.5
        ang=a*h*stretch
        r=f*h
        peak=(1-.54*E(-(r/130)**2))*(1+.28*E(-((r-485)/100)**2))
        gain=S(strike*np.pi*h)/(.352*h**1.47)
        gain*=peak/(1+(r/(1620+640*v))**1.52)
        if h>=4:gain*=R(.83,1.15)*(.74+.31*v)
        decay=1/(.33+.36*z+.213*h**.87+.00029*r)
        comb=.71+.29*np.cos(ang*det+R(-.4,.4))
        partial=comb*S(ang+.07*h+R(-.19,.19))
        y+=gain*partial*(.69*E(-t/decay)+.31*E(-t*(11+1.8*h)))
    y*=window(t,.0027+.0003/z,hold,.093)
    put(pno,when,y,.23*v,pan,.34)
    knock=T(.21)
    x=(dust(knock,148,589)*.41+dust(knock,830,3700)*.17+dust(knock,2900,7470)*.08)
    x+=.46*S(tau*R(107,154)*knock)
    put(pno,when-.0004,x*E(-knock/.019)*ramp(knock/.0017),v*.034,pan,.17)

def bar(when,n,v,pan=0,tail=.36,glass=0):
    t=T(tail*5)
    f=note(n)
    y=0
    for fac,amp,d in [(1,1,1),(2.01,.035+glass*.2,.56),(3.996,.18,.24),(9.23,.055,.10),(13.31,.027,.044)]:
        if f*fac<12000:
            y+=S(tau*f*fac*t+.47)*amp*E(-t/(tail*d))
    y+=.09*dust(t,1650,4800)*E(-t/.005)
    put(wood,when,y*ramp(t/.0024)*ramp((t[-1]-t)/.038),v,pan,.4)

# Muted string desk. Independent bow rhythms, tuning drift and vibrato;
# for each player interpolate a waveform with resonances fixed to its body.
def bow(when,n,hold,v,pan=0,warmup=.36,rel=.22):
    t=T(hold+rel*4)
    f=note(n)
    env=window(t,warmup,hold,rel)
    env*=.79+.27*ramp(t/hold)
    for j,p in enumerate([-.23,.23,.06]):
        age=R(0,tau)
        pitch=R(-.0026,.0026)+R(.0012,.0033)*S(tau*R(4.51,5.77)*t+age)
        pitch+=.00152*S(R(2,4.5)*t+age)-.007*E(-t/.04)
        phase=np.cumsum((1+pitch)*(f/SR))
        waves=np.arange(1025)/1024*tau
        wt=0
        for h in range(1,min(27,int(7100/f))):
            hz=h*f*R(.97,1.03)
            body=(.69+.75*E(-((hz-485)/115)**2)+.48*E(-((hz-925)/220)**2)+.88*E(-((hz-2570)/620)**2))
            weight=body*h**(-1.07)/(1+(hz/2520)**2)
            wt+=S(h*waves+R(-2,2))*weight*R(.86,1.15)
        wt/=np.std(wt)
        y=np.interp(phase%1,waves/tau,wt)
        y+=.033*dust(t,1100,5250)
        put(arc,when+R(-.016,.016),y*env*(.91+.1*S(6.72*t+age)),v*.56,pan+p,.49)

def plucked(when,n,v,wide=-.18):
    t=T(.94)
    a=tau*note(n)*(t+.00033*(1-E(-t/.022)))
    z=S(a)+.63*S(2*a-.13)*E(-t/.138)+.3*S(3*a+.18)*E(-t/.101)+.14*S(5*a)*E(-t/.032)
    z+=dust(t,540,2400)*E(-t/.014)*.073
    put(wood,when,z*E(-t/.184)*window(t,.004,.69,.08),v,wide,.24)

def thump(at,v):
    t=T(.68)
    a=tau*(57*t+.72*(1-E(-t/.012)))
    y=S(a)+.19*S(2*a+.55)*E(-t/.069)
    y+=.139*dust(t,138,480)*E(-t/.021)
    put(pulse,at,y*E(-t/.111)*ramp(t/.003),v,.01,.066)
def tap(at,v,p=-.16):
    t=T(.242)
    z=sum(S(tau*r*t+.4)*g*E(-t/d) for r,g,d in [(847,.48,.022),(1584,1,.026),(2678,.47,.012),(4054,.25,.016)])
    z+=.41*dust(t,2230,6950)*E(-t/.008)
    put(pulse,at,z*ramp(t/.00075),v,p,.255)
def brush(at,v,p,d=.138):
    t=T(d)
    y=.6*dust(t,3930,12000)+.27*dust(t,1400,4700)
    put(pulse,at,y*ramp(t/(d*.15))*ramp((d-t)/(d*.85)),v,p,.21)
def turn(at,sec,v):
    t=T(sec)
    for p in (-.63,.63):
        y=.42*dust(t,380,1000)+.6*dust(t,1250,3300)+.43*dust(t,2200,7400)
        put(scene,at+(.067 if p>0 else 0),y*S(np.pi*t/sec)**2,v,p,.35)

# Piano theme in eighth notes. The three rising attacks that precede a
# falling third return as a question, then in the upper octave as an answer.
D=(38,[45,50,54,57,64])
G=(43,[50,54,59,62,69])
GB=(35,[43,50,55,59,62])
DF=(42,[45,50,54,57,62])
Em=(40,[47,52,55,59,62])
A=(45,[52,57,61,64,71])
Bm=(35,[42,47,54,57,62])
chords=[D,GB,DF,G,Em,A,Bm,G,A,D,G,Bm,A,None,G,A,D,D]
phrase=[
 [(0.4,69,1.75),(2.4,71,1),(3.55,66,2.15),(6.12,64,.8),(7.07,62,1.7)],
 [(1.61,71,1.13),(3,69,1.23),(4.48,76,1.29),(6,74,1.44)],
 [(0,69,1.87),(2,71,.88),(3,66,1.51),(4.58,69,1.26),(6,66,.85),(7,64,.92)],
 [(0,62,1.36),(1.59,71,1.25),(3,69,1.65),(5,66,.86),(6,64,.89),(7,62,.92)],
 [(0,64,1.67),(2,66,.89),(3,67,1.83),(5,71,.98),(6,74,1.22),(7.4,73,.55)],
 [(0,71,2.2),(2.5,69,1.4),(4,66,.88),(5,64,.95),(6,67,.88),(7,73,1.09)],
 [(0,74,2.67),(3,69,1.8),(5,71,2.31)],
 [],[],
 [(0,78,2.44),(2.8,76,1.06),(4,74,1.9),(6.1,73,.82),(7,69,.93)],
 [(0,71,1.89),(2,74,1.38),(3.57,81,1.35),(5.1,78,.88),(6,76,.85),(7,74,.91)],
 [(0,78,2.4),(2.75,76,1.12),(4,74,1.6),(6,73,.96),(7,69,.96)],
 [(0,74,1.8),(2,73,1.1),(3.5,71,1.25),(5,69,1.48)],
 [],
 [(.04,69,1.87),(2,71,.97),(3,66,2.23),(6,64,.99),(7,62,.93)],
 [(0,61,1.35),(1.51,64,1.18),(3,69,.95),(4,71,1.75),(6,73,.92),(7,76,1.08)],
 [(0,78,2.52),(3,76,1.23),(4.55,74,1.4),(6,76,.88),(7,69,.89)],
 [(0,74,5.3)]
]
energy=[.65,.66,.82,.88,.91,.94,.73,.5,.55,.97,.92,.89,.79,0,.87,1,1,.78]
swells=[.04,.09,.39,.47,.64,.7,.43,.29,.36,.77,.81,.81,.56,0,.78,1,.84,.44]
for m,chord in enumerate(chords):
    if not chord:continue
    tm=m*2.5
    base,ns=chord
    e=energy[m]
    # Sustained roots & upper divisi, with rests for the blackboard.
    for j,n in enumerate([base,ns[1],ns[3],ns[4]]):
        hold=2.35 if m!=12 else 1.56
        if m==17:hold=1.17
        if m==0:continue
        if m==12 and j==3:n=64
        bow(tm-.077,n,hold,[.075,.044,.032,.022][j]*swells[m],[0,-.31,.31,.45][j],.41 if m<9 else .35,.265)
    if m in (7,8):continue
    for k,(b,n,gate) in enumerate(phrase[m]):
        t=tm+b*.3125+R(-.014,.012)
        amp=(.71+.29*e)*(.84+.105*min(2,gate))*R(.94,1.038)
        piano(t,n,gate*.316+.15,amp)
        if m in (2,3,4,5,9,10,14,15,16,17) and gate>=1.45:
            bar(t+.008,n+12,.038*amp,.33,.34,.48)
        if m in (9,10,11,15,16,17) and n>=74:
            piano(t+.014,n-12,gate*.285,.42*amp,-.17)
    piano(tm+.013,base,2.14 if m!=12 else 1.57,.83*e,-.1)
    if m==17:
        for k,n in enumerate([45,50,57,62,66,69,74,81]):
            tt=tm+.047*k+.0032*k*k
            if n<74:piano(tt,n,1.5,.44-.022*k)
            else:bar(tt,n,.08,.47,.54,.65)
        continue
    if m in (0,1,6,12):
        arpeggio=[(0,0),(1,1),(2,2),(4,3),(5,2)] if m else [(0,1),(.18,2),(3.1,0),(4.58,1),(5.58,2)]
    else:
        arpeggio=[(0,0),(1,1),(2,2),(3,3),(4,1),(5,2),(6,3),(7,2)]
    for b,ix in arpeggio:
        piano(tm+b*.3125+R(.003,.026),ns[ix],.821 if ix<3 else .53,e*(.53 if ix==0 else .38)*R(.94,1.04))
    if m not in (2,3,4,5,9,10,11,12,14,15,16): continue
    # Chamber pizzicati and brushed hand percussion.
    for k,(b,n) in enumerate([(0,base),(3,ns[0]),(4,base+12),(6.5,ns[0])]):
        if (m in (12,16) and b>=4) or (m in (2,14) and b==3):continue
        plucked(tm+.3125*b+R(0,.021),n,(.207 if k==0 else .106)*e)
    for b in (0,4):
        if m in (12,16) and b:continue
        thump(tm+.3125*b,e*(.197 if b==0 else .123))
    if m in (12,16):continue
    for b in (2,6):
        tap(tm+.3125*b+.014,.033*e,.205)
        brush(tm+.3125*b-.003,.049*e,-.36,.17)
    for b in (1,3,5,7):
        brush(tm+b*.3125+R(-.027,-.018),.023*e,.39 if b%4==1 else -.37,.11)
    if m in (4,5,10,15):
        for b in (3.45,7.44):
            brush(tm+b*.3125,.016,-.61,.098)

# Pendulum chamber: the dense groove gives way to a one-second pulse.
# At each nadir, a two-piece wooden escapement tick over open fifths.
for j,(chord,n) in enumerate(zip([G,G,G,A,A],[71,69,66,64,69])):
    at=17.5+j
    if j in (0,3):
        piano(at-.024,chord[0],2.2 if not j else 1.62,.67,-.06)
        piano(at+.033,chord[1][0],1.8,.42)
    tap(at,.146,-.16 if j%2==0 else .15)
    tap(at+.026,.033,.12 if j%2==0 else -.12)
    bar(at,n,.108,.074,.32)
    piano(at+.5,n-12,.7,.51)
    if j in (1,4):bar(at+.755,n+7,.052,.22,.23,.21)
for k,n in enumerate([62,66,69,74,78,81]):
    bar(22.54+k*.154,n,.089-.005*k,-.57+k*.21,.381,.4)

# Faint chalk grain, contact clicks, paper and a quiet air bed.
def chalk(a,d,p):
    t=T(d)
    rub=dust(t,1320,4770)*.52+dust(t,790,1470)*.31+dust(t,3670,9400)*.17
    rough=np.clip(.55+.23*dust(t,10,54),0,1)
    rub+=.222*S(tau*t*R(2220,2620)+.81*S(94*t))
    put(scene,a,rub*rough*ramp(t/.014)*ramp((d-t)/.023),R(.026,.044),p,.16)
    tap(a,R(.014,.031),p)
for a,d in [(.07,.21),(.35,.12),(.53,.196),(.8,.185),(1.18,.311),(1.57,.168),(1.93,.184),(2.17,.284),(2.68,.237),(3.05,.362),(3.55,.114)]:
    chalk(a,d,-.43+.117*a)
for at,d,g in [(4.71,.57,.025),(7.22,.43,.017),(8.49,.38,.014),(9.63,.54,.022),(12.22,.4,.016),(14.51,.55,.018),(22.03,.602,.025),(27.15,.55,.02),(31.87,.45,.015),(34.45,.741,.019),(39.57,.641,.028)]:
    turn(at,d,g)
for a,n,p in [(8.78,66,-.28),(8.91,69,.156),(10.05,81,.41),(12.58,69,-.44),(12.92,76,-.03),(13.22,81,.46)]:
    bar(a,n,.072,p,.206,.61)
for at in (0,32.25):
    t=T(4.86)
    for p in (-.72,.72):
        air=.84*dust(t,122,740)+.22*dust(t,1360,4320)
        put(scene,at,air*ramp(t/.38)*ramp((4.86-t)/1.1),.0055,p,.12)

# An electromagnetic school gong: one short ringing, with a softly beating
# family of inharmonic shell modes and a repeated clapper at 17 Hz.
t=T(2.86)
gong=0
for k,(hz,level,tail) in enumerate([(293.66,.36,.59),(585.2,.82,.63),(587.34,.46,.58),(887.7,.47,.56),(1174.66,.31,.397),(1470,.21,.34),(1854,.12,.255),(2448,.089,.19),(3742,.044,.17)]):
    phase=S(tau*t*hz+R(0,tau))
    end=.696+R(-.018,.017)
    gain=E(-np.maximum(0,t-end)/tail)*(.62+.38*E(-t/.077))
    gain*=(1+(.12+.06*k)*S(17.2*tau*t+R(-.25,.26))*ramp((end-t)/.031))
    gong+=level*phase*gain
put(scene,32.5,gong*ramp(t/.003)*ramp((t[-1]-t)/.25),.168,-.06,.53)
for j in range(13):
    t=T(.093)
    y=.76*dust(t,930,5350)+S(tau*t*1550)
    put(scene,32.5+j/17.21,y*E(-t/.009)*ramp(t/.0018),.033 if j else .054,-.07,.29)

# Reflections in a wood-panelled classroom. Glue the ensemble with a
# slower stereo-linked RMS compressor and a separate soft peak guard.
def room():
    t=T(2.27)
    y=dust(t,240,1580)*E(-t/.296)+.63*dust(t,500,6700)*E(-t/.156)
    y*=ramp((t-.019)/.071)
    y/=np.linalg.norm(y)
    for d,w in [(.018,.25),(.023,-.16),(.029,.14),(.043,-.13),(.065,.206)]:
        y[int((d+R(-.002,.002))*SR)]+=w
    return y
wet=np.empty_like(hall)
for j in range(2):
    wet[:,j]=signal.fftconvolve(.78*hall[:,j]+.22*hall[:,1-j],room())[:N]
mix=arc+pno+wood+pulse+scene+wet*.62
mix=filt(filt(mix,31,'highpass'),15300,'lowpass')
rms=np.sqrt(np.maximum(0,ndimage.uniform_filter1d(np.mean(mix**2,axis=1),int(SR*.226))))
mix*=np.minimum(1,(.163/np.maximum(.0001,rms))**.57)[:,None]
mix=1.24*np.tanh(mix*.75)
peak=ndimage.maximum_filter1d(np.max(np.abs(mix),axis=1),int(.039*SR))
limit=ndimage.uniform_filter1d(np.minimum(1,.784/np.maximum(.0001,peak)),int(.034*SR))
mix*=limit[:,None]
mix*=(ramp(T(45)/.009)*ramp((45-T(45))/.915))[:,None]
mix+=(rng.random((N,2))-rng.random((N,2)))/65536
print('peak dB',20*np.log10(abs(mix).max()),'rms dB',10*np.log10(np.mean(mix**2)),'correlation',np.corrcoef(mix.T)[0,1])
print('RMS by bar dB',np.round(10*np.log10(np.mean(mix.reshape(18,-1)**2,axis=1)),2))
base = os.environ.get('ECHO_PROMO_OUT') or Path(__file__).resolve().parents[2] / '输出'
out = Path(base).resolve() / 'teacher'
out.mkdir(parents=True, exist_ok=True)
write(out / 'score.wav',SR,np.round(mix*32767).astype('<i2'))
