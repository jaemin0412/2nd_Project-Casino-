import * as T from 'three';

// A small opaque salon console hides the lower-body crop, with an open top.
export function buildDealerPod(parent){
  const pod=new T.Group();pod.name='baccarat-dealer-pod';pod.position.set(0,0,-1.50);
  const body=new T.Mesh(new T.CylinderGeometry(.38,.34,1.04,48,1,true),new T.MeshStandardMaterial({color:0x182925,roughness:.58,metalness:.24}));body.position.y=.52;pod.add(body);
  const gold=new T.MeshStandardMaterial({color:0xbda16b,metalness:.75,roughness:.38});
  for(const y of [.07,1.03]){const ring=new T.Mesh(new T.TorusGeometry(.38,.012,8,48),gold);ring.rotation.x=Math.PI/2;ring.position.y=y;pod.add(ring);}
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2,slat=new T.Mesh(new T.BoxGeometry(.009,.84,.012),gold);slat.position.set(Math.sin(a)*.376,.52,Math.cos(a)*.376);slat.rotation.y=a;pod.add(slat);}
  parent.add(pod);return pod;
}
