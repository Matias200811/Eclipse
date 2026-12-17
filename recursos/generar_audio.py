# Banda sonora original sintetizada para RIFT RUNNER.
# Requiere numpy, scipy y ffmpeg únicamente para regenerar los MP3.
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter,sosfilt
from pathlib import Path
import tempfile,subprocess
sr=44100
rng=np.random.default_rng(2303)
out=Path(__file__).resolve().parents[1]/"audio";out.mkdir(exist_ok=True)
def export(name,L,R):
    s=np.stack([L,R],axis=1);s=np.tanh(s)
    if abs(s).max()>.84:s*=.84/abs(s).max()
    with tempfile.TemporaryDirectory() as tmp:
        wav=str(Path(tmp)/"sound.wav");write(wav,sr,(s*32767).astype(np.int16))
        subprocess.run(["ffmpeg","-loglevel","error","-y","-i",wav,"-c:a","libmp3lame","-b:a","144k",str(out/(name+".mp3"))],check=True)
def env(t,a=50,d=5):return (1-np.exp(-t*a))*np.exp(-t*d)
def note(t,f):return np.sin(2*np.pi*f*t)
# Música de 32 segundos, pulso y atmósfera envolvente. Motivo armónico original.
dur=32;t=np.arange(sr*dur)/sr;L=np.zeros_like(t);R=L.copy()
def mix(sig,start,pan=.5,amp=1):
    ids=(np.arange(len(sig))+int(start*sr))%len(t)
    L[ids]+=sig*amp*np.sqrt(1-pan);R[ids]+=sig*amp*np.sqrt(pan)
tones=[(55,130.81,164.81,196),(65.41,130.81,174.61,220),(43.65,130.81,174.61,207.65),(49,146.83,196,246.94)]
# pad chords with soft overlap
for i in range(8):
    base=tones[i%4];tt=np.arange(int(sr*4.7))/sr
    e=np.sin(np.minimum(tt/.7,1)*np.pi/2)**2*np.sin(np.minimum((4.7-tt)/.8,1)*np.pi/2)**2
    for j,f in enumerate(base[1:]):
        s=(np.sin(2*np.pi*f*tt+.38*np.sin(2*np.pi*.65*tt+j))+.27*note(tt,2*f))*.055*e
        mix(s,i*4-.35,.16+j*.34)
    # bass pulses
    for k in range(8):
        tt=np.arange(int(sr*.43))/sr;f=base[0]
        e=env(tt,55,7.9)
        s=(note(tt,f)+.33*note(tt,f*2)+.12*note(tt,f*3))*.22*e
        mix(s,i*4+k*.5,.5)
    # rhythmic glints
    for k in range(8):
        f=base[1+(k*2+i)%3]*(4 if k%4==1 else 2)
        tt=np.arange(int(sr*.75))/sr
        e=env(tt,100,7.4)
        s=(note(tt,f)+.35*note(tt,f*2.01)+.10*note(tt,f*3.03))*.055*e
        mix(s,i*4+k*.5+.25,.25 if k%2 else .75)
        mix(s,i*4+k*.5+.48,.75 if k%2 else .25,.25)
# Kick and hi-hat, restrained to leave room for feedback.
for i in range(64):
    tt=np.arange(int(sr*.22))/sr
    phase=2*np.pi*(48*tt+75*(1-np.exp(-tt*18))/18)
    s=.12*np.sin(phase)*env(tt,130,24);mix(s,i*.5)
    tt=np.arange(int(sr*.10))/sr
    h=sosfilt(butter(2,[4400,10000],fs=sr,btype="bandpass",output="sos"),rng.normal(size=len(tt)))*.021*env(tt,180,40)
    mix(h,i*.5+.25,.7 if i%2 else .3)
export("rift-ambient",L,R)
def make(name,d,fun):
    t=np.arange(int(sr*d))/sr;s=fun(t);export(name,s,s*.92)
# short laser - down-sweeping frequency
make("disparo",.20,lambda t: .18*env(t,180,22)*np.sin(2*np.pi*(390*t+760*(1-np.exp(-t*18))/18)))
# pickup - two ascending crystalline notes
def pickup(t):
    s=np.zeros_like(t)
    for i,f in enumerate([659.25,987.77,1318.51]):
        tt=np.maximum(0,t-.055*i);s+=(t>=.055*i)*env(tt,120,9)*(.22*note(tt,f)+.065*note(tt,f*2.02))
    return s
make("nucleo",.7,pickup)
# hull hit - deeper metallic thump
def hit(t):
    noise=sosfilt(butter(2,[200,2800],fs=sr,btype="bandpass",output="sos"),rng.normal(size=len(t)))
    return .28*env(t,90,6)*np.sin(2*np.pi*(43*t+100*(1-np.exp(-t*15))/15))+.11*noise*env(t,100,9)
make("impacto",.9,hit)
# enemy destroyed - brief electrical crackle
def destroy(t):
    noise=sosfilt(butter(2,[500,5200],fs=sr,btype="bandpass",output="sos"),rng.normal(size=len(t)))
    return .18*noise*env(t,160,13)+.12*note(t,150)*env(t,90,16)
make("destruir",.48,destroy)
def motif(name,notes,d,step,decay):
    t=np.arange(int(sr*d))/sr;L=np.zeros_like(t);R=L.copy()
    for i,f in enumerate(notes):
        a=i*step;tt=np.maximum(0,t-a)
        s=(t>=a)*env(tt,70,decay)*(.18*note(tt,f)+.075*note(tt,f*2)+.02*note(tt,f*3))
        L+=s*(.80-.1*(i%3));R+=s*(.6+.13*(i%3))
    export(name,L,R)
motif("sector",[330,440,660,880],1.25,.12,3.9)
motif("victoria",[261.63,329.63,392,523.25,659.25,783.99],2.4,.13,2.9)
motif("gameover",[392,311.13,207.65,130.81],1.8,.20,3.6)
