"""Rebuild the approved Ready! voice with FFmpeg/Flite rms, NumPy and SciPy."""
import numpy as np
from scipy import signal,ndimage
from scipy.interpolate import PchipInterpolator
import subprocess as sp
from pathlib import Path
rate=44100
def write(path,v,br='256k',title=''):
 assert np.max(np.abs(v))<.97 and np.isfinite(v).all()
 sp.run(['ffmpeg','-y','-v','error','-f','f32le','-ac','2','-ar','44100','-i','-','-map_metadata','-1','-metadata','title='+title,'-metadata','album=ねこぱんち道場','-codec:a','libmp3lame','-b:a',br,path],input=v.astype('<f4').tobytes(),check=True)
def frame(t):return int(round(t*rate))
def speaker():
 # The same Flite voice, with a non-final reading of Ready.
 line="flite=text='Ready, fight!':voice=rms"
 raw=sp.check_output(['ffmpeg','-v','error','-f','lavfi','-i',line,'-ar','44100','-f','f32le','-'])
 clean=np.frombuffer(raw,'<f4').astype(float)[:frame(.605)]
 pulses=signal.find_peaks(clean,distance=320)[0]
 pulses=pulses[(pulses>frame(.117))&(pulses<frame(.59))]
 # Stretch vowel cycles with overlapping windows, keeping the 'r' and 'd' brief.
 # Clocks given after the original announcer's slight pitch lift.
 pitch=PchipInterpolator([0,.08,.15,.24,.315,.36,.43,.57,.72,.88,1.,1.085,1.14,1.21],
                         [111,128,133,122,107,112,117,123,122,120,124,128,119,96])
 source=PchipInterpolator([0,.08,.16,.259,.321,.369,.421,.5,.71,.916,1.055,1.093,1.165,1.21],
                           [.107,.181,.212,.262,.324,.375,.407,.422,.440,.459,.478,.495,.565,.604])
 y=np.zeros(frame(1.21));norm=np.zeros_like(y)
 outp=0.
 while outp < 1.205:
  center=frame(outp)
  per=rate/(pitch(outp)*(1+.004*np.sin(2*np.pi*4.25*outp+.6)))
  distance=np.arange(-int(per),int(per)+1)
  weight=.5+.5*np.cos(np.pi*distance/per)
  src=rate*source(outp)
  k=np.searchsorted(pulses,src)
  k=np.clip(k,1,len(pulses)-1)
  p,q=pulses[k-1:k+1]
  frac=np.clip((src-p)/(q-p),0,1)
  if .305<outp<.399:frac=float(frac>.5)
  index=center+distance
  ok=(index>=0)&(index<len(y))
  # Keep the original speaker's formant shift and transient edge.
  offset=distance*1.12
  cycle=(1-frac)*np.interp(p+offset,np.arange(len(clean)),clean)+frac*np.interp(q+offset,np.arange(len(clean)),clean)
  y[index[ok]]+=weight[ok]*cycle[ok]
  norm[index[ok]]+=weight[ok]
  outp+=per/rate
 y/=np.maximum(norm,1e-6)
 # Replicate the dojo's announcer EQ, soft clip, 10-bit voice and detuned double.
 v=signal.sosfilt(signal.butter(2,[120,6600],btype='bandpass',fs=rate,output='sos'),y)
 mid=signal.sosfilt(signal.butter(2,[1250,3650],fs=rate,btype='bandpass',output='sos'),v)
 v=signal.sosfilt(signal.butter(4,5300,fs=rate,output='sos'),v+.88*mid)
 env=np.sqrt(np.maximum(ndimage.uniform_filter1d(v*v,int(rate*.044)),0))
 v*=np.clip((v.std()/(env+1e-6))**.68,.42,3.4)
 v=np.round(np.tanh(v*.54/v.std())*511)/511
 t=np.arange(len(v))/rate
 v*=np.interp(t,[0,.023,.08,.32,.42,.63,.87,1.05,1.10,1.17,1.21],[0,.81,1.09,1.02,1.02,.98,.95,.95,.8,.13,0])
 voice=np.zeros((frame(1.34),2))
 def put(w,t,pan=0):
  n=int(rate*t)
  voice[n:n+len(w)]+=w[:,None]*[1-pan,1+pan]
 put(v,.045);put(v*.125,.102,.2);put(signal.resample_poly(v,100,101)*.12,.057,-.2)
 voice=np.tanh(voice*1.08)
 voice*=.276/voice[frame(.065):frame(.045)+len(v)].std()
 return voice

if __name__=='__main__':
 out=Path(__file__).resolve().parents[1]/'neko-punch/music/ready.mp3'
 write(str(out),speaker(),'160k','Ready!')
