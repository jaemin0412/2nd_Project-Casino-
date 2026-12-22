import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, seeded, glowMaterial, cloudTexture, ParticleField, smooth, clamp, forward, groundAt, disposeVisual } from './CombatVisuals.js';
import { ImpactEffect } from './ImpactEffect.js';

// A lightning-built serpentine silhouette: skull, open jaws, horns, whiskers,
// spine, ribs, branching limbs and trailing electrical filaments.
function makeDragon(group){
  const root=new THREE.Group();group.add(root);const random=seeded(178);const core=glowMaterial(0xaadfff,.65),blue=glowMaterial(0x208aff,.26),white=glowMaterial(0xffffff,1);
  function bolt(points,width=.035,jitter=.06){
    const line=[];for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];line.push(a);for(let j=1;j<=3;j++){const k=j/4;line.push(a.clone().lerp(b,k).add(V((random()-.5)*jitter,(random()-.5)*jitter,(random()-.5)*jitter)));}}line.push(points.at(-1));
    const curve=new THREE.CatmullRomCurve3(line);const n=Math.min(100,line.length*2);root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,n,width,4,false),core));root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,n,width*1.9,4,false),blue));
  }
  const center=[];for(let i=0;i<=16;i++){const t=i/16;center.push(V(Math.sin(t*Math.PI*2.5)*1.02*(1-t*.5),Math.sin(t*5.4)*.27-t*.15,-t*6.7));}
  bolt(center,.057,.14);for(let k=0;k<5;k++){const a=k*2*Math.PI/5;const spine=center.map((p,i)=>p.clone().add(V(Math.cos(a+i*.23)*(.28-i*.01),Math.sin(a+i*.23)*(.28-i*.01),0)));bolt(spine,.018,.19);}
  for(let i=1;i<13;i++){const p=center[i],s=1-i/19;for(const side of [-1,1]){bolt([p,p.clone().add(V(side*.35*s,.18*s,0)),p.clone().add(V(side*.58*s,-.05,-.14))],.022,.12);}}
  bolt([V(0,0,-.3),V(-.34,.24,.1),V(-.39,.18,.63),V(-.21,.09,.92),V(.21,.09,.92),V(.39,.18,.63),V(.34,.24,.1),V(0,0,-.3)],.075,.045);
  bolt([V(-.36,.16,.61),V(-.23,-.13,.73),V(0,-.21,.97),V(.23,-.13,.73),V(.36,.16,.61)],.065,.04);
  for(const side of [-1,1]){bolt([V(side*.31,.23,.18),V(side*.44,.52,-.06),V(side*.76,.75,-.42),V(side*.63,.98,-.63)],.045,.05);bolt([V(side*.28,.09,.76),V(side*.66,.05,1.0),V(side*.99,.34,.82)],.023,.07);bolt([V(side*.21,-.03,.70),V(side*.47,-.22,.91),V(side*.75,-.18,1.15)],.018,.08);
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.085,10,6),white);eye.position.set(side*.29,.21,.66);root.add(eye);
    for(const z of [-1.15,-2.9]){const p=center[Math.round(-z/6.7*16)];bolt([p,p.clone().add(V(side*.65,-.25,.1)),p.clone().add(V(side*.95,-.66,.35)),p.clone().add(V(side*1.15,-.91,.62))],.045,.08);for(let j=0;j<3;j++)bolt([p.clone().add(V(side*.95,-.66,.35)),p.clone().add(V(side*(1.15+j*.09),-.97,.66+j*.09))],.025,.04);}
  }
  bolt([V(-.20,-.05,.88),V(0,-.05,1.05),V(.2,-.05,.88)],.056,.04);
  for(const material of [core,blue,white]){const meshes=root.children.filter(o=>o.isMesh&&o.material===material);if(meshes.length>1){const geometries=meshes.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix);});const merged=mergeGeometries(geometries);for(const g of geometries)g.dispose();for(const o of meshes){o.geometry.dispose();root.remove(o);}if(merged)root.add(new THREE.Mesh(merged,material));}}
// A hollow crackling head surface gives the lightning creature a readable
  // muzzle, brow and cheek silhouette from either side of the caster.
  const surfaceMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{time:{value:0}},vertexShader:'varying vec3 vP;varying vec3 vN;varying vec3 vView;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',fragmentShader:`varying vec3 vP;varying vec3 vN;varying vec3 vView;uniform float time;void main(){float strand=sin(vP.z*24.+sin(vP.x*31.+time*5.)*3.+sin(vP.y*23.-time*7.)*2.)*.5+.5;float fork=sin(vP.x*38.+vP.y*27.+sin(vP.z*29.)*2.-time*9.)*.5+.5;float edge=pow(1.-abs(dot(normalize(vN),normalize(vView))),2.);float electric=pow(strand,6.)*.75+pow(fork,9.)*.4;gl_FragColor=vec4(mix(vec3(.035,.33,1.),vec3(.87,1.,1.),electric),min(.86,electric*.75+edge*.28+.045));}`});
  function headSurface(rings){const verts=[],indices=[],segments=18;for(let k=0;k<rings.length;k++){const [z,y,rx,ry]=rings[k];for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2;verts.push(Math.cos(a)*rx,y+Math.sin(a)*ry,z);if(k>0){const a0=(k-1)*segments+i,b0=(k-1)*segments+(i+1)%segments,c0=k*segments+i,d0=k*segments+(i+1)%segments;indices.push(a0,c0,b0,b0,c0,d0);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();root.add(new THREE.Mesh(g,surfaceMaterial));}
  headSurface([[-.2,.10,.10,.12],[.05,.14,.34,.27],[.34,.19,.41,.28],[.63,.11,.30,.17],[.96,.06,.21,.10],[1.08,.04,.06,.045]]);
  headSurface([[.07,-.10,.12,.06],[.30,-.15,.30,.09],[.62,-.22,.24,.06],[.96,-.19,.14,.036]]);
  const sparks=new ParticleField(root,92,0xa3e4ff,.11);return {root,core,blue,white,surfaceMaterial,sparks,center};
}

export class KirinEffect {
  constructor(group,rockGeometry){this.group=new THREE.Group();group.add(this.group);this.group.visible=false;this.storm=new THREE.Group();this.group.add(this.storm);const cloud=cloudTexture(),random=seeded(600);this.clouds=[];
    for(let i=0;i<12;i++){const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:cloud,color:0x171e34,transparent:true,opacity:.88,depthWrite:false}));const a=i*Math.PI*2/12,r=.65+random()*1.35;sprite.position.set(Math.cos(a)*r,(random()-.5)*.25,Math.sin(a)*r);sprite.scale.set(3.2+random(),1.9+random(),1);this.storm.add(sprite);this.clouds.push(sprite);}
    this.stormLight=new THREE.PointLight(0x78baff,0,9,2);this.storm.add(this.stormLight);this.dragon=makeDragon(this.group);this.impact=new ImpactEffect(this.group,0x68bcff,rockGeometry);this.bolts=new ParticleField(this.storm,32,0xc8f5ff,.12);this.cloudArcData=new Float32Array(6*8*6);const arcGeometry=new THREE.BufferGeometry();arcGeometry.setAttribute('position',new THREE.BufferAttribute(this.cloudArcData,3).setUsage(THREE.DynamicDrawUsage));this.cloudArcs=new THREE.LineSegments(arcGeometry,new THREE.LineBasicMaterial({color:0xd2efff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));this.storm.add(this.cloudArcs);
  }
  start(context){this.group.visible=true;this.elapsed=0;this.hit=false;this.impact.stop();this.dragon.root.visible=false;this.storm.visible=true;this.target=groundAt(context.origin.clone().addScaledVector(forward(context.yaw),3.8),context.room);this.target.y=context.origin.y;this.height=clamp((context.room?.size?.height??10)-this.target.y-.75,.65,10);this.scale=clamp(this.height/7.9,.1,1.7);this.storm.position.copy(this.target).add(V(0,this.height,0));this.storm.scale.setScalar(this.scale);context.sound?.('storm',this.storm.position);}
  update(dt,context){const t=this.elapsed+=dt;const charge=smooth((t-.1)/1.1);this.storm.rotation.y+=dt*.6;this.stormLight.intensity=(8+Math.abs(Math.sin(t*44))*18)*charge;this.clouds.forEach(s=>s.material.opacity=smooth(t/.4)*Math.max(0,1-Math.max(0,t-1.7)/1.1)*.9);this.bolts.update(([a,b,c,d])=>{const angle=a*6.28;return [Math.cos(angle)*b*2,(c-.5)*.5,Math.sin(angle)*b*2];});const flicker= Math.floor(t*14);if(this.lastFlicker!==flicker){this.lastFlicker=flicker;const random=seeded(541+flicker);let index=0;for(let k=0;k<6;k++){let last=V((random()-.5)*3,(random()-.5)*.3,(random()-.5)*3);for(let j=0;j<8;j++){const next=last.clone().add(V((random()-.5)*.48,(random()-.5)*.22,(random()-.5)*.48));this.cloudArcData.set(last.toArray(),index);this.cloudArcData.set(next.toArray(),index+3);index+=6;last=next;}}this.cloudArcs.geometry.attributes.position.needsUpdate=true;}this.cloudArcs.material.opacity=t<1.7?charge*(Math.sin(t*51)>.2?.9:.12):0;
    if(t>=.6&&t<1.7){const dragon=this.dragon;dragon.root.visible=true;const grow=smooth((t-.6)/.7),fall=smooth((t-1.3)/.4);dragon.root.scale.setScalar(Math.max(.01,grow*this.scale));dragon.root.position.copy(this.target).add(V(0,Math.max(1.05*this.scale*Math.sin(Math.PI/2*fall)+.05,Math.min(this.height*(1-fall)-.5*this.scale+1.05*this.scale*fall,this.height-6.7*this.scale*Math.sin(Math.PI/2*fall))),0));dragon.root.rotation.set(Math.PI/2*fall,context.yaw+Math.PI+.55*(1-fall),0);dragon.surfaceMaterial.uniforms.time.value=t;dragon.core.opacity=.52+.25*Math.abs(Math.sin(t*35));dragon.blue.opacity=.15+.20*Math.abs(Math.sin(t*24));dragon.sparks.update(([a,b,c,d])=>{const p=dragon.center[Math.min(dragon.center.length-1,Math.floor(a*dragon.center.length))];const angle=(b+t*2)*6.28;return [p.x+Math.cos(angle)*(.2+c*.6),p.y+Math.sin(angle)*(.2+c*.6),p.z+(d-.5)*.25];});}
    if(!this.charged&&t>=.6){this.charged=true;context.sound?.('electric-charge',this.storm.position);}if(!this.falling&&t>=1.3){this.falling=true;context.sound?.('kirin-fall',this.storm.position);}
    if(!this.hit&&t>=1.7){this.hit=true;this.dragon.root.visible=false;this.impact.start(this.target,6);context.sound?.('thunder',this.target);context.shake?.(.25);}
    if(this.hit)this.impact.update(t-1.7);if(t>=3.2){this.stop();return false;}return true;
  }
  stop(){this.group.visible=false;this.dragon.root.visible=false;this.impact.stop();this.stormLight.intensity=0;this.charged=false;this.falling=false;}
  dispose(){disposeVisual(this.group);}
}
