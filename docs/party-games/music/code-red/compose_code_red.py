import ctypes as C, ctypes.util, math, random, wave, os
import numpy as np
from scipy import signal
from scipy.io import wavfile
sr=44100; bpm=126; beat=60/bpm; bars=16; period=bars*4*beat
lib=C.CDLL(ctypes.util.find_library("fluidsynth"))
def sig(n,rest,args):
    f=getattr(lib,n); f.restype=rest; f.argtypes=args; return f
ptr=C.c_void_p; ci=C.c_int; cd=C.c_double; cs=C.c_char_p
new_settings=sig('new_fluid_settings',ptr,[]); setnum=sig('fluid_settings_setnum',ci,[ptr,cs,cd]); setint=sig('fluid_settings_setint',ci,[ptr,cs,ci]); new_synth=sig('new_fluid_synth',ptr,[ptr]); load=sig('fluid_synth_sfload',ci,[ptr,cs,ci]); prog=sig('fluid_synth_program_select',ci,[ptr,ci,ci,ci,ci]); cc=sig('fluid_synth_cc',ci,[ptr,ci,ci,ci]); on=sig('fluid_synth_noteon',ci,[ptr,ci,ci,ci]); off=sig('fluid_synth_noteoff',ci,[ptr,ci,ci]); write=sig('fluid_synth_write_float',ci,[ptr,ci,ptr,ci,ci,ptr,ci,ci]); delete=sig('delete_fluid_synth',None,[ptr]); delete_set=sig('delete_fluid_settings',None,[ptr])
s=new_settings(); setnum(s,b'synth.sample-rate',sr);setnum(s,b'synth.gain',0.65);setint(s,b'synth.reverb.active',1);setnum(s,b'synth.reverb.room-size',0.43);setnum(s,b'synth.reverb.damp',0.58);setnum(s,b'synth.reverb.width',0.64);setnum(s,b'synth.reverb.level',0.20);setint(s,b'synth.chorus.active',0);syn=new_synth(s); sfid=load(syn,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1); assert sfid>=0

# Code Red: original action underscore in four-four, 16 evolving bars.
# Brisk, tight bass, string spiccato-like stabs, short brass, articulate percussion.
channels={0:(34,105,64),1:(45,92,43),2:(49,70,82),3:(61,73,71),4:(42,78,50),5:(0,58,68),6:(38,64,64),7:(60,55,47)}
for ch,(p,v,pan) in channels.items():
 assert prog(syn,ch,sfid,0,p)==0
 cc(syn,ch,7,v);cc(syn,ch,10,pan);cc(syn,ch,91,25 if ch!=0 else 8)
prog(syn,9,sfid,128,0);cc(syn,9,7,100);cc(syn,9,10,64);cc(syn,9,91,12)
r=random.Random(31067);ev=[];deep=[]
def note(ch,n,t,d,v,jitter=0.004):
 t=max(0,t+r.uniform(-jitter,jitter));v=min(127,max(1,v+r.randint(-3,3)));ev.append((round(t*sr),1,ch,n,v));ev.append((round((t+d)*sr),0,ch,n,0))
# all harmony, notes, motives and rhythmic patterns composed independently for this game
harm=[(42,[54,57,61,64]),(40,[52,56,59,64]),(47,[54,59,62,66]),(45,[52,57,61,64]),
      (42,[54,57,61,64]),(43,[55,59,62,65]),(47,[54,59,62,66]),(37,[49,53,56,62]),
      (38,[50,54,57,61]),(40,[52,56,59,64]),(42,[54,57,61,64]),(39,[51,54,58,61]),
      (47,[54,59,62,66]),(45,[52,57,61,64]),(40,[52,56,59,64]),(37,[49,53,56,62])]
bassPatterns=[
 [(0,.45,0),(0.75,.30,0),(1.5,.38,7),(2,.45,0),(2.75,.35,12),(3.5,.37,0)],
 [(0,.62,0),(1.0,.38,0),(1.75,.22,12),(2.25,.4,7),(3,.45,0),(3.75,.18,0)],
 [(0,.42,0),(0.75,.30,7),(1.25,.28,12),(2,.48,0),(2.75,.35,0),(3.5,.30,7)],
 [(0,.70,0),(1.25,.38,0),(2,.37,7),(2.5,.22,12),(3,.55,0),(3.75,.18,0)]]
for b,(root,voicing) in enumerate(harm):
 start=b*4*beat
 # groove: kick/small drum accents and layers, variation and humanization
 for tm,vel in [(0,91),(1.75,64),(2.5,78)]:
  note(9,36,start+tm*beat,.12,vel,.006);deep.append((start+tm*beat,0.10*vel/91))
 for tm,vel in [(1,75),(3,81)]:note(9,38,start+tm*beat,.13,vel,.01);note(9,39,start+tm*beat+.009,.05,30,.009)
 for k in range(8):
  note(9,42,start+k*beat*.5,.065,43+(13 if k%2 else 4)+(5 if b>=8 else 0),.012)
 if b%4==3:
  for tm,vel in [(2.25,62),(3.25,68),(3.65,78)]:note(9,45,start+tm*beat,.14,vel,.01)
 if b in (0,4,8,12): note(9,49,start,.42,51,.01)
 for tm,d,offset in bassPatterns[b%4]:
  note(0,root+offset,start+tm*beat,d*beat,81-(4 if offset else 0),.006)
  if offset==0:note(6,root-12,start+tm*beat,d*beat,52,.003)
 # Tight, repeating staccato string shapes with dynamic answers. No long melody.
 pts=[(.25,0),(.5,1),(1.25,2),(1.5,1),(2.25,0),(2.75,2),(3.25,3)]
 if b%2: pts=[(0.25,2),(0.75,1),(1.25,0),(1.75,2),(2.5,3),(3.0,1),(3.5,2)]
 for k,(tm,i) in enumerate(pts):
  note(1,voicing[i],start+tm*beat,.19*beat,65+(8 if k%3==0 else 0),.008)
  if b>=4:note(4,voicing[i]-12,start+tm*beat,.21*beat,50,.009)
 # dark understated ensemble bed with contour so percussion stays upfront
 for n in voicing[:3]:note(2,n-12,start+.025,3.65*beat,43+(b%4)*2,.009)
 # Short accented brass, not a quoted theme. Minimal stabs in first half, more urgency second.
 for tm,vel in ([(0,61),(2.25,57)] if b%4==0 else [(3.1,58)] if b%4==2 else []):
  for n in voicing[:3]:
   note(3,n,start+tm*beat,.30*beat,vel,.005)
   note(7,n-12,start+tm*beat,.32*beat,vel-13,.01)
 if b in (8,9,10,12,13,14):
  for n in voicing[1:3]:note(3,n+12,start+2.25*beat,.28*beat,64,.009)
 if b in (3,7,11,15):
  for n in voicing[:3]: note(7,n-12,start+2.75*beat,.95*beat,62,.008)
 if b in (1,5,9,13):note(5,voicing[2]+12,start+2*beat,.11*beat,42,.014)
# Render three consecutive cycles with state carried across boundaries, take middle loop.
samples=round(period*sr)
events=[]
for c in range(3):
  events.extend((t+c*samples,typ,ch,n,v) for t,typ,ch,n,v in ev)
events.sort(key=lambda e:(e[0],e[1]))
a=np.zeros((samples*3,2),dtype=np.float32); cur=0
def render(n):
    global cur
    if n<=0:return
    q=a[cur:cur+n]
    # fluid writes float interleaved direct
    p=q.ctypes.data
    assert write(syn,n,p,0,2,p,1,2)==0
    cur+=n
for t,typ,ch,n,v in events:
  t=min(t,len(a))
  render(t-cur)
  if typ:on(syn,ch,n,v)
  else:off(syn,ch,n)
render(len(a)-cur);delete(syn);delete_set(s)
# Original cinematic sub-drum transient, layered with sampled percussion.
for c in range(3):
 for t,amp in deep:
  length=round(.18*sr); idx=int(t*sr)+c*samples; length=min(length,len(a)-idx)
  if length<=0:continue
  q=np.arange(length)/sr
  phi=2*np.pi*(44*q + 3.2*(1-np.exp(-q*37)))
  w=np.sin(phi)*np.exp(-q*28)*np.minimum(q/.003,1.0)*amp
  a[idx:idx+length] += w[:,None]
# Filter all cycles before extracting a loop to keep filter state continuous.
a=signal.sosfilt(signal.butter(2,[34,9600],btype='bandpass',fs=sr,output='sos'),a.astype('float64'),axis=0)
a=np.tanh(a*1.35)
# Select a quiet cyclic seam just after the downbeat, comparing adjacent samples.
pos=samples+np.arange(round(.18*beat*sr),round(.45*beat*sr))
score=np.max(np.abs(a[pos]-a[pos-1]),axis=1)+.1*np.max(np.abs(a[pos]),axis=1)
start=int(pos[np.argmin(score)]);x=a[start:start+samples].copy()
# End with the corresponding preceding-cycle tail so the final sample matches the start naturally.
fade=round(.035*sr); x[-fade:]=(x[-fade:]*np.linspace(1,0,fade)[:,None]+a[start-fade:start]*np.linspace(0,1,fade)[:,None])
# Smooth preview starts/ends to avoid heard digital click.
peak=np.max(np.abs(x));x=x*(0.77/max(peak,1e-8))
wavfile.write('Vault-Cracker-Code-Red-Loop.wav',sr,(x*32767).astype('<i2'))
print('length',len(x)/sr,'peak',float(np.max(np.abs(x))),'RMS',float(np.sqrt(np.mean(x*x))))

