import * as THREE from 'three';
import { V, seeded, softTexture, glowMaterial, ParticleField, makeRing, smooth, clamp } from './CombatVisuals.js';

export class ImpactEffect {
  constructor(group,color,rockGeometry,rockMaterial){
    this.group=new THREE.Group();group.add(this.group);this.group.visible=false;
    this.rings=[makeRing(color,.026),makeRing(0xffffff,.014),makeRing(color,.055)];this.rings.forEach(r=>this.group.add(r));
    const random=seeded(774);const vertices=[];
    for(let i=0;i<13;i++){let a=i*2*Math.PI/13+(random()-.5)*.22,previous=V();for(let j=1;j<=7;j++){const radius=j/7*4,point=V(Math.cos(a)*radius,.035,Math.sin(a)*radius);vertices.push(...previous.toArray(),...point.toArray());if(j>1&&random()>.35){const b=a+(random()-.5)*1.3;const extra=point.clone().add(V(Math.cos(b)*.55,.002,Math.sin(b)*.55));vertices.push(...point.toArray(),...extra.toArray());}previous=point;a+=(random()-.5)*.2;}}
    const crackGeo=new THREE.BufferGeometry();crackGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));this.cracks=new THREE.LineSegments(crackGeo,new THREE.LineBasicMaterial({color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));this.group.add(this.cracks);
const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');ctx.lineJoin='round';ctx.lineCap='round';const tint='#'+new THREE.Color(color).getHexString();const draw=new Path2D();
    for(let i=0;i<vertices.length;i+=6){draw.moveTo(256+vertices[i]*60,256+vertices[i+2]*60);draw.lineTo(256+vertices[i+3]*60,256+vertices[i+5]*60);}
    ctx.strokeStyle='rgba(8,5,3,.9)';ctx.lineWidth=9;ctx.stroke(draw);ctx.shadowColor=tint;ctx.shadowBlur=8;ctx.strokeStyle=tint;ctx.lineWidth=2.0;ctx.stroke(draw);ctx.shadowBlur=0;ctx.strokeStyle='rgba(255,255,255,.48)';ctx.lineWidth=.65;ctx.stroke(draw);
    const tex=new THREE.CanvasTexture(canvas);this.crackSurface=new THREE.Mesh(new THREE.PlaneGeometry(8.5,8.5),new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false}));this.crackSurface.rotation.x=-Math.PI/2;this.crackSurface.position.y=.025;this.group.add(this.crackSurface);this.cracks.visible=false;
    this.flash=new THREE.Sprite(new THREE.SpriteMaterial({map:softTexture(),color:0xffffff,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));this.flash.position.y=.35;this.group.add(this.flash);this.light=new THREE.PointLight(color,0,8,2);this.light.position.y=.55;this.group.add(this.light);
    this.sparks=new ParticleField(this.group,74,color,.11);this.dust=new ParticleField(this.group,45,0xb9a99a,.5);this.dust.material.blending=THREE.NormalBlending;
    this.debris=new THREE.InstancedMesh(rockGeometry??new THREE.IcosahedronGeometry(1,1),rockMaterial??new THREE.MeshStandardMaterial({color:0x797069,roughness:.88}),22);this.debris.frustumCulled=false;this.group.add(this.debris);
    this.seeds=Array.from({length:22},()=>[random(),random(),random(),random()]);this.dummy=new THREE.Object3D();
  }
  start(position,radius=6,ground=true){this.group.position.copy(position);this.group.visible=true;this.radius=radius;this.ground=ground;this.crackSurface.visible=ground;this.rings.forEach(r=>r.visible=ground);this.debris.visible=ground;this.update(0);}
  update(age){if(!this.group.visible)return;const t=clamp(age,0,1.5),fade=Math.max(0,1-t/1.5);this.flash.scale.setScalar(.85+smooth(t/.2)*5.5);this.flash.material.opacity=Math.max(0,1-t/.19)*.98;this.light.intensity=Math.max(0,1-t/.23)*70;
    this.rings.forEach((r,i)=>{const q=clamp((t-i*.06)/.79,0,1);r.scale.setScalar(Math.max(.08,q*this.radius));r.position.y=.045+i*.035;r.material.uniforms.opacity.value=q>0?(1-q)*.95:0;r.material.uniforms.time.value=t;});
    this.crackSurface.material.opacity=smooth(t/.12)*fade*.95;this.crackSurface.scale.setScalar(Math.min(1,this.radius/6));
    this.sparks.material.opacity=fade;this.sparks.update(([a,b,c,d])=>{const angle=a*Math.PI*2,r=(.3+b*this.radius)*smooth(t/.85);return [Math.cos(angle)*r,this.ground?Math.max(.05,(1+c*3)*t-2.5*t*t):(c-.5)*r*1.7,Math.sin(angle)*r];});
    this.dust.material.opacity=fade*.45;this.dust.update(([a,b,c,d])=>{const angle=a*Math.PI*2,r=(.3+b*this.radius)*smooth(t/.7);return [Math.cos(angle)*r,this.ground?.08+c*.55*t:(c-.5)*r*.9,Math.sin(angle)*r];});
    this.seeds.forEach(([a,b,c,d],i)=>{const angle=a*Math.PI*2,r=b*this.radius*t*.9,y=Math.max(.05,(2.2+c*5)*t-4.9*t*t);this.dummy.position.set(Math.cos(angle)*r,y,Math.sin(angle)*r);this.dummy.rotation.set(t*(4+d*3),a*7,t*5);this.dummy.scale.setScalar((.13+d*.18)*fade);this.dummy.updateMatrix();this.debris.setMatrixAt(i,this.dummy.matrix);});this.debris.instanceMatrix.needsUpdate=true;
    if(age>=1.5)this.stop();
  }
  stop(){this.group.visible=false;this.light.intensity=0;}
}
