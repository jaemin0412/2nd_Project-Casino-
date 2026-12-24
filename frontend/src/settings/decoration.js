// Only models reviewed as scenery enter this list. Game pieces, furniture, guides,
// dealers, player avatars and the room geometry use their original visibility.
const smallProps = new Set([
  '쓰레기통.glb', '샴페인버킷.glb', '위스키잔세트.glb', '와인잔성.glb',
  '체리칵테일.glb', '피치칵테일.glb',
]);
const byRoom = {
  'lobby-room': new Set([
    'citrusgirl-lobby-turn.glb', '레이싱모델.glb', '서있는 남자 웨이터.glb', '노트든 서있는 여직원.glb',
  ]),
  'vip-lounge-room': new Set([
    '서있는 남자 웨이터.glb', '노트든 서있는 여직원.glb', '레이싱모델.glb',
    'racingmodel1.glb', 'racingmodel2.glb', 'santa_karina.glb', '피아노연주자.glb',
    'band.glb', 'singer.glb', 'richman.glb',
  ]),
  'vip-pool-room': new Set([
    '백댄서.glb', 'bluebikini.glb', 'navybikini.glb', 'blackbikini.glb', 'redbikinigirl.glb',
    'blackpoolman.glb', 'richman.glb', 'oldman.glb', '앉아있는비키니여자.glb',
    '튜브타는남자.glb', '튜브타는여자.glb', '수영장안의여자들.glb', '검정비키니여자.glb',
    '빨간비키니여자.glb',
  ]),
};
const previousVisibility = new WeakMap();

export function isOptionalDecoration(roomId, file) {
  return smallProps.has(file) || Boolean(byRoom[roomId]?.has(file));
}

// Called by the player scene only. CCTV uses its own models and socket snapshots.
export function updateDecorationVisibility(group, roomId, hide) {
  group?.traverse(object => {
    if (!object.userData?.optionalDecoration && !isOptionalDecoration(roomId, object.userData?.sourceModelFile)) return;
    if (hide) {
      if (!previousVisibility.has(object)) previousVisibility.set(object, object.visible);
      object.visible = false;
    } else if (previousVisibility.has(object)) {
      object.visible = previousVisibility.get(object);
      previousVisibility.delete(object);
    }
  });
}
