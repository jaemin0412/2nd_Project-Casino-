const rounds = {
  'slot-room': {
    prompt: '연습 칩 100을 고르고 클래식 슬롯을 돌려 보세요.',
    choose: '100칩 선택', play: '연습 스핀',
    ready: '100칩을 선택했어요. 스핀을 눌러 세 릴을 확인하세요.',
    frames: ['7 · … · …', '7 · 7 · …', '7 · 7 · 7'],
    result: '세 릴에 7이 일치한 당첨 예시입니다. 기계별 지급 조건은 설명에서 확인할 수 있어요.',
  },
  'holdem-room': {
    prompt: '내 패 A♠ · A♥로 텍사스 홀덤의 공개 카드 진행을 체험해 보세요.',
    choose: '내 패 확인', play: '공개 카드 받기',
    ready: '내 패는 A 원페어예요. 테이블에 공개되는 카드를 확인하세요.',
    frames: ['A♦ · 8♣ · 2♥', 'A♦ · 8♣ · 2♥ · 5♠', 'A♦ · 8♣ · 2♥ · 5♠ · K♣'],
    result: '내 패와 공개 카드를 합치면 A 트리플이 가장 높은 족보예요.',
  },
};

export function getPracticeDemo(roomId) {
  const round = rounds[roomId];
  if (!round) return undefined;
  return (host) => {
    const description = document.createElement('p');
    const cards = document.createElement('p');
    const button = document.createElement('button');
    const practice = document.createElement('small');
    cards.className = 'guide-practice-cards';
    cards.setAttribute('aria-live', 'polite');
    button.type = 'button';
    button.className = 'guide-close guide-primary';
    practice.textContent = '연습 결과는 실제 잔액에 반영되지 않습니다.';
    host.append(description, cards, button, practice);

    let step = -2;
    function update() {
      description.textContent = step === -2 ? round.prompt : step < 2 ? round.ready : round.result;
      cards.textContent = round.frames[step] ?? '';
      button.textContent = step === -2 ? round.choose : step === 2 ? '다시 연습' : step < 0 ? round.play : '다음';
    }
    button.addEventListener('click', () => {
      step = step === 2 ? -2 : step + 1;
      update();
    });
    update();
    return () => host.replaceChildren();
  };
}
