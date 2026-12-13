'use strict';
// One acoustic pulse per cycle. A short, damped throat resonance and filtered
// breath noise keep the pulse audible even on a speaker that rolls off bass.
const Purr = (() => {
  const tau = 2*Math.PI;
  function air(t,seconds) {
    const x = Math.sin(tau*t/seconds);
    return .18 + (.76 + .06*x) * Math.pow(Math.abs(x),.46);
  }
  function original(freq,breath,harm) {
    const rate = 24000;
    const cycles = Math.round(freq * breath * Math.max(2,Math.round(6/breath)));
    const frames = Math.round(rate*cycles/freq);
    const samples = new Float32Array(frames);
    const seconds = cycles / freq;
    const breaths = Math.round(seconds/breath);
    const actual = seconds/breaths;
    let seed=123477,low=0,high=0,random=0,dc=0,peak=.05;
    for(let i=0;i<frames;i++){
      seed = (Math.imul(seed,1664525)+1013904223)>>>0;
      const noise = seed/2147483648-1;
      low+=.055*(noise-low); high+=.36*(noise-high);
      random+=.003*(noise-random);
      const time=i/frames*seconds, wave=tau*time/actual;
      const inhale=Math.sin(wave);
      const env=air(time,actual);
      const x=time*freq%1;
      const a=x*tau;
      const body=.33*Math.sin(a)+.23*Math.sin(2*a-.32)+.21*Math.sin(3*a-.51);
      const attack=Math.min(1,x*40)*(1-x);
      const phase=1+.064*inhale+.019*Math.sin(3*tau*time/seconds)+.22*random;
      const r=phase*x/freq;
      const thrum=attack*(Math.sin(tau*113*r)*Math.exp(-82*r)*1.32
        +Math.sin(tau*231*r)*Math.exp(-135*r)+.65*Math.sin(tau*382*r)*Math.exp(-160*r)
        +.32*Math.sin(tau*630*r)*Math.exp(-225*r));
      const airNoise=(high-low)*(.07+.13*Math.abs(inhale)+.40*attack*Math.exp(-70*r)) + low*.56;
      const s=env*(body*(1-.44*harm)+harm*(thrum+airNoise)+low*.055)*(1+.77*random);
      dc+=.002*(s-dc);
      samples[i]=Math.tanh((s-dc)*1.22);
      peak=Math.max(peak,Math.abs(samples[i]));
    }
    for(let i=0;i<frames;i++) samples[i]*=.9/peak*Math.min(1,i/55,(frames-i-1)/55);
    return {samples,rate,actual,speed:frames/(rate*seconds)};
  }
  // Keep the old signal bit-for-bit for comparisons. In the soft voice,
  // the resonances span most of a cycle even when the pulse rate is low.
  function render(freq,breath,harm,tone='deep') {
    if(tone==='original')return original(freq,breath,harm);
    const deep=tone==='deep';
    const rate=24000, breaths=Math.max(2,Math.round(6/breath));
    const cycles=Math.round(freq*breath*breaths), seconds=cycles/freq;
    const frames=Math.round(rate*seconds), actual=seconds/breaths;
    const samples=new Float32Array(frames);
    let seed=123477, rumble=0, breeze=0, drift=0, dc=0, round1=0, round2=0, wool=0, peak=.05;
    for(let i=0;i<frames;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      rumble+=.046*(noise-rumble);
      breeze+=.124*(noise-breeze);
      drift+=.0015*(noise-drift);
      const t=i/frames*seconds, inhale=Math.sin(tau*t/actual);
      const env=.23+(.71+.06*inhale)*Math.pow(Math.abs(inhale),.52);
      const x=t*freq%1, a=tau*x;
      const body=.29*Math.sin(a)+.16*Math.sin(2*a-.32)+.125*Math.sin(3*a-.51);
      // Smooth onset and release. Keep the filter memory across pulse boundaries.
      const onset=1-Math.exp(-((12*x)**2));
      const end=1-Math.exp(-((6*(1-x))**2));
      const pulse=onset*end*Math.exp(-2.9*x);
      const r=x/freq*(1+.058*inhale+.022*Math.sin(3*tau*t/seconds)+.21*drift);
      const throat=Math.sin(tau*111*r)+.76*Math.sin(tau*207*r+.33)
        +.33*Math.sin(tau*316*r+.59)+.11*Math.sin(tau*451*r);
      const airNoise=(breeze-rumble)*(.105+.18*pulse)+rumble*(.46+.28*pulse);
      const s=env*(body*(1-.48*harm)+harm*(pulse*throat*.99+airNoise)+.035*rumble)*(1+.9*drift);
      dc+=.0012*(s-dc);
      round1+=(deep ? .087 : .166)*(Math.tanh((s-dc)*1.24)-round1);
      round2+=(deep ? .087 : .166)*(round1-round2);
      // Add a low, rounded third pole only for the muffled comparison.
      wool+=.053*(round2-wool);
      samples[i]=deep ? wool : round2;
      peak=Math.max(peak,Math.abs(samples[i]));
    }
    // Fade only the loop seam, leaving the middle of each breath intact.
    for(let i=0;i<frames;i++)samples[i]*=.9/peak*Math.min(1,i/170,(frames-i-1)/170);
    return {samples,rate,actual,speed:frames/(rate*seconds)};
  }
  // Round absolute pulse times, not period-by-period, to avoid carrying errors.
  function pattern(freq,mode,breath,follow,first=0,count=Math.round(freq*1.2)){
    const periods=[], step=1000/freq;
    for(let n=first;n<first+count;n++){
      const total=Math.round((n+1)*step)-Math.round(n*step);
      const depth=follow ? .32+.68*air(n/freq,breath):1;
      const on=Math.max(1,Math.min(total-1,Math.round(total*[.25,.5,.75][mode]*depth)));
      periods.push(on,total-on);
    }
    // Android implementations can drop the last pause.
    return periods.slice(0,-1);
  }
  // Cycle boundaries integrated from the frequency trajectory used for
  // the approved synthesis. Absolute loop times avoid rounding drift.
  const monakaMs=4800;
  const markers=[
    0,43,87,131,176,220,264,308,352,396,441,485,530,574,619,
    663,708,752,797,841,885,927,970,1012,1055,1097,1140,1182,1225,1267,
    1309,1352,1394,1437,1480,1523,1566,1608,1652,1697,1742,1786,1830,1875,1919,
    1963,2008,2053,2098,2143,2188,2232,2277,2322,2366,2409,2451,2494,2537,2579,
    2621,2664,2706,2749,2791,2833,2876,2918,2960,3002,3045,3087,3130,3173,3216,
    3260,3304,3348,3393,3437,3481,3526,3571,3615,3660,3705,3750,3795,3840,3885,
    3928,3971,4013,4056,4099,4141,4184,4226,4269,4312,4354,4397,4439,4482,4524,
    4566,4608,4651,4693,4736
  ];
  function monakaTime(index){
    return Math.floor(index/markers.length)*monakaMs+markers[index%markers.length];
  }
  function monakaNext(ms){
    const elapsed=Math.max(0,ms), lap=Math.floor(elapsed/monakaMs);
    const i=markers.findIndex(t=>t>=elapsed-lap*monakaMs);
    return lap*markers.length+(i<0?markers.length:i);
  }
  function monakaPattern(mode,follow,first=0,count=23){
    const pattern=[];
    for(let n=first;n<first+count;n++){
      const t=monakaTime(n), total=monakaTime(n+1)-t;
      const depth=follow ? .32+.68*air(t/1000,1.6) : 1;
      // The final gap includes the residual fraction of a cycle in the fade.
      const on=Math.round(Math.min(45,total)*[.25,.5,.75][mode]*depth);
      pattern.push(on,total-on);
    }
    return pattern.slice(0,-1);
  }
  return {render,pattern,air,monakaTime,monakaNext,monakaPattern,monakaMs};
})();
if(typeof module!=='undefined') module.exports=Purr;
