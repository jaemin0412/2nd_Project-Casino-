import * as T from 'three';
import { createZoneSign } from '../../common/roomHelpers.js';
export const RECEPTION_NPC_ANCHOR=Object.freeze({position:[4.65,0,3.2],rotationY:0});
export function buildBaccaratReception(parent){
  const desk=new T.Group();desk.name='baccarat-reception';desk.position.set(4.65,0,4.05);
  const dark=new T.MeshStandardMaterial({color:0x182923,roughness:.58}),gold=new T.MeshStandardMaterial({color:0xb69b67,metalness:.65,roughness:.35});
  const add=(w,h,d,x,y,z,mat)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);desk.add(mesh);return mesh;};
  add(2,1.02,.66,0,.51,0,dark);add(2.14,.07,.79,0,1.055,0,new T.MeshStandardMaterial({color:0xd7cfbb,roughness:.45}));
  add(1.92,.025,.015,0,.16,.34,gold);add(1.92,.025,.015,0,.86,.34,gold);
  for(let i=-7;i<=7;i++)add(.015,.62,.014,i*.125,.51,.34,gold);
  const sign=createZoneSign('BACCARAT CONCIERGE','게임 안내 · 이용 방법','#d1b97e',1.55,.42);sign.position.set(0,.62,.35);desk.add(sign);
  const screen=add(.38,.25,.035,.65,1.24,-.03,dark);screen.rotation.x=-.25;add(.08,.13,.08,.65,1.14,0,gold);
  parent.add(desk);
  const npc=new T.Object3D();npc.name='baccarat-guide-npc-anchor';npc.position.set(...RECEPTION_NPC_ANCHOR.position);npc.rotation.y=RECEPTION_NPC_ANCHOR.rotationY;parent.add(npc);
  return {desk,npc};
}
