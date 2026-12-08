export function collectRoomNpcs(roomGroup,roomNpcs) {
  roomGroup.children.forEach((child, idx) => {
    const name = String(child.name || child.userData?.file || '');
    if (/웨이터|여직원|딜러|직원/.test(name)) {
      roomNpcs.push({
        obj: child,
        baseRotY: child.rotation.y,
        baseScaleY: child.scale.y,
        phase: idx * 1.7,
      });
    }
  });
}
export function updateRoomNpcs(roomNpcs,camera,delta,elapsed) {
    for (const npc of roomNpcs) {
      npc.obj.scale.y = npc.baseScaleY * (1 + Math.sin(elapsed * 2.2 + npc.phase) * 0.008);

      const dx = camera.position.x - npc.obj.position.x;
      const dz = camera.position.z - npc.obj.position.z;
      const dist = Math.hypot(dx, dz);

      const targetRotY =
        dist < 5.5
          ? Math.atan2(dx, dz)
          : npc.baseRotY + Math.sin(elapsed * 0.8 + npc.phase) * 0.08;

      const diff = Math.atan2(
        Math.sin(targetRotY - npc.obj.rotation.y),
        Math.cos(targetRotY - npc.obj.rotation.y)
      );
      npc.obj.rotation.y += diff * Math.min(1, delta * 3.5);
    }
}