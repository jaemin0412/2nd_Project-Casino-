import { bindAudioGain } from "../../../settings/audioMixer.js";
import * as THREE from 'three';
import { seeded } from './CombatVisuals.js';

const SOUND={
  'fire-charge':[.65,160,260,.28],'fire-launch':[.72,110,60,.72],'fire-impact':[1.15,93,38,.8],
  storm:[1.25,42,29,.52],'electric-charge':[.75,180,520,.64],'kirin-fall':[.42,420,82,.45],thunder:[1.45,75,30,.94],
  'gamma-roar':[.65,65,47,.52],'gamma-charge':[1.2,45,100,.75],'gamma-impact':[1.5,83,28,.94],
  'nano-reactor':[.20,120,350,.52],'nano-particles':[.55,380,720,.40],'nano-metal':[.23,135,65,.65],'nano-helmet':[.32,180,85,.65],'nano-online':[.25,420,920,.52],
  'armor-open':[.35,160,58,.55],'missile-charge':[.17,280,740,.48],'missile-launch':[.18,430,105,.55],'missile-explosion':[.25,85,39,.77],'missile-big':[.58,78,28,.87],'armor-close':[.26,140,60,.60],
  'infinity-equip':[.38,240,650,.45],'infinity-charge':[1.05,120,650,.50],'infinity-snap':[.075,1600,700,.88],'infinity-burst':[.85,150,31,.94],'infinity-shockwave':[.9,55,27,.73],'infinity-dissolve':[.48,690,210,.38],
};

function synthesize(context,name){const [duration,start,end,level]=SOUND[name];const rate=context.sampleRate,n=Math.round(duration*rate),buffer=context.createBuffer(1,n,rate),samples=buffer.getChannelData(0),random=seeded(name.length*187+name.charCodeAt(0));let phase=0,slow=0,fast=0;for(let i=0;i<n;i++){const t=i/rate,p=t/duration,r=random()*2-1;slow+=(r-slow)*.032;fast+=(r-fast)*.28;phase+=2*Math.PI*(start*Math.pow(end/start,p))/rate;const rising=name.includes('charge')||name==='storm'||name==='nano-particles'||name==='nano-online';const envelope=rising?Math.sin(Math.PI*p)*(.3+.7*p):Math.min(1,t/.012)*Math.pow(1-p,2.2);const crack=name==='infinity-snap'?((fast-slow)*1.9+slow*.1):(name==='thunder'||name.includes('impact')||name.includes('explosion')||name==='missile-big')?((fast-slow)*.73+slow*.9):((fast-slow)*.52);samples[i]=Math.tanh((Math.sin(phase)*.64+Math.sin(phase*1.99)*.12+crack)*envelope*level);}
  return buffer;
}

export class CombatAudio {
  constructor(camera){this.listener=new THREE.AudioListener();bindAudioGain(this.listener.gain, 'character');camera.add(this.listener);this.buffers=new Map();this.sources=new Set();this.disposed=false;}
  unlock(){const ctx=this.listener.context;if(ctx.state==='suspended')ctx.resume().catch(()=>{});}
  async preload(){const loader=new THREE.AudioLoader();const pairs=[['fire-launch','/audio/sfx/sasuke-fireball.mp3'],['gamma-roar','/audio/sfx/hulk-shout.mp3'],['gamma-impact','/audio/sfx/hulk-land.mp3'],['electric-charge','/audio/sfx/chidori-electricity.wav']];await Promise.all(pairs.map(async([name,url])=>{try{const b=await loader.loadAsync(url);if(!this.disposed)this.buffers.set(name,b);}catch{/* Synthesized fallback. */}}));}
  play(name,position,scene){if(this.disposed||!SOUND[name]||!position)return;this.unlock();let buffer=this.buffers.get(name);if(!buffer){buffer=synthesize(this.listener.context,name);this.buffers.set(name,buffer);}const audio=new THREE.PositionalAudio(this.listener);audio.setBuffer(buffer);audio.setRefDistance(2.8);audio.setMaxDistance(26);audio.setRolloffFactor(1.2);audio.setVolume(name==='fire-launch'?.8:name.includes('impact')||name==='thunder'?.82:.6);audio.position.copy(position);scene.add(audio);this.sources.add(audio);const offset=name==='gamma-roar'&&buffer.duration>3?.46:name==='gamma-impact'&&buffer.duration>3?.06:0;audio.offset=offset;if(name==='gamma-roar')audio.duration=Math.min(.95,buffer.duration-offset);if(name==='gamma-impact')audio.duration=Math.min(1.5,buffer.duration-offset);try{audio.play();const previous=audio.source?.onended;if(audio.source)audio.source.onended=()=>{previous?.call(audio.source);this.release(audio);};}catch{this.release(audio);}}
  release(audio){if(!this.sources.has(audio))return;this.sources.delete(audio);if(audio.isPlaying)try{audio.stop();}catch{}audio.disconnect();audio.removeFromParent();}
  stop(){for(const audio of Array.from(this.sources))this.release(audio);}
  dispose(){this.disposed=true;this.stop();this.listener.removeFromParent();this.buffers.clear();}
}
