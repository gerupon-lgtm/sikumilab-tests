'use strict';
// One acoustic pulse per cycle. A short, damped throat resonance and filtered
// breath noise keep the pulse audible even on a speaker that rolls off bass.
const Purr = (() => {
  const tau = 2*Math.PI;
  function air(t,seconds) {
    const x = Math.sin(tau*t/seconds);
    return .18 + (.76 + .06*x) * Math.pow(Math.abs(x),.46);
  }
  function render(freq,breath,harm) {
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
  return {render,pattern,air};
})();
if(typeof module!=='undefined') module.exports=Purr;
