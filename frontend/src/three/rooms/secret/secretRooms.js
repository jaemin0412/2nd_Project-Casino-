import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createZoneSign } from '../../common/roomHelpers.js';
import { SECRET_ROOMS } from './secretDefinitions.js';
import { createDimensionPortal } from './dimensionPortal.js';

function mesh(group,geometry,material,position){
  const obj=new THREE.Mesh(geometry,material);obj.position.set(...position);group.add(obj);return obj;
}
function makeRoom(spec){
  return {
    id:spec.id, bannerName:spec.initials+' · SECRET SANCTUM', secretKey:spec.code,
    size:{width:9,height:4.8,depth:11},
    theme:{floorColor:0x16181b,wallColor:0x181b20,ceilingColor:0x0b0c12,accentColor:spec.color},
    spawnPos:[0,1.7,3.55],spawnLookAt:[0,1.9,-2],
    models:[],seats:[],
    interactables:[{id:'lobby-room',type:'portal',name:'메인 로비로 돌아가기',pos:[0,0,4.8],radius:1.7}],
    lights:[
      {type:'point',color:0xe0bc8d,intensity:17,distance:9,pos:[0,3.8,3]},
      {type:'point',color:spec.color,intensity:42,distance:8,pos:[0,3.2,-2.5]},
      ...(spec.skin === 'HULK' ? [{type:'point',color:0xe8f4d8,intensity:44,distance:8,pos:[0,3.8,1.0]}] : []),
    ],
    buildInterior(group){
      const stone=new THREE.MeshStandardMaterial({color:0x22272d,roughness:.82});
      const trim=new THREE.MeshStandardMaterial({color:0x736344,metalness:.6,roughness:.35});
      const glow=new THREE.MeshStandardMaterial({color:spec.color,emissive:spec.color,emissiveIntensity:.65,roughness:.55});
      const altar=new THREE.Group();altar.name='secret-altar';altar.position.z=-2.05;group.add(altar);
      mesh(altar,new THREE.CylinderGeometry(1.55,1.67,.30,8),stone,[0,.15,0]);
      mesh(altar,new THREE.CylinderGeometry(1.3,1.55,.32,8),trim,[0,.46,0]);
      mesh(altar,new THREE.CylinderGeometry(1.16,1.3,.22,8),stone,[0,.73,0]);
      const ring=mesh(altar,new THREE.TorusGeometry(1.03,.035,10,64),glow,[0,.86,0]);ring.rotation.x=-Math.PI/2;
      for(const x of [-3.55,3.55]) for(const z of [-4.7,-1.5,2.2,4.6]){
        mesh(group,new THREE.CylinderGeometry(.27,.33,4.4,8),stone,[x,2.2,z]);
        mesh(group,new THREE.CylinderGeometry(.48,.42,.22,8),trim,[x,.17,z]);
        mesh(group,new THREE.CylinderGeometry(.38,.3,.14,8),trim,[x,4.2,z]);
      }
      for(let z=-5;z<=5;z+=1.1)for(let x=-4;x<=4;x+=1.1){
        const tileMat=new THREE.MeshStandardMaterial({color:(Math.round(x+z)%2?0x202329:0x191d21),roughness:.82});
        const tile=mesh(group,new THREE.BoxGeometry(1.06,.025,1.06),tileMat,[x,.014,z]);tile.userData.ignoreCollision=true;
      }
      const wallSign=createZoneSign(spec.initials+' SANCTUM',spec.skin==='SEALED'?'THE SEALED ALTAR':spec.skin,'#e4cfaa',3.5,.8);wallSign.position.set(0,3.8,-5.25);group.add(wallSign);
      const exit=createDimensionPortal(spec.color,1.9,3.0);exit.position.set(0,.05,5.25);exit.rotation.y=Math.PI;group.add(exit);
      group.userData.secretExitMaterial=exit.userData.portalMaterial;
      const orbit=new THREE.Group();orbit.name='secret-runes';orbit.position.set(0,1.18,-2.05);orbit.userData.ignoreCollision=true;group.add(orbit);
      for(let i=0;i<8;i++){const a=i*Math.PI/4;const gem=mesh(orbit,new THREE.OctahedronGeometry(.065),glow,[Math.cos(a)*1.2,0,Math.sin(a)*1.2]);gem.rotation.y=a;}
    },
    createRuntime({group,colliders,skinShop}){
      // A dedicated full-height footprint keeps the floating exhibit inaccessible.
      colliders.staticBoxes.push({minX:-1.67,maxX:1.67,minZ:-3.72,maxZ:-0.38});
      const names={IRONMAN:"아이언맨",HULK:"헐크",SASUKE:"사스케"};
      let nearAltar=false;
      void skinShop.refresh();
      let alive=true,model=null,mixer=null,time=0;
      const runes=group.getObjectByName('secret-runes');
      const pivot=new THREE.Group();pivot.position.set(0,1.20,-2.05);pivot.userData.ignoreCollision=true;group.add(pivot);
      function release(root){
        const geometries=new Set(),materials=new Set(),textures=new Set();
        root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.skeleton)o.skeleton.dispose();for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});
        for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures){t.source?.data?.close?.();t.dispose();}
      }
      if(spec.model)new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/skins/'+spec.model).then(gltf=>{
        if(!alive){release(gltf.scene);return;}
        model=gltf.scene;let bounds=new THREE.Box3().setFromObject(model);
        model.scale.multiplyScalar((spec.displayHeight ?? 1.9)/Math.max(.01,bounds.max.y-bounds.min.y));
        model.updateMatrixWorld(true);bounds.setFromObject(model);const c=bounds.getCenter(new THREE.Vector3());
        model.position.set(-c.x,-bounds.min.y,-c.z);pivot.add(model);
        const clip=gltf.animations.find(c=>c.name==='idle');if(clip){mixer=new THREE.AnimationMixer(model);mixer.clipAction(clip).play();}
      }).catch(error=>{if(alive)console.warn('비밀방 스킨 모델 로드 실패',error);});
      return {
        resolveSecretInteraction(){
          if(!nearAltar||!spec.model)return null;
          const item=skinShop.items.value.find(i=>i.itemCode===spec.skin);
          const name=names[spec.skin]||spec.skin;
          const status=item?.inventoryId?"owned":skinShop.busy.value?"loading":!item?"unavailable":"available";
          return {id:"secret-skin-"+spec.skin,type:"secret-skin",skinCode:spec.skin,status,name:status==="owned"?name+" 소지중":status==="available"?name+" 획득":status==="loading"?"스킨 확인 중":"스킨 정보 확인 불가",pos:[0,0,-2.05],radius:2.8};
        },
        update(dt,{playerPosition}={}){
          nearAltar=!!playerPosition&&Math.hypot(Math.max(0,Math.abs(playerPosition.x)-1.67),Math.max(0,Math.abs(playerPosition.z+2.05)-1.67))<=1.05;
          time+=dt;pivot.position.y=1.20+Math.sin(time*1.5)*.13;pivot.rotation.y=time*.28;runes.rotation.y=-time*.4;mixer?.update(dt);group.userData.secretExitMaterial.uniforms.time.value=time;},
        dispose(){alive=false;mixer?.stopAllAction();if(model){mixer?.uncacheRoot(model);release(model);model.removeFromParent();}pivot.removeFromParent();}};
    },
  };
}
export const secretRooms=SECRET_ROOMS.map(makeRoom);
