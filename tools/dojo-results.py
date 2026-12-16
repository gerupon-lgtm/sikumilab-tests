"""Rebuild the three original cues. Requires FFmpeg with Flite, NumPy and SciPy."""
from pathlib import Path
import numpy as np
import subprocess as sp
from scipy import signal, ndimage
rate=44100
out=Path(__file__).resolve().parents[1]/'neko-punch/music'
def announcer(samples, name):
    # Original synthetic arcade calls. Accent the verb, let the last vowel fall.
    x=np.linspace(0,1,len(samples))
    curve={'fight':[1.03,1.09,1.19,1.14,.98,.91,.96],
           'win':[1.12,1.15,1.10,1.01,1.18,1.14,.92],
           'lose':[1.10,1.12,1.02,1.04,.99,.91,.97]}[name]
    step=np.interp(x,np.linspace(0,1,len(curve)),curve)
    v=np.interp(np.arange(len(x)),np.cumsum(1/step)-1,samples,right=0)
    # Keep consonants ahead of the music, with a narrow, slightly gritty tone.
    mid=signal.sosfilt(signal.butter(2,[1250,3650],fs=rate,btype='bandpass',output='sos'),v)
    v=signal.sosfilt(signal.butter(4,5300,fs=rate,output='sos'),v+.88*mid)
    env=np.sqrt(np.maximum(ndimage.uniform_filter1d(v*v,int(rate*.044)),0))
    v*=np.clip((v.std()/(env+1e-6))**.68,.42,3.4)
    if name!='fight':
        v*=np.interp(x,[0,.29,.50,1],[.83,.83,1.12,1.12])
    v=np.tanh(v*.54/v.std())
    v=np.round(v*511)/511
    v[-440:]*=np.linspace(1,0,440)
    return v

for name in ('fight','win','lose'):
    win=name=='win'
    line='Fight!' if name=='fight' else f'You {name}!'
    raw=sp.check_output(['ffmpeg','-v','error','-f','lavfi','-i',f'flite=text={line}:voice=rms','-ar',str(rate),'-f','f32le','-'])
    v=np.frombuffer(raw,dtype='<f4')
    ix=np.flatnonzero(abs(v)>.003)
    v=v[max(0,ix[0]-900):ix[-1]+1300]
    v=signal.sosfilt(signal.butter(2,[120,6600],btype='bandpass',fs=rate,output='sos'),v)
    v=signal.resample_poly(v,100,95 if win else 106)
    v=announcer(v,name)
    # Short, band-limited arcade announcer with a second quieter detuned voice.
    mix=np.zeros((int(rate*4.3),2))
    def put(w,t,pan=0):
        n=int(rate*t)
        mix[n:n+len(w)]+=w[:,None]*[1-pan,1+pan]
    put(v,.045)
    put(v*.125,.102,.2)
    put(signal.resample_poly(v,100,101)*.12,.057,-.2)
    voice=mix.copy()
    mix.fill(0)
    # Limit the voice independently. Neither the score nor its start time moves.
    voice=np.tanh(voice*1.08)
    active=voice[int(.065*rate):int(.045*rate)+len(v)]
    voice*=.276/active.std()
    if name=='fight':
        mix=voice[:int(rate*.745)]
        mix[-2205:]*=np.linspace(1,0,2205)[:,None]
        print(name,'voice',len(v)/rate)
        assert len(v)<rate*.62
        sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-b:a','160k',str(out/'fight.mp3')],input=mix.astype('<f4').tobytes(),check=True)
        continue
    beat=.39 if win else .34
    start=max(.69,.025+len(v)/rate)
    def note(at,midi,beats,vol,kind='horn',pan=0,fall=0):
        length=beat*beats
        t=np.arange(round((length+.24)*rate))/rate
        f=440*2**((midi-69)/12)
        pitch=f*2**((.065*np.sin(35*t)*np.minimum(1,t*3)-.24*np.exp(-t*78)-fall*np.clip((t-length*.48)/(.52*length),0,1)**2)/12)
        a=2*np.pi*np.cumsum(pitch)/rate
        if kind=='horn':
            w=np.sin(a)+.46*np.sin(2*a)+.23*np.sin(3*a)+.13*np.sin(4*a)+.075*np.sin(5*a)
            w*=.69+.31*np.exp(-6*t)
        if kind=='bell':
            w=(np.sin(a+1.05*np.sin(2*a)*np.exp(-11*t))+.13*np.sin(3.01*a))*np.exp(-3*t)
        if kind=='bass':
            w=(np.sin(a)+.36*np.sin(2*a)+.19*np.sin(3*a))*np.exp(-2*t)
        w*=vol*np.minimum(1,t/(.023 if kind=='horn' else .006))*np.exp(-np.maximum(0,t-length)*27)
        put(w,start+beat*at,pan)
    if win:
        # A ceremonial D minor call that droops on the last note.
        for at,d,root,triad in [(0,.62,38,[57,62,65]),(.75,.19,38,[57,62,65]),(1,.9,46,[58,62,69]),(2,.45,43,[58,62,67]),(2.5,.43,45,[57,61,64]),(3,2.55,38,[57,62,65])]:
            note(at,root,d,.24,'bass')
            for i,p in enumerate(triad):
                note(at,p,d,[.093,.12,.20][i],pan=[-.32,.3,0][i],fall=1.22 if at==3 else 0)
        note(3,50,2.52,.12,fall=1.22)
    else:
        # A regretful fall, then a playful upward answer over ii - V - I6/9.
        for at,p,d in [(0,76,.46),(.5,74,.46),(1,71,.72),(2,69,.47),(2.5,66,.41),(3,67,.73),(4,71,.38),(4.5,74,.39),(5,76,1.45)]:
            note(at,p,d,.34,'bell')
        for at,root,ch in [(0,45,[55,60,64]),(2,38,[54,60,64]),(4,43,[55,59,64,69])]:
            note(at,root,1.45,.29,'bass')
            for i,p in enumerate(ch):
                note(at+.5,p,.65,.114,'bell',(-1)**i*.36)
        note(5.5,79,1.42,.18,'bell',.26)
    mix=mix[:int(rate*(start+beat*(5.6 if win else 7)+.48))]
    for offset,amount in [(.064,.095),(.117,.082),(.18,.053),(.273,.036)]:
        n=int(rate*offset)
        mix[n:]+=mix[:-n,::-1]*amount
    mix=np.tanh(mix)*.64+voice[:len(mix)]
    mix[-4000:]*=np.linspace(1,0,4000)[:,None]
    print(name,'voice',len(v)/rate,'cue',len(mix)/rate,'rms dB',20*np.log10(mix.std()))
    sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-b:a','160k',str(out/(name+'.mp3'))],input=mix.astype('<f4').tobytes(),check=True)
