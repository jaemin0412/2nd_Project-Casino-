import * as T from 'three';
function outline(){
 const s=new T.Shape(),move=(x,z)=>s.moveTo(x,-z),line=(x,z)=>s.lineTo(x,-z),curve=(a,b,c,d,e,f)=>s.bezierCurveTo(a,-b,c,-d,e,-f);
 move(-.55,-1);line(-2,-1);curve(-2.4,-1,-2.4,-.7,-2.4,-.3);curve(-2.4,1.15,-1.6,1.43,0,1.43);curve(1.6,1.43,2.4,1.15,2.4,-.3);curve(2.4,-.7,2.4,-1,2,-1);line(.55,-1);line(.55,-.6);curve(.55,-.25,-.55,-.25,-.55,-.6);s.closePath();return s;
}
export function buildGameTable(parent){
 const table=new T.Group();table.position.z=-1;table.name='baccarat-live-table';
 const shape=outline(),base=new T.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:true,bevelSize:.035,bevelThickness:.025,bevelSegments:2,curveSegments:20});base.rotateX(-Math.PI/2);
 const body=new T.Mesh(base,new T.MeshStandardMaterial({color:0x18382f,roughness:.65}));body.position.y=.79;table.add(body);
 const feltGeo=new T.ShapeGeometry(shape,24);feltGeo.rotateX(-Math.PI/2);
 const felt=new T.Mesh(feltGeo,new T.MeshStandardMaterial({color:0x0b7458,roughness:.98,metalness:0}));felt.position.y=.934;table.add(felt);
 // Only a narrow ring is raised above the felt, so a dark solid slab cannot occlude it.
 const ring=outline(),inner=shape.getPoints(100).map(p=>p.clone().multiplyScalar(.956));ring.holes.push(new T.Path(inner.reverse()));
 const railGeo=new T.ExtrudeGeometry(ring,{depth:.025,bevelEnabled:true,bevelSize:.009,bevelThickness:.008,bevelSegments:2});railGeo.rotateX(-Math.PI/2);
 const rail=new T.Mesh(railGeo,new T.MeshStandardMaterial({color:0xcbb47a,metalness:.5,roughness:.42}));rail.position.y=.929;table.add(rail);
 const glow=new T.Mesh(new T.BoxGeometry(3.7,.012,.015),new T.MeshBasicMaterial({color:0x8bf2c6}));glow.position.set(0,.78,1.2);table.add(glow);
 parent.add(table);return table;
}
