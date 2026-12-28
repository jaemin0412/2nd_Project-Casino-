export const packs = {
  hwatu: '화투',
  trump: '트럼프',
  animals: '동물',
  other: '기타',
};

const moods = [
  ['tease', '조롱', '에이~'], ['laugh', '폭소', '하하하하!'], ['sad', '슬픔', '으앙~'],
  ['angry', '분노', '아오!'], ['cool', '자신감', '후훗'], ['shock', '당황', '어?!'],
  ['suspect', '의심', '흐음?'], ['respect', '인정', '인정!'], ['dare', '도발', '드루와!'],
  ['surrender', '포기', '졌다…'], ['win', '승리', '예스!'], ['blank', '무표정', ''],
];

const poses = {
  hwatu:   [0, 1, 2, 0, 0, 2, 0, 1, 0, 2, 1, 0],
  trump:   [2, 0, 1, 0, 2, 2, 1, 0, 2, 1, 0, 1],
  animals: [1, 2, 0, 0, 1, 2, 1, 2, 1, 0, 2, 0],
  other:   [1, 2, 0, 2, 1, 2, 1, 2, 1, 0, 2, 1],
};

export const emotesByPack = Object.fromEntries(Object.keys(packs).map(pack => [
  pack, moods.map(([motion, label, voice], index) => ({
    id: pack + '_' + motion,
    image: import.meta.env.BASE_URL + 'emotes/poker/' + pack + '-' + poses[pack][index] + '.png',
    motion, label, voice,
  })),
]));

const allEmotes = new Map(Object.values(emotesByPack).flat().map(emote => [emote.id, emote]));
export const legacyReactions = { respect: '👏', laugh: '😂', shock: '😮', cool: '😎', sad: '😭', win: '👍' };
const legacyMoods = new Map(Object.entries(legacyReactions).map(([mood, emoji]) => [emoji, mood]));

export function findEmote(id, pack = 'trump') {
  const mood = legacyMoods.get(id);
  return allEmotes.get(mood ? pack + '_' + mood : id);
}
