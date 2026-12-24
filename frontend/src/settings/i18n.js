import { preferences } from './preferences.js';

const terms = {
  entrance: ['카지노 입구 통로', 'Casino entrance', 'カジノ入口', '赌场入口'],
  vipLounge: ['VIP 라운지', 'VIP lounge', 'VIP ラウンジ', 'VIP 休息室'],
  vipPool: ['VIP 실내 수영장', 'VIP indoor pool', 'VIP 屋内プール', 'VIP 室内泳池'],
  modelDisplay: ['3D 모델 줄이기', 'Reduce 3D models', '3Dモデルを減らす', '减少 3D 模型'],
  modelWarningTitle: ['장식용 3D 모델을 숨길까요?', 'Hide decorative 3D models?', '装飾用の3Dモデルを非表示にしますか？', '隐藏装饰性 3D 模型吗？'],
  modelWarning: ['일부 배경 캐릭터와 소품이 내 화면에서만 보이지 않아요. 딜러, 윤아, 게임 진행 모델과 방 구조는 유지돼요.', 'Some background characters and props will disappear from your view. Dealers, Yuna, gameplay models and the room remain visible.', '背景の一部キャラクターと小物が自分の画面だけ非表示になります。ディーラー、ユナ、進行に必要なモデル、部屋の構造は表示されます。', '部分背景角色和道具只会在你的画面中隐藏。荷官、允儿、游戏必需模型和房间结构仍然可见。'],
  apply: ['적용', 'Apply', '適用', '应用'],
  "settings": [
    "환경설정",
    "Settings",
    "設定",
    "设置"
  ],
  "guide": [
    "게임 안내",
    "Game guide",
    "ゲームガイド",
    "游戏指南"
  ],
  "graphics": [
    "그래픽",
    "Graphics",
    "グラフィック",
    "画面"
  ],
  "audio": [
    "오디오",
    "Audio",
    "オーディオ",
    "音频"
  ],
  "language": [
    "언어",
    "Language",
    "言語",
    "语言"
  ],
  "close": [
    "닫기",
    "Close",
    "閉じる",
    "关闭"
  ],
  "defaults": [
    "기본값 복원",
    "Restore defaults",
    "初期設定に戻す",
    "恢复默认设置"
  ],
  "screen": [
    "화면 모드",
    "Display mode",
    "画面モード",
    "显示模式"
  ],
  "window": [
    "창모드",
    "Windowed",
    "ウィンドウ",
    "窗口模式"
  ],
  "fullscreen": [
    "전체화면",
    "Fullscreen",
    "全画面",
    "全屏"
  ],
  "resolution": [
    "게임 렌더링 해상도",
    "Game render resolution",
    "ゲームの描画解像度",
    "游戏渲染分辨率"
  ],
  "shadow": [
    "그림자",
    "Shadows",
    "影",
    "阴影"
  ],
  "fps": [
    "프레임 제한",
    "Frame rate limit",
    "フレームレート制限",
    "帧率限制"
  ],
  "unlimited": [
    "제한 없음",
    "Unlimited",
    "無制限",
    "无限制"
  ],
  "on": [
    "켜기",
    "On",
    "オン",
    "开启"
  ],
  "off": [
    "끄기",
    "Off",
    "オフ",
    "关闭"
  ],
  "brightness": [
    "밝기",
    "Brightness",
    "明るさ",
    "亮度"
  ],
  "recommended": [
    "권장",
    "Recommended",
    "推奨",
    "推荐"
  ],
  "fpsNote": [
    "카메라 이동이 덜 부드럽게 보일 수 있어요.",
    "Camera movement may look less smooth.",
    "カメラの動きが滑らかに見えない場合があります。",
    "镜头移动可能看起来不太流畅。"
  ],
  "confirmDisplay": [
    "이 화면 설정을 유지할까요?",
    "Keep these display settings?",
    "この画面設定を維持しますか？",
    "保留当前显示设置吗？"
  ],
  "seconds": [
    "{n}초 후 이전 설정으로 돌아가요.",
    "Reverting in {n} seconds.",
    "{n} 秒後に元の設定に戻ります。",
    "{n} 秒后恢复之前的设置。"
  ],
  "keep": [
    "유지",
    "Keep",
    "維持する",
    "保留"
  ],
  "cancel": [
    "취소",
    "Cancel",
    "キャンセル",
    "取消"
  ],
  "displayFailed": [
    "전체화면을 전환할 수 없어요.",
    "Fullscreen could not be switched.",
    "全画面に切り替えられませんでした。",
    "无法切换全屏。"
  ],
  "displayRestoreFailed": [
    "브라우저가 이전 모드 전환을 허용하지 않았어요. 실제 모드를 표시해요.",
    "The browser blocked restoring the previous mode. The current mode is shown.",
    "ブラウザーが元のモードへの切り替えを許可しませんでした。現在のモードを表示します。",
    "浏览器阻止恢复之前的模式。现已显示实际模式。"
  ],
  "displayExited": [
    "전체화면이 종료됐어요.",
    "Fullscreen was exited.",
    "全画面を終了しました。",
    "已退出全屏。"
  ],
  "displayTimeout": [
    "확인 시간이 지나 이전 설정을 적용했어요.",
    "Time ran out. The previous setting was restored.",
    "時間切れのため元の設定に戻しました。",
    "确认超时，已恢复之前的设置。"
  ],
  "savedFullscreen": [
    "저장된 전체화면으로 전환",
    "Enter saved fullscreen mode",
    "保存した全画面に切り替える",
    "进入已保存的全屏模式"
  ],
  "master": [
    "전체 음량",
    "Master volume",
    "マスター音量",
    "总音量"
  ],
  "music": [
    "배경음악",
    "Background music",
    "BGM",
    "背景音乐"
  ],
  "character": [
    "캐릭터 소리",
    "Character sounds",
    "キャラクター音",
    "角色音效"
  ],
  "muted": [
    "음소거됨",
    "Muted",
    "ミュート中",
    "已静音"
  ],
  "mute": [
    "음소거",
    "Mute",
    "ミュート",
    "静音"
  ],
  "unmute": [
    "음소거 해제",
    "Unmute",
    "ミュート解除",
    "取消静音"
  ],
  "selected": [
    "선택됨",
    "Selected",
    "選択中",
    "已选中"
  ],
  "ko": [
    "한국",
    "South Korea",
    "韓国",
    "韩国"
  ],
  "en": [
    "미국",
    "United States",
    "アメリカ",
    "美国"
  ],
  "ja": [
    "일본",
    "Japan",
    "日本",
    "日本"
  ],
  "zh": [
    "중국",
    "China",
    "中国",
    "中国"
  ],
  "common": [
    "공통 조작",
    "Common controls",
    "共通操作",
    "通用操作"
  ],
  "game": [
    "현재 게임",
    "Current game",
    "現在のゲーム",
    "当前游戏"
  ],
  "skin": [
    "장착한 스킨",
    "Equipped skin",
    "装備中のスキン",
    "已装备皮肤"
  ],
  "keyboard": [
    "마우스·키보드 조작",
    "Mouse and keyboard",
    "マウス・キーボード操作",
    "鼠标和键盘操作"
  ],
  "camera": [
    "카메라 손동작",
    "Camera gestures",
    "カメラのジェスチャー",
    "摄像头手势"
  ],
  "chooseKey": [
    "키를 클릭하거나 실제 키를 누르면 설명을 볼 수 있어요.",
    "Click or press a key to see what it does.",
    "キーをクリックするか、実際に押して操作を確認できます。",
    "点击或按下一个按键查看说明。"
  ],
  "noKey": [
    "이 항목에서는 이 키를 사용하지 않아요.",
    "This key has no action in this section.",
    "この項目ではこのキーを使用しません。",
    "此部分不使用该按键。"
  ],
  "noSkin": [
    "별도 키가 있는 스킨을 장착하면 여기에 표시돼요.",
    "Skin controls appear here when you equip a skin that has them.",
    "専用キーのあるスキンを装備すると表示されます。",
    "装备有专用按键的皮肤后会在此显示。"
  ],
  "lobby": [
    "메인 로비",
    "Main lobby",
    "メインロビー",
    "主大厅"
  ],
  "room": [
    "게임방",
    "Game room",
    "ゲームルーム",
    "游戏房"
  ],
  "baccarat": [
    "바카라",
    "Baccarat",
    "バカラ",
    "百家乐"
  ],
  "roulette": [
    "룰렛",
    "Roulette",
    "ルーレット",
    "轮盘"
  ],
  "slot": [
    "슬롯",
    "Slots",
    "スロット",
    "老虎机"
  ],
  "blackjack": [
    "블랙잭",
    "Blackjack",
    "ブラックジャック",
    "二十一点"
  ],
  "dice": [
    "주사위",
    "Dice",
    "ダイス",
    "骰子"
  ],
  "holdem": [
    "홀덤",
    "Hold’em",
    "ホールデム",
    "德州扑克"
  ],
  "poker": [
    "포커",
    "Poker",
    "ポーカー",
    "扑克"
  ],
  "seotda": [
    "섯다",
    "Seotda",
    "ソッタ",
    "花牌索打"
  ],
  "seven": [
    "세븐 포커",
    "Seven-card poker",
    "セブンカードポーカー",
    "七张牌扑克"
  ],
  "spectate": [
    "관전",
    "Spectating",
    "観戦",
    "观战"
  ],
  "ironman": [
    "아이언맨",
    "Iron Man",
    "アイアンマン",
    "钢铁侠"
  ],
  "hulk": [
    "헐크",
    "Hulk",
    "ハルク",
    "浩克"
  ],
  "sasuke": [
    "사스케",
    "Sasuke",
    "サスケ",
    "佐助"
  ],
  "tablet": [
    "VIP 태블릿",
    "VIP Tablet",
    "VIP タブレット",
    "VIP 平板"
  ],
  "logout": [
    "로그아웃",
    "Log out",
    "ログアウト",
    "退出登录"
  ],
  "chips": [
    "칩",
    "Chips",
    "チップ",
    "筹码"
  ],
  "quickJump": [
    "빠른 이동",
    "Quick Jump",
    "クイック移動",
    "快速传送"
  ],
  "holdemSeotda": [
    "홀덤/섯다",
    "Hold’em / Seotda",
    "ホールデム／ソッタ",
    "德州扑克／花牌索打"
  ],
  "admin": [
    "관리자 콘솔",
    "Admin console",
    "管理コンソール",
    "管理员控制台"
  ],
  "view": [
    "시점 변경",
    "Change view",
    "視点変更",
    "切换视角"
  ],
  "move": [
    "이동",
    "Move",
    "移動",
    "移动"
  ],
  "stats": [
    "전적/자산",
    "Stats / balance",
    "戦績／資産",
    "战绩／资产"
  ],
  "release": [
    "커서 해제",
    "Release cursor",
    "カーソル解放",
    "释放光标"
  ],
  "inventory": [
    "인벤토리",
    "Inventory",
    "インベントリ",
    "物品栏"
  ]
};
const position = { ko: 0, en: 1, ja: 2, zh: 3 };
export const HTML_LANGUAGE = { ko: 'ko', en: 'en-US', ja: 'ja', zh: 'zh-Hans' };
export function localized(values, language = preferences.value.language) {
  return values?.[position[language]] || values?.[0] || '';
}
export function t(key, variables) {
  const message = localized(terms[key]);
  return variables ? message.replace(/\{(\w+)\}/g, (_, name) => variables[name] ?? '') : message;
}
