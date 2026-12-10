import * as T from 'three';
import {baccaratSeatLayout} from '../../rooms/baccarat/layout.js';
export const TABLE_FOCUS=new T.Vector3(0,1.08,-.9);
export function seatView(number=5){
  const seatNo=Math.max(1,Math.min(10,Math.round(number)||5)),seat=baccaratSeatLayout[seatNo-1];
  const position=new T.Vector3(seat.pos[0],1.53,seat.pos[2]);
  const forward=TABLE_FOCUS.clone().sub(position);forward.y=0;forward.normalize();
  const right=new T.Vector3(-forward.z,0,forward.x);
  const orientation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(forward.x,forward.z));
  const point=(side,distance,y)=>position.clone().addScaledVector(forward,distance).addScaledVector(right,side).setY(y);
  return {seatNo,position,forward,right,orientation,point};
}
