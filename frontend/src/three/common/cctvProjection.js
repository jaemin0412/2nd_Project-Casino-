import { PerspectiveCamera, Vector3 } from 'three';

export const CCTV_FRAME = { width: 360, height: 202 };

export function createCctvCamera() {
  return new PerspectiveCamera(62, CCTV_FRAME.width / CCTV_FRAME.height, 0.1, 300);
}

export function aimCctvCamera(camera, channel) {
  camera.position.set(...channel.pos);
  camera.lookAt(...channel.target);
  camera.updateMatrixWorld();
  return camera;
}

export function createCctvProjector(channel) {
  const camera = aimCctvCamera(createCctvCamera(), channel);
  const point = new Vector3();
  return (position) => {
    if (!position || ![position.x, position.y, position.z].every(Number.isFinite)) return null;
    point.set(position.x, position.y + 1.5, position.z).project(camera);
    if (![point.x, point.y, point.z].every(value => Math.abs(value) <= 1)) return null;
    return { left: (1 + point.x) * 50 + '%', top: (1 - point.y) * 50 + '%' };
  };
}
