export const commonKeys = {
  "KeyW": [
    "앞으로 이동",
    "Move forward",
    "前へ移動",
    "向前移动"
  ],
  "KeyA": [
    "왼쪽으로 이동",
    "Move left",
    "左へ移動",
    "向左移动"
  ],
  "KeyS": [
    "뒤로 이동",
    "Move backward",
    "後ろへ移動",
    "向后移动"
  ],
  "KeyD": [
    "오른쪽으로 이동",
    "Move right",
    "右へ移動",
    "向右移动"
  ],
  "ShiftLeft": [
    "누른 상태에서 달리기",
    "Hold to sprint",
    "押している間は走る",
    "按住奔跑"
  ],
  "Space": [
    "점프하기 · 앉았을 때 일어나기",
    "Jump, or stand up when seated",
    "ジャンプ／着席中は立ち上がる",
    "跳跃，坐着时起身"
  ],
  "KeyE": [
    "가까운 문·NPC·게임기와 상호작용하기 · 앉았을 때 일어나기",
    "Interact with a nearby door, NPC or machine, or stand up",
    "近くのドア・NPC・台を操作／着席中は立ち上がる",
    "与附近的门、NPC 或游戏机互动，坐着时起身"
  ],
  "KeyV": [
    "1인칭과 3인칭 시점 전환",
    "Switch between first- and third-person views",
    "一人称視点と三人称視点を切り替える",
    "切换第一人称和第三人称视角"
  ],
  "Tab": [
    "VIP 태블릿 열기 또는 닫기",
    "Open or close the VIP Tablet",
    "VIP タブレットを開く／閉じる",
    "打开或关闭 VIP 平板"
  ],
  "Escape": [
    "마우스 커서 해제",
    "Release the mouse pointer",
    "マウスカーソルを解放",
    "释放鼠标光标"
  ],
  "KeyI": [
    "인벤토리 열기",
    "Open the inventory",
    "インベントリを開く",
    "打开物品栏"
  ],
  "AltLeft": [
    "누른 상태에서 캐릭터 중심으로 둘러보기",
    "Hold to look around your character",
    "押している間はキャラクターの周囲を見回す",
    "按住环视角色"
  ],
  "KeyF": [
    "주먹 동작 · 스킨에 따라 다른 기술",
    "Punch, or a skin-specific move",
    "パンチ／スキンによっては専用技",
    "出拳，部分皮肤有专属技能"
  ],
  "KeyG": [
    "발차기 동작 · 스킨에 따라 다른 기술",
    "Kick, or a skin-specific move",
    "キック／スキンによっては専用技",
    "踢击，部分皮肤有专属技能"
  ],
  "Digit1": [
    "춤 동작",
    "Dance emote",
    "ダンス",
    "跳舞动作"
  ],
  "Digit2": [
    "힙합 동작",
    "Hip-hop emote",
    "ヒップホップダンス",
    "嘻哈动作"
  ],
  "Digit3": [
    "말하기 동작",
    "Talk emote",
    "話す動作",
    "说话动作"
  ]
};
export const gameControls = {
  "baccarat": {
    keys: {
      Space: ['베팅 제출', 'Submit the bet', 'ベットを確定', '提交下注'],
      KeyR: ['담은 베팅 초기화', 'Clear the current bet', '現在のベットをクリア', '清空当前下注'],
      Escape: ['테이블에서 일어나기', 'Stand up from the table', 'テーブルから立ち上がる', '离开赌桌'],
    },
    "mouse": [
      "칩과 PLAYER·TIE·BANKER 구역을 클릭한 뒤 베팅 완료를 누르세요.",
      "Click a chip and PLAYER, TIE or BANKER, then submit your bet.",
      "チップと PLAYER・TIE・BANKER をクリックし、ベットを確定します。",
      "点击筹码和 PLAYER、TIE 或 BANKER 区域，再提交下注。"
    ],
    "camera": [
      "검지를 좌우로 움직여 선택하세요. 손바닥을 보인 뒤 주먹을 쥐어 칩을 집거나 놓고, V 손짓으로 베팅을 제출하세요.",
      "Move your index finger left or right. Show your palm and make a fist to pick up or place a chip. Make a V sign to submit.",
      "人差し指を左右に動かして選択します。手のひらを見せて握り、チップを取る／置く動作をします。V サインで確定します。",
      "食指左右移动选择。先张开手掌，再握拳拿起或放下筹码。做 V 手势提交。"
    ]
  },
  "blackjack": {
    "keys": {
      "KeyH": [
        "카드 한 장 받기 (HIT)",
        "Take one card (HIT)",
        "カードを1枚引く（HIT）",
        "再要一张牌（HIT）"
      ],
      "KeyS": [
        "카드를 더 받지 않기 (STAND)",
        "Keep your hand (STAND)",
        "カードを引かずに確定（STAND）",
        "不再要牌（STAND）"
      ],
      "KeyD": [
        "조건이 맞으면 더블 (DOUBLE)",
        "Double when allowed (DOUBLE)",
        "条件を満たす場合にダブル（DOUBLE）",
        "条件满足时加倍（DOUBLE）"
      ],
      "KeyP": [
        "조건이 맞으면 스플릿 (SPLIT)",
        "Split when allowed (SPLIT)",
        "条件を満たす場合にスプリット（SPLIT）",
        "条件满足时分牌（SPLIT）"
      ],
      "Escape": [
        "현재 게임 또는 열린 안내 닫기",
        "Close the current game or its open help",
        "ゲームまたは開いているガイドを閉じる",
        "关闭当前游戏或已打开的指南"
      ]
    },
    "mouse": [
      "칩을 선택해 베팅하고, 내 차례에 화면의 행동 버튼을 사용하세요.",
      "Select chips to bet, then use the action buttons on your turn.",
      "チップを選んでベットし、自分の番にアクションボタンを使います。",
      "选择筹码下注，轮到你时点击操作按钮。"
    ],
    "camera": [
      "검지를 좌우로 움직여 메뉴를 고르고 주먹으로 선택하세요. 베팅은 V 손짓으로 확정해요. 뒷면 카드는 주먹으로 집고 엄지와 검지를 벌려 들춰요.",
      "Move your index finger to choose a menu item and make a fist to select. Use a V sign to submit a bet. Grab a face-down card with a fist and spread your thumb and index finger to peek.",
      "人差し指を左右に動かし、握って選択します。V サインでベットを確定します。裏向きのカードは手を握ってつかみ、親指と人差し指を広げてめくります。",
      "食指左右移动菜单，握拳选择。V 手势确认下注。握拳抓住背面牌，分开拇指和食指查看。"
    ]
  },
  "roulette": {
    "keys": {
      "KeyR": [
        "마지막으로 놓은 칩 되돌리기",
        "Undo the last chip placement",
        "最後に置いたチップを取り消す",
        "撤销最后一次放筹码"
      ],
      "Space": [
        "베팅 구역에 선택한 칩 놓기",
        "Place the selected chip on the bet",
        "ベット欄に選択したチップを置く",
        "在投注区放下所选筹码"
      ],
      "Escape": [
        "베팅 선택창 닫기",
        "Close the betting selection",
        "ベット選択画面を閉じる",
        "关闭下注选择窗口"
      ]
    },
    "mouse": [
      "숫자나 구역을 클릭한 뒤 칩을 고르고 BAT!로 제출하세요.",
      "Click a number or area, pick a chip, and submit with BAT!",
      "数字かエリアをクリックしてチップを選び、BAT! で確定します。",
      "点击数字或区域，选择筹码，然后按 BAT! 提交。"
    ],
    "camera": [
      "검지로 숫자·칩을 잠시 가리켜 고르고, 주먹으로 칩을 놓으세요. 검지를 아래로 내리면 칩 선택이 해제돼요.",
      "Point briefly at a number or chip to select it. Make a fist to place a chip, or point down to clear the chip selection.",
      "人差し指で数字やチップをしばらく指し、握ってチップを置きます。下に向けるとチップ選択を解除します。",
      "食指短暂停留选择数字或筹码，握拳放下筹码。食指向下取消筹码选择。"
    ]
  },
  "slot": {
    keys: {
      Space: ['슬롯 스핀 시작', 'Start a spin', 'スピンを開始', '开始旋转'],
      Escape: ['게임 자리 나가기', 'Leave the machine', '台から離れる', '离开机器'],
    },
    "mouse": [
      "칩을 고른 뒤 클래식 레버를 당기거나 디지털 스핀 버튼을 누르세요.",
      "Choose a chip, then pull the classic lever or click Spin on a digital cabinet.",
      "チップを選び、クラシック台のレバーを引くか、デジタル台のスピンを押します。",
      "选择筹码后，拉动经典机拉杆或点击数字机的旋转按钮。"
    ],
    "camera": [
      "검지를 좌우로 움직여 칩을 골라요. 클래식은 주먹을 쥐어 레버를 당기고, 디지털은 주먹을 쥐었다 펴서 스핀해요.",
      "Move your index finger left or right to choose chips. Make a fist to pull a classic lever. On a digital cabinet, make a fist and open it to spin.",
      "人差し指を左右に動かしてチップを選びます。クラシック台は握ってレバーを引き、デジタル台は握ってから開くと回転します。",
      "食指左右移动选择筹码。经典机握拳拉杆，数字机握拳后张开手掌开始旋转。"
    ]
  },
  "dice": {
    "keys": {
      "ArrowLeft": [
        "선택 항목 이동",
        "Move between choices",
        "選択項目を移動",
        "切换选项"
      ],
      "ArrowRight": [
        "선택 항목 이동",
        "Move between choices",
        "選択項目を移動",
        "切换选项"
      ],
      "Enter": [
        "선택한 항목 확정",
        "Confirm the selected item",
        "選んだ項目を確定",
        "确认所选项目"
      ],
      "Escape": [
        "현재 게임 또는 열린 안내 닫기",
        "Close the current game or its open help",
        "ゲームまたは開いているガイドを閉じる",
        "关闭当前游戏或已打开的指南"
      ]
    },
    "mouse": [
      "화면에서 칩과 선택 항목을 클릭하세요.",
      "Click chips and choices on the screen.",
      "画面のチップや選択項目をクリックします。",
      "点击屏幕上的筹码和选项。"
    ],
    "camera": [
      "검지를 좌우로 움직여 항목을 고르고 주먹을 쥐어 확정하세요.",
      "Move your index finger left or right to choose, then make a fist to confirm.",
      "人差し指を左右に動かして選択し、握って確定します。",
      "食指左右移动选择，握拳确认。"
    ]
  },
  "holdem": {
    "keys": {
      "Space": [
        "결과 표시 중 다음 라운드로 진행",
        "Start the next hand when the result is shown",
        "結果表示中に次のラウンドへ進む",
        "显示结果时进入下一局"
      ]
    },
    "mouse": [
      "빈 자리를 클릭해 앉고, 내 차례에 표시되는 행동 버튼을 누르세요.",
      "Click an open seat, then use the action buttons on your turn.",
      "空席をクリックして座り、自分の番に行動ボタンを使います。",
      "点击空座入座，轮到你时使用操作按钮。"
    ]
  },
  "seven": {
    "keys": {
      "Space": [
        "결과 표시 중 다음 라운드로 진행",
        "Start the next hand when the result is shown",
        "結果表示中に次のラウンドへ進む",
        "显示结果时进入下一局"
      ]
    },
    mouse: ['빈 자리 또는 AI 자리를 클릭해 앉고, 내 차례에 행동 버튼을 누르세요.', 'Click an empty or AI seat to join, then use the action buttons on your turn.', '空席か AI の席をクリックし、自分の番に行動ボタンを押します。', '点击空位或 AI 座位入座，轮到你时点击操作按钮。'],
  },
  "seotda": {
    mouse: ['자리를 고르고 핸드 시작을 누르세요. 패 버리기 단계에서는 카드 하나를 골라 확정하세요.', 'Pick a seat and start the hand. When prompted to discard, select one card and confirm.', '席を選んでハンドを始めます。捨て札を求められたら、カードを1枚選んで確定します。', '选择座位并开始发牌。需要弃牌时，选一张牌并确认。'],
  },
  "poker": {
    "keys": {
      KeyV: ['내 카드 모두 확인', 'Reveal all your cards', '自分のカードをすべて見る', '查看自己的全部手牌'],
      Escape: ['카드 확인 또는 레이즈 메뉴 취소', 'Cancel the card peek or raise menu', 'カード確認またはレイズメニューを取り消す', '取消看牌或加注菜单'],
      "ArrowLeft": [
        "선택 항목 이동",
        "Move between choices",
        "選択項目を移動",
        "切换选项"
      ],
      "ArrowRight": [
        "선택 항목 이동",
        "Move between choices",
        "選択項目を移動",
        "切换选项"
      ],
      "Enter": [
        "선택한 항목 확정",
        "Confirm selected item",
        "選択を確定",
        "确认所选项目"
      ]
    },
    camera: ['검지를 좌우로 움직여 메뉴를 고르고 주먹을 쥐어 선택하세요. 카드를 잡은 뒤 엄지와 검지를 벌려 확인하세요.', 'Move your index finger left or right to highlight a menu option and make a fist to select it. After gripping a card, spread your thumb and index finger to peek.', '人差し指を左右に動かし、握ってメニューを選びます。カードをつかんだ後、親指と人差し指を広げて確認します。', '左右移动食指切换菜单选项，握拳选择。捏住卡牌后，张开拇指和食指看牌。'],
  },
  "spectate": {
    "keys": {
      "Escape": [
        "관전 닫기",
        "Leave spectator view",
        "観戦を終了",
        "退出观战"
      ]
    }
  },
  "room": {
    "keys": {
      "KeyE": [
        "가까운 문·NPC·게임기와 상호작용하기 · 앉았을 때 일어나기",
        "Interact with a nearby door, NPC or machine, or stand up",
        "近くのドア・NPC・台を操作／着席中は立ち上がる",
        "与附近的门、NPC 或游戏机互动，坐着时起身"
      ]
    },
    "mouse": [
      "입장이나 안내 버튼이 표시될 때 클릭하세요.",
      "Click the entry or guide button when it appears.",
      "入場やガイドのボタンが表示されたらクリックします。",
      "显示入场或指南按钮时点击。"
    ]
  }
};
export const skinControls = {
  "IRONMAN": {
    "name": "ironman",
    "keys": {
      "KeyT": [
        "슈트 착용 또는 해제",
        "Equip or remove the suit",
        "スーツを装着・解除する",
        "穿上或脱下战甲"
      ],
      "Space": [
        "슈트 착용 후 두 번 눌러 비행 전환 · 비행 중 상승",
        "Double-tap while suited to toggle flight. Hold while flying to ascend.",
        "スーツ装着後に2回で飛行切替／飛行中は上昇",
        "穿上战甲后双击切换飞行，飞行时按住上升"
      ],
      "KeyC": [
        "비행 중 하강",
        "Descend while flying",
        "飛行中に下降",
        "飞行时下降"
      ],
      "KeyF": [
        "슈트 착용 중 빔",
        "Fire a beam while suited",
        "スーツ装着中にビーム",
        "穿上战甲时发射光束"
      ],
      "KeyG": [
        "슈트 착용 중 미사일",
        "Fire missiles while suited",
        "スーツ装着中にミサイル",
        "穿上战甲时发射导弹"
      ],
      "KeyR": [
        "슈트 착용 중 지상에서 궁극기",
        "Use the ultimate while suited and on the ground",
        "スーツ装着中に地上で必殺技",
        "穿上战甲且在地面时释放终极技能"
      ]
    }
  },
  "HULK": {
    "name": "hulk",
    "keys": {
      "KeyT": [
        "헐크 변신 또는 해제",
        "Transform into or out of Hulk",
        "ハルクに変身／解除する",
        "变身浩克或解除变身"
      ],
      "KeyR": [
        "헐크로 변신한 상태에서 지상 궁극기",
        "Use the ground ultimate while transformed",
        "変身中に地上で必殺技",
        "变身后在地面释放终极技能"
      ]
    }
  },
  "SASUKE": {
    "name": "sasuke",
    "keys": {
      "Space": [
        "공중에서 한 번 더 눌러 이단 점프",
        "Press again in the air to double-jump",
        "空中でもう一度押して二段ジャンプ",
        "在空中再按一次二段跳"
      ],
      "KeyG": [
        "화둔 발사",
        "Launch a fireball",
        "火遁を放つ",
        "发射火球"
      ],
      "KeyR": [
        "지상에서 기린 발동",
        "Use Kirin on the ground",
        "地上で麒麟を発動",
        "在地面施放麒麟"
      ]
    }
  }
};
export const defaultMouse = [
  "화면을 클릭해 시점을 잡고 마우스로 둘러보세요.",
  "Click the game view, then move the mouse to look around.",
  "画面をクリックしてマウスで見回します。",
  "点击游戏画面后移动鼠标环顾四周。"
];
export const keyboardRows = [
  'Escape Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace',
  'Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight',
  'CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter',
  'ShiftLeft KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight',
  'ControlLeft AltLeft Space AltRight ControlRight ArrowUp ArrowLeft ArrowDown ArrowRight',
].map(row => row.split(' '));
export const keyAliases = { AltRight: 'AltLeft', ShiftRight: 'ShiftLeft' };
const symbols = {
  Escape: 'Esc', Backspace: '⌫', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt',
  AltRight: 'Alt', ShiftLeft: 'Shift', ShiftRight: 'Shift', CapsLock: 'Caps',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Minus: '−', Equal: '=',
  BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: '’', Comma: ',', Period: '.', Slash: '/',
};
export function keyLabel(code) { return symbols[code] || code.replace(/^(Key|Digit)/, ''); }
