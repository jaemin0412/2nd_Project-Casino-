import * as THREE from 'three';
import { V, ParticleField, glowMaterial, smooth, clamp, groundAt, disposeVisual } from './CombatVisuals.js';
import { ImpactEffect } from './ImpactEffect.js';

function energyShell(color){
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{color:{value:new THREE.Color(color)},time:{value:0},strength:{value:0}},vertexShader:`varying vec3 vP;varying vec3 vN;varying vec3 vView;uniform float time,strength;void main(){vP=position;vN=normalize(normalMatrix*normal);float ripple=sin(position.y*13.+position.x*9.+time*7.)*sin(position.z*11.-time*4.);vec3 p=position+normal*ripple*.095*strength;vec4 mv=modelViewMatrix*vec4(p,1.);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform vec3 color;uniform float time;uniform float strength;varying vec3 vP;varying vec3 vN;varying vec3 vView;void main(){float rim=pow(1.-abs(dot(normalize(vN),normalize(vView))),2.5);float n=sin(vP.y*15.+sin(vP.x*19.+time*3.)*3.+sin(vP.z*13.-time*4.)*2.+time*7.)*.5+.5;float n2=sin(vP.x*17.+vP.z*11.+sin(vP.y*8.-time*4.)*3.)*.5+.5;float wisps=pow(n*n2,3.);float broken=smoothstep(.30,.73,n2);float a=(rim*.22*broken+wisps*.77)*strength;gl_FragColor=vec4(color*(.7+wisps*1.6),a);}`});
  return new THREE.Mesh(new THREE.SphereGeometry(1,24,18),mat);
}
export class GammaBurstEffect {
  constructor(group,rockGeometry){this.group=new THREE.Group();group.add(this.group);this.group.visible=false;this.aura=energyShell(0x39ff14);this.group.add(this.aura);this.fists=[energyShell(0xc8ff9b),energyShell(0xc8ff9b)];this.fists.forEach(f=>this.group.add(f));this.particles=new ParticleField(this.group,88,0x6dff47,.105);this.impact=new ImpactEffect(this.group,0x39ff14,rockGeometry);this.light=new THREE.PointLight(0x7fff39,0,6,2);this.group.add(this.light);
    this.levitating=new THREE.InstancedMesh(rockGeometry??new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0x747d63,roughness:.8}),12);this.levitating.frustumCulled=false;this.group.add(this.levitating);this.dummy=new THREE.Object3D();}
  start(context){this.group.visible=true;this.elapsed=0;this.charged=false;this.hit=false;this.impact.stop();this.origin=context.origin.clone();this.aura.visible=true;this.fists.forEach(f=>f.visible=true);this.levitating.visible=true;context.sound?.('gamma-roar',this.origin);}
  update(dt,context){const t=this.elapsed+=dt,charge=smooth((t-.25)/1.15),fade=Math.max(0,1-Math.max(0,t-1.7)/.7);const center=context.origin.clone().add(V(0,1.55,0));this.aura.position.copy(center);this.aura.scale.set(1.36+charge*.2,1.75+charge*.14,1.05+charge*.15);this.aura.material.uniforms.time.value=t;this.aura.material.uniforms.strength.value=charge*fade;this.light.position.copy(center);this.light.intensity=charge*fade*32;
    this.fists.forEach((f,i)=>{const target=context.hands?.[i]??center.clone().add(V(i?.7:-.7,.2,0));f.position.copy(target);f.scale.setScalar(.23+charge*.43);f.material.uniforms.time.value=t;f.material.uniforms.strength.value=charge*fade;});
    this.particles.material.opacity=charge*fade;this.particles.update(([a,b,c,d])=>{const angle=(a+t*.85*(.5+b))*Math.PI*2,r=.6+c*.95;return [center.x+Math.cos(angle)*r,context.origin.y+((b+t*.55)%1)*3.05,center.z+Math.sin(angle)*r];});
    this.levitating.visible=t<1.7;for(let i=0;i<12;i++){const a=i*2*Math.PI/12+t*.36,r=.8+(i%3)*.45;this.dummy.position.set(context.origin.x+Math.cos(a)*r,context.origin.y+.03+charge*(.2+(i%4)*.19),context.origin.z+Math.sin(a)*r);this.dummy.rotation.set(t*.8+i,i,t);this.dummy.scale.setScalar(.09+(i%3)*.035);this.dummy.updateMatrix();this.levitating.setMatrixAt(i,this.dummy.matrix);}this.levitating.instanceMatrix.needsUpdate=true;
    if(!this.charged&&t>=.5){this.charged=true;context.sound?.('gamma-charge',center);}
    if(!this.hit&&t>=1.7){this.hit=true;this.aura.visible=false;this.fists.forEach(f=>f.visible=false);this.levitating.visible=false;const target=groundAt(context.origin,context.room);this.impact.start(target,6);context.sound?.('gamma-impact',target);context.shake?.(.3);context.onImpact?.(target);}
    if(this.hit)this.impact.update(t-1.7);if(t>=3.2){this.stop();return false;}return true;
  }
  stop(){this.group.visible=false;this.impact.stop();this.light.intensity=0;}
  dispose(){disposeVisual(this.group);}
}
