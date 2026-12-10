import * as T from 'three';

export function buildBaccaratSalon(scene){
  const root=new T.Group();root.name='baccarat-black-gold-salon';scene.add(root);
  const black=new T.MeshStandardMaterial({color:0x111116,roughness:.72});
  const velvet=new T.MeshStandardMaterial({color:0x181419,roughness:1,side:T.DoubleSide});
  const gold=new T.MeshStandardMaterial({color:0xbca16a,metalness:.72,roughness:.38});
  const light=new T.MeshBasicMaterial({color:0xf5d69a});
  const box=(w,h,d,x,y,z,material)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);root.add(m);return m;};
  box(12,5,.1,0,2.25,-3.7,black);
  for(const sign of [-1,1]){
    box(.1,4,6,sign*3.5,1.8,-1.5,black);
    box(.11,2.8,.13,sign*1.34,1.4,-3.33,gold);
    const curtainGeo=new T.PlaneGeometry(2,3.3,64,1),p=curtainGeo.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,Math.cos((p.getX(i)+1)*Math.PI*10)*.047);
    curtainGeo.computeVertexNormals();const curtain=new T.Mesh(curtainGeo,velvet);curtain.position.set(sign*2.4,1.7,-3.4);root.add(curtain);
    box(.08,.9,.13,sign*1.85,1.65,-3.25,gold);
    box(.018,.7,.025,sign*1.85,1.65,-3.16,light);
  }
  const arc=new T.EllipseCurve(0,1.82,1.34,.88,0,Math.PI,false,0),points=arc.getPoints(64).map(p=>new T.Vector3(p.x,p.y,-3.3));
  root.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),64,.018,6,false),gold));
  const slats=new T.InstancedMesh(new T.BoxGeometry(.012,2.5,.018),gold,40),matrix=new T.Matrix4();
  for(let i=0;i<40;i++){const side=i<20?-1:1,n=i%20;matrix.makeTranslation(side*(1.55+n*.095),1.5,-3.48);slats.setMatrixAt(i,matrix);}root.add(slats);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');
  ctx.textAlign='center';ctx.fillStyle='#dbc18a';ctx.font='64px Georgia';ctx.fillText('A U R E U M',512,112);ctx.fillStyle='#9f9175';ctx.font='24px sans-serif';ctx.fillText('L I V E   B A C C A R A T',512,168);
  const logoMap=new T.CanvasTexture(canvas);logoMap.colorSpace=T.SRGBColorSpace;
  const logo=new T.Mesh(new T.PlaneGeometry(1.7,.425),new T.MeshBasicMaterial({map:logoMap,transparent:true,depthWrite:false}));logo.position.set(0,2.28,-3.27);root.add(logo);
  const floor=new T.Mesh(new T.PlaneGeometry(16,16),new T.MeshStandardMaterial({color:0x101014,roughness:.52,metalness:.16}));floor.rotation.x=-Math.PI/2;root.add(floor);
  const glowCanvas=document.createElement('canvas');glowCanvas.width=128;glowCanvas.height=128;const g=glowCanvas.getContext('2d'),gradient=g.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(255,206,122,.28)');gradient.addColorStop(1,'rgba(255,206,122,0)');g.fillStyle=gradient;g.fillRect(0,0,128,128);
  const glowMap=new T.CanvasTexture(glowCanvas),glowMat=new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(const x of [-1.85,1.85]){const glow=new T.Sprite(glowMat);glow.position.set(x,1.65,-3.1);glow.scale.set(1.1,1.7,1);root.add(glow);}
  const historyCanvas=document.createElement('canvas');historyCanvas.width=512;historyCanvas.height=256;const historyMap=new T.CanvasTexture(historyCanvas);historyMap.colorSpace=T.SRGBColorSpace;
  const history=new T.Mesh(new T.PlaneGeometry(.85,.425),new T.MeshBasicMaterial({map:historyMap}));history.position.set(2.36,1.18,-3.12);root.add(history);
  let lastHistory='';const accent=box(3.1,.012,.02,0,.79,.15,new T.MeshBasicMaterial({color:0xc9a966}));
  return {root,update(state,now){
    const remaining=state?(state.deadline-state.serverTime-(now-state.receivedAt))/1000:0;
    const urgent=state?.phase==='BETTING'&&remaining>0&&remaining<=5;
    accent.material.color.setHex(urgent?(Math.sin(now*.008)>0?0xffd88a:0xa08047):0xc9a966);
    const rows=state?.recentRounds||[],signature=rows.map(r=>r.roundId).join(',');
    if(signature!==lastHistory||!history.userData.drawn){lastHistory=signature;history.userData.drawn=true;const c=historyCanvas.getContext('2d');c.fillStyle='#101218';c.fillRect(0,0,512,256);c.strokeStyle='#b49a65';c.lineWidth=4;c.strokeRect(3,3,506,250);c.fillStyle='#dbc18a';c.font='24px Georgia';c.textAlign='center';c.fillText('TABLE HISTORY',256,41);
      rows.slice(0,48).reverse().forEach((r,i)=>{let winner;try{winner=typeof r.resultData==='string'?JSON.parse(r.resultData).winner:r.resultData?.winner;}catch{}if(!winner)return;c.fillStyle=winner==='PLAYER'?'#dd7885':winner==='BANKER'?'#7aafe2':'#87c99c';c.beginPath();c.arc(42+Math.floor(i/6)*60,73+(i%6)*27,9,0,Math.PI*2);c.fill();});historyMap.needsUpdate=true;
    }
  }};
}
