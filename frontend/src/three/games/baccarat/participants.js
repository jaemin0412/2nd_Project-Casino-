import * as T from 'three';
// Seat markers show real server participants, not simulated opponents.
export function createParticipantMarkers(scene){
 const root=new T.Group();root.name='baccarat-shared-seats';scene.add(root);const seats=new Map();
 return {sync(people=[]){
   const live=new Set(people.map(p=>p.seatNo));for(const [id,s]of seats)if(!live.has(id)){s.map.dispose();s.sprite.material.dispose();root.remove(s.sprite);seats.delete(id);}
   for(const p of people){let seat=seats.get(p.seatNo);if(!seat){const canvas=document.createElement('canvas');canvas.width=384;canvas.height=144;const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false}));sprite.scale.set(.30,.068,1);const i=p.seatNo-1;sprite.position.set(i<5?-1.42:1.42,1.015,-1.35+(i%5)*.37);sprite.renderOrder=10;root.add(sprite);seat={canvas,map,sprite};seats.set(p.seatNo,seat);}
    const signature=[p.nickname,p.self,p.confirmed,p.betOption,p.betAmount].join(':');if(seat.signature===signature)continue;seat.signature=signature;
    const c=seat.canvas.getContext('2d');c.clearRect(0,0,384,144);c.fillStyle='#123d35e8';c.fillRect(2,2,380,140);c.strokeStyle=p.self?'#f0d08d':p.confirmed?'#8ff1b4':'#bad3cb';c.lineWidth=5;c.strokeRect(3,3,378,138);c.textAlign='center';c.fillStyle=p.self?'#f0d08d':'#eff4df';c.font='bold 31px sans-serif';c.fillText(String(p.nickname||'플레이어').slice(0,9)+(p.self?' · 나':''),192,55);c.font='26px sans-serif';c.fillStyle='#bfe2d2';c.fillText(p.confirmed?p.betOption+' '+Number(p.betAmount).toLocaleString():'함께 플레이 중',192,109);seat.map.needsUpdate=true;
   }
  }};
}
