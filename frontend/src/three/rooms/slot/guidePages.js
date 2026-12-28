import { slotPaytables } from '../../../games/slot/paytable.js';

const pages = [
  {
    title: '골든 세븐 · 클래식',
    rules: [
      '릴 3개의 최종 심볼을 봐요. 같은 심볼 3개가 나오면 당첨이에요.',
      '7이나 체리는 2개만 나와도 당첨이에요. 두 심볼이 붙어 있을 필요는 없어요.',
      '예시 · BAR · BAR · BAR → 8배 지급',
      '예시 · 벨 · BAR · BAR → 미적중',
    ],
    paytable: 'slot-left-1',
  },
  {
    title: '노바 오빗 · 5릴 멀티라인',
    rules: [
      '가로 3줄과 위아래로 꺾이는 2줄, 총 5개의 당첨선을 확인해요.',
      '한 당첨선의 맨 왼쪽에서부터 같은 심볼이 3개 이상 연속으로 나와야 당첨이에요.',
      '예시 · BAR · BAR · BAR · 벨 · 레몬 → 그 선의 3개 일치',
      '예시 · 벨 · BAR · BAR · BAR · 레몬 → 그 선은 미적중',
      '베팅액은 5개 선에 나뉘어요. 500칩을 걸고 한 선에서 3개가 맞으면 100칩 × 5로 500칩을 돌려받아요. 여러 선의 지급액은 합산해요.',
    ],
  },
  {
    title: '프리즘 볼트 · 프리스핀',
    rules: [
      '기본 당첨은 클래식과 같아요. 같은 심볼 3개 또는 7이나 체리 2개가 당첨이에요.',
      '유료 스핀에서 벨이 2개 이상 나오면 추가 베팅 없이 3번 돌아가요.',
      '예시 · 벨 · BAR · 벨 → 기본 배당은 없고 프리스핀 3회가 시작돼요.',
      '기본 스핀과 무료 3회의 지급액을 합산해요. 무료 스핀에서 벨이 다시 2개 나와도 횟수는 늘어나지 않아요.',
    ],
  },
  {
    title: '솔라 트레저 · 홀드 앤 스핀',
    rules: [
      '기본 당첨선은 노바 오빗과 같아요. 코인은 일반 심볼의 연속 일치에 포함되지 않아요.',
      '화면 어디든 코인 6개 이상이 나오면 보너스가 시작돼요. 코인 5개면 보너스는 발동하지 않아요.',
      '나온 코인은 칸에 고정되고 빈칸만 다시 돌아요. 처음 3회가 주어지고 새 코인이 나오면 남은 횟수가 3회로 채워져요.',
      '빈칸이 모두 차거나 남은 횟수가 0이 되면, 코인 배율 합계 × 베팅액을 기본 당첨금에 더해요.',
      '예시 · 베팅 100칩, 코인 배율 합계 10배 → 보너스 1,000칩 지급',
    ],
  },
];

export function addSlotGuidePages(dialog, close) {
  const overview = document.createElement('section');
  overview.append(...Array.from(dialog.children).filter((child) => child !== close));

  const sections = [overview, ...pages.map(({ title, rules, paytable }) => {
    const section = document.createElement('section');
    const heading = document.createElement('h2');
    heading.textContent = title;
    section.append(heading);

    const list = document.createElement('ul');
    for (const rule of rules) {
      const item = document.createElement('li');
      item.textContent = rule;
      list.append(item);
    }
    section.append(list);

    if (paytable) {
      const heading = document.createElement('h3');
      heading.textContent = '배당표';
      const payouts = document.createElement('ul');
      for (const [combination, multiplier] of slotPaytables[paytable].rows) {
        const item = document.createElement('li');
        item.textContent = `${combination} · ${multiplier}`;
        payouts.append(item);
      }
      section.append(heading, payouts);
    }
    return section;
  })];

  const footer = document.createElement('footer');
  footer.className = 'slot-guide-footer';
  const previous = document.createElement('button');
  previous.type = 'button';
  previous.className = 'guide-close';
  previous.textContent = '이전';
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'guide-close';
  next.textContent = '다음';
  const count = document.createElement('span');
  count.setAttribute('aria-live', 'polite');
  footer.append(previous, count, next);
  if (close) footer.append(close);
  dialog.append(...sections, footer);

  let page = 0;
  function showPage(index) {
    page = index;
    sections.forEach((section, position) => { section.hidden = position !== page; });
    previous.disabled = page === 0;
    next.disabled = page === sections.length - 1;
    count.textContent = `${page + 1} / ${sections.length}`;
    dialog.scrollTop = 0;
  }

  function goTo(position) {
    showPage(position);
    const heading = sections[page].querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  previous.addEventListener('click', () => goTo(page - 1));
  next.addEventListener('click', () => goTo(page + 1));

  return () => showPage(0);
}
