// Prepare one heavy footstep with an impact and a room-like decay at load time.
export async function prepareHulkStep(buffer) {
  const rate=buffer.sampleRate;
  const render=new OfflineAudioContext(2,Math.ceil(rate*1.65),rate);
  const source=render.createBufferSource();
  source.buffer=buffer;
  source.playbackRate.value=.87;

  const bass=render.createBiquadFilter();
  bass.type='lowshelf';bass.frequency.value=165;bass.gain.value=9;
  const lowpass=render.createBiquadFilter();
  lowpass.type='lowpass';lowpass.frequency.value=4200;lowpass.Q.value=.55;
  source.connect(bass).connect(lowpass);

  const dry=render.createGain();dry.gain.value=1.25;
  lowpass.connect(dry).connect(render.destination);

  const reverb=render.createConvolver();
  const impulse=render.createBuffer(2,Math.floor(rate*1.4),rate);
  let seed=3911;
  for(let channel=0;channel<2;channel++){
    const samples=impulse.getChannelData(channel);let filtered=0;
    for(let i=0;i<samples.length;i++){
      const time=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      filtered+=((seed/2147483648-1)-filtered)*.17;
      samples[i]=filtered*Math.exp(-3.8*time);
    }
    for(const [time,strength] of [[.035,.55],[.078,.38],[.14,.25],[.23,.13]]){
      const at=Math.round((time+channel*.007)*rate);samples[at]+=strength;
    }
  }
  reverb.buffer=impulse;
  const wet=render.createGain();wet.gain.value=.95;
  lowpass.connect(reverb).connect(wet).connect(render.destination);

  // Short downward bass sweep gives each foot plant its own impact.
  const thump=render.createOscillator();thump.type='sine';
  thump.frequency.setValueAtTime(92,0);thump.frequency.exponentialRampToValueAtTime(43,.25);
  const thumpGain=render.createGain();thumpGain.gain.setValueAtTime(0,0);thumpGain.gain.linearRampToValueAtTime(.54,.012);thumpGain.gain.exponentialRampToValueAtTime(.001,.36);
  thump.connect(thumpGain).connect(render.destination);
  thumpGain.connect(reverb);
  thump.start(0);thump.stop(.38);
  source.start(0,0,Math.min(.62,buffer.duration));

  const result=await render.startRendering();
  let peak=0;
  for(let channel=0;channel<result.numberOfChannels;channel++)for(const sample of result.getChannelData(channel))peak=Math.max(peak,Math.abs(sample));
  const scale=peak>0?.94/peak:1;
  for(let channel=0;channel<result.numberOfChannels;channel++){
    const samples=result.getChannelData(channel);
    for(let i=0;i<samples.length;i++)samples[i]*=scale;
  }
  return result;
}
