import * as THREE from 'three';

export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=THREE.MathUtils.clamp;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const forward=yaw=>V(-Math.sin(yaw),0,-Math.cos(yaw));
export function disposeVisual(root){
  const geometry=new Set(),materials=new Set(),textures=new Set();
  root.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.skeleton)o.skeleton.dispose();for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
  for(const t of textures){t.source?.data?.close?.();t.dispose();}for(const m of materials)m.dispose();for(const g of geometry)g.dispose();root.removeFromParent();
}
export function seeded(seed=1){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export function glowMaterial(color,opacity=.8){return new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});}
export function softTexture(){
  const size=64,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=Math.hypot((x+0.5)/size*2-1,(y+.5)/size*2-1),a=Math.pow(Math.max(0,1-r),2);const i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(a*255);}
  const tex=new THREE.DataTexture(data,size,size);tex.needsUpdate=true;return tex;
}
export function cloudTexture(){
  const size=128,data=new Uint8Array(size*size*4);const rand=seeded(578);
  const puffs=Array.from({length:22},()=>[rand()*.9-.45,rand()*.8-.4,.17+rand()*.39,.35+rand()*.6]);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1;let density=0;for(const [a,b,r,w] of puffs)density+=Math.max(0,1-Math.hypot(u-a,v-b)/r)**1.65*w;const edge=Math.max(0,1-Math.hypot(u,v));const i=(y*size+x)*4;const shade=clamp(35+density*65,0,120);data[i]=data[i+1]=data[i+2]=shade;data[i+3]=Math.round(clamp(density*edge*2.8,0,1)*255);}
  const tex=new THREE.DataTexture(data,size,size);tex.needsUpdate=true;return tex;
}
export class ParticleField {
  constructor(group,count,color,size,texture=softTexture()){
    this.count=count;this.positions=new Float32Array(count*3);this.geometry=new THREE.BufferGeometry();this.geometry.setAttribute('position',new THREE.BufferAttribute(this.positions,3).setUsage(THREE.DynamicDrawUsage));
    this.material=new THREE.PointsMaterial({color,map:texture,size,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,toneMapped:false});
    this.object=new THREE.Points(this.geometry,this.material);this.object.frustumCulled=false;group.add(this.object);
    const r=seeded(332);this.seeds=Array.from({length:count},()=>[r(),r(),r(),r()]);
  }
  update(fn){for(let i=0;i<this.count;i++){const p=fn(this.seeds[i],i);this.positions.set(p,i*3);}this.geometry.attributes.position.needsUpdate=true;}
}
export function makeRing(color,thickness=.035){
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{tint:{value:new THREE.Color(color)},opacity:{value:0},time:{value:0},width:{value:thickness}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vUv;uniform vec3 tint;uniform float opacity,time,width;void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x);float twist=sin(a*11.+time*4.)*.018+sin(a*23.-time*8.)*.012;float edge=abs(r-.77-twist);float shock=exp(-pow(edge/(width+.012),2.));float vapor=exp(-pow((r-.69-twist)/.10,2.))*.21;float breakup=.62+.38*sin(a*19.+sin(a*7.)*3.-time*8.);gl_FragColor=vec4(mix(tint,vec3(1.),shock*.30),(shock+vapor)*breakup*opacity);}`});
  const ring=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),m);ring.rotation.x=-Math.PI/2;return ring;
}
export function pointOnSphere(a,b){const z=2*a-1,r=Math.sqrt(Math.max(0,1-z*z)),p=b*Math.PI*2;return V(r*Math.cos(p),z,r*Math.sin(p));}
export function groundAt(position,room){const halfW=(room?.size?.width??20)/2-.6,halfD=(room?.size?.depth??20)/2-.6;return V(clamp(position.x,-halfW,halfW),Math.max(0,position.y),clamp(position.z,-halfD,halfD));}
export function projectileHit(previous,next,context,radius=.35){
  const room=context?.room,halfW=(room?.size?.width??20)/2-.25,halfD=(room?.size?.depth??20)/2-.25;
  if(Math.abs(next.x)>halfW||Math.abs(next.z)>halfD)return groundAt(next,room).setY(next.y);
  const ray=new THREE.Ray(previous,next.clone().sub(previous).normalize()),distance=previous.distanceTo(next);let nearest=null;
  for(const b of context?.colliders?.staticBoxes||[]){
    const box=new THREE.Box3(V(b.minX-radius,Number.isFinite(b.minY)?b.minY-radius:0,b.minZ-radius),V(b.maxX+radius,Number.isFinite(b.maxY)?b.maxY+radius:(room?.size?.height??8),b.maxZ+radius));
    if(box.containsPoint(previous))continue;const p=ray.intersectBox(box,V());if(p&&p.distanceTo(previous)<=distance&&(!nearest||p.distanceTo(previous)<nearest.distanceTo(previous)))nearest=p;
  }
  for(const npc of context?.colliders?.dynamicNpcs||[]){const p=npc.object?.position;if(!p)continue;const sphere=new THREE.Sphere(V(p.x,next.y,p.z),Math.max(.3,npc.radius||.4)+radius);const hit=ray.intersectSphere(sphere,V());if(hit&&hit.distanceTo(previous)<=distance&&(!nearest||hit.distanceTo(previous)<nearest.distanceTo(previous)))nearest=hit;}
  for(const player of context?.players||[]){const p=player.currentPos;if(!p||Math.abs(next.y-p.y-1) > 1.8)continue;const sphere=new THREE.Sphere(V(p.x,next.y,p.z),.55+radius);const hit=ray.intersectSphere(sphere,V());if(hit&&hit.distanceTo(previous)<=distance&&(!nearest||hit.distanceTo(previous)<nearest.distanceTo(previous)))nearest=hit;}
  return nearest;
}
