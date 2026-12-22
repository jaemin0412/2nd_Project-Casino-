import * as THREE from 'three';
import { ParticleField, softTexture, clamp, smooth, disposeVisual, V } from '../combat/CombatVisuals.js';

const MASK_SHADER=`
float nanoNoise(vec3 p){return fract(sin(dot(floor(p*155.),vec3(12.9898,78.233,37.719)))*43758.5453);}
float nanoStage(vec3 p){float side=abs(p.x-.5);float y=p.y;
 if(y>.82)return .86;
 if(y<.50)return .52+(.50-y)*.40;
 if(side>.20)return .32+min(.19,(side-.20)*.65);
 return .115+abs(y-.72)*.55+side*.36;
}
`;
function installMask(material,geometry,power,chestOpen,nanoWorld,human=false){
  geometry.computeBoundingBox();const box=geometry.boundingBox,min=box.min.clone(),size=box.getSize(V());
  const previous=material.onBeforeCompile,cache=material.customProgramCacheKey;
  material.onBeforeCompile=shader=>{
    previous?.call(material,shader);shader.uniforms.nanoPower=power;shader.uniforms.nanoMin={value:min};shader.uniforms.nanoSize={value:size};shader.uniforms.chestOpen=chestOpen;shader.uniforms.nanoWorld=nanoWorld;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vNanoPoint,vNanoRaw;uniform vec3 nanoMin,nanoSize;uniform mat4 nanoWorld;').replace('#include <begin_vertex>','#include <begin_vertex>\nvNanoRaw=position;vNanoPoint=(position-nanoMin)/max(nanoSize,vec3(.0001));').replace('#include <project_vertex>','#include <project_vertex>\nvNanoPoint=(nanoWorld*modelMatrix*vec4(transformed,1.)).xyz;vNanoPoint=vec3(.5+vNanoPoint.x/1.6,vNanoPoint.y/1.8,vNanoPoint.z);');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vNanoPoint,vNanoRaw;uniform float nanoPower,chestOpen;'+MASK_SHADER).replace('#include <tonemapping_fragment>',`
      float threshold=nanoStage(vNanoPoint)+(nanoNoise(vNanoPoint)-.5)*(vNanoPoint.y>.82?.014:.065);
      float delta=nanoPower-threshold;
      ${human?'if(nanoPower>.001 && delta>0.)discard;':'if(nanoPower<.999 && delta<0.)discard;'}
      ${human?'':'if(chestOpen>.02 && vNanoRaw.z>.047){vec2 q=vec2((abs(vNanoRaw.x)-.114)/.073,(vNanoRaw.y-.505)/.096);float shape=pow(abs(q.x),4.)+pow(abs(q.y),4.);if(shape<smoothstep(.02,.65,chestOpen) && abs(vNanoRaw.x)>.049)discard;}'}
      float edge=exp(-abs(delta)*72.)*step(.015,nanoPower)*step(nanoPower,.98);
      gl_FragColor.rgb+=mix(vec3(.85,.045,.012),vec3(1.,.63,.08),nanoNoise(vNanoPoint+vec3(.002)))*edge*1.8;
      #include <tonemapping_fragment>`);
  };material.customProgramCacheKey=()=>cache?.call(material)+'|nano-'+human;material.needsUpdate=true;
}

export class IronManActivation {
  constructor(avatarGroup,model){
    this.avatarGroup=avatarGroup;this.model=model;this.group=new THREE.Group();avatarGroup.add(this.group);this.group.visible=false;
    this.nanoWorld={value:new THREE.Matrix4()};this.power={value:1};this.chestOpen={value:0};this.humanMaterials=[];this.boundHuman=null;
    model.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])installMask(m,o.geometry,this.power,this.chestOpen,this.nanoWorld);});
    this.red=new ParticleField(this.group,78,0xc72b12,.065);this.gold=new ParticleField(this.group,54,0xffcf55,.075);
    const texture=softTexture();this.lights=[];for(const [bone,offset,size] of [['mixamorigSpine2',V(0,.035,.15),.26],['mixamorigHead',V(-.036,.05,.105),.09],['mixamorigHead',V(.036,.05,.105),.09]]){const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,color:0xb5ebff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));sprite.scale.setScalar(size);this.group.add(sprite);this.lights.push({bone:model.getObjectByName(bone),offset,sprite});}
  }
  bindHuman(root){
    if(!root||this.boundHuman===root)return;
    this.restoreHuman();const materials=[];
    root.traverse(o=>{if(!o.isMesh)return;const original=o.material;const copy=Array.isArray(original)?original.map(m=>m.clone()):original.clone();for(const m of Array.isArray(copy)?copy:[copy])installMask(m,o.geometry,this.power,this.chestOpen,this.nanoWorld,true);o.material=copy;materials.push({object:o,original,copy});});
    if(materials.length){this.boundHuman=root;this.humanMaterials=materials;this.posePairs=[];const sourceBones=new Map();this.model.traverse(b=>{if(b.isBone)sourceBones.set(b.name.replace(/[^A-Za-z0-9]/g,''),b);});root.traverse(b=>{if(b.isBone){const source=sourceBones.get(b.name.replace(/[^A-Za-z0-9]/g,''));if(source&&/Spine|Neck|Head|Shoulder|Arm|ForeArm|Hand$/.test(b.name))this.posePairs.push({source,target:b});}});}
  }
  syncHumanPose(){for(const {source,target} of this.posePairs||[])target.quaternion.copy(source.quaternion);this.boundHuman?.updateMatrixWorld(true);}
  restoreHuman(){for(const {object,original,copy} of this.humanMaterials){object.material=original;for(const m of Array.isArray(copy)?copy:[copy])m.dispose();}this.humanMaterials=[];this.boundHuman=null;this.posePairs=[];}
  get assembling(){return this.power.value>0&&this.power.value<1;}
  setChestOpen(open){this.chestOpen.value=clamp(open,0,1);}
  update(progress,active){
    this.power.value=clamp(progress,0,1);const assembling=active&&progress>0&&progress<.999;this.group.visible=active;this.red.object.visible=this.gold.object.visible=assembling;if(!assembling)this.restoreHuman();
    const fill=smooth(progress/.12)*smooth((1-progress)/.12);const particles=([a,b,c,d],i)=>{const travel=(a+progress*2.8)%1;const phase=progress<.32?0:progress<.52?1:progress<.72?2:3;const sign=b<.5?-1:1;let end=phase===0?V(sign*c*.19,1.17+d*.36,.11):phase===1?V(sign*(.12+c*.32),1.12+d*.40,.1):phase===2?V(sign*c*.16,.12+d*.96,.12):V(sign*c*.115,1.5+d*.28,.085);const p=V(0,1.38,.17).lerp(end,travel);p.x+=Math.sin(travel*Math.PI)*Math.cos((b+progress)*8)*.12;p.z+=Math.sin(travel*Math.PI)*(.12+c*.16);return p.toArray();};
    if(assembling){this.red.material.opacity=.72*fill;this.gold.material.opacity=.91*fill;this.red.update(particles);this.gold.update(particles);}
    this.avatarGroup.updateMatrixWorld(true);this.nanoWorld.value.copy(this.avatarGroup.matrixWorld).invert();for(let i=0;i<this.lights.length;i++){const {bone,offset,sprite}=this.lights[i];if(!bone)continue;const p=bone.getWorldPosition(V());this.avatarGroup.worldToLocal(p);sprite.position.copy(p.add(offset));sprite.material.opacity=i===0?smooth(progress/.08)*.9:smooth((progress-.86)/.12)*.83;}
  }
  dispose(){this.restoreHuman();disposeVisual(this.group);}
}
