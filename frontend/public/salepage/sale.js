const products = [
  {
    "id": "saucebag",
    "photo": "01_saucebag",
    "category": "LEATHER GOODS",
    "name": "소스백 01",
    "subtitle": "Signature leather handbag",
    "description": "브라운 계열의 부드러운 가죽과 금빛 장식. 짧은 손잡이와 둥근 플랩이 단정한 실루엣을 완성합니다.",
    "price": 249000,
    "colors": [
      [
        "소스 브라운",
        "#582619"
      ],
      [
        "블랙",
        "#241f24"
      ],
      [
        "체스트넛",
        "#6b3927"
      ],
      [
        "카멜",
        "#86634d"
      ],
      [
        "와인",
        "#552b3d"
      ]
    ],
    "specs": [
      [
        "소재 콘셉트",
        "가죽 · 금색 금속"
      ],
      [
        "형태",
        "탑 핸들 · 플랩 잠금"
      ],
      [
        "연출",
        "가방 본체, 손잡이, 봉제선, 지퍼"
      ]
    ]
  },
  {
    "id": "silk65",
    "photo": "02_silk65",
    "category": "SILK COLLECTION",
    "name": "앞치마 65",
    "subtitle": "Silk scarf",
    "description": "아이보리 컬러에 따뜻한 붉은색 테두리를 두른 실크 스카프. 흐르는 듯한 주름과 고운 광택이 특징입니다.",
    "price": 89000,
    "colors": [
      [
        "아이보리",
        "#ffead2"
      ],
      [
        "로즈",
        "#c5a197"
      ],
      [
        "세이지",
        "#96b5a6"
      ],
      [
        "라벤더",
        "#c7b6dc"
      ],
      [
        "샴페인",
        "#f6d3aa"
      ]
    ],
    "specs": [
      [
        "소재 콘셉트",
        "실크"
      ],
      [
        "형태",
        "정사각형 스카프"
      ],
      [
        "연출",
        "대비 색상의 테두리와 부드러운 주름"
      ]
    ]
  },
  {
    "id": "earcuff",
    "photo": "03_earcuff",
    "category": "JEWELRY",
    "name": "콩나물 추가",
    "subtitle": "Pearl accent ear cuff",
    "description": "부드러운 곡선을 따라 이어지는 금빛 이어커프. 진주빛 포인트가 섬세한 반사를 더합니다.",
    "price": 69000,
    "colors": [
      [
        "골드",
        "#c5a268"
      ],
      [
        "실버",
        "#e3d8c5"
      ],
      [
        "로즈 골드",
        "#c89882"
      ],
      [
        "샴페인 골드",
        "#a89c83"
      ],
      [
        "웜 골드",
        "#daaa83"
      ]
    ],
    "specs": [
      [
        "소재 콘셉트",
        "금속 · 진주빛 장식"
      ],
      [
        "형태",
        "오픈형 이어커프"
      ],
      [
        "연출",
        "곡선 금속 링과 포인트 스톤"
      ]
    ]
  },
  {
    "id": "ceramic",
    "photo": "04_ceramic",
    "category": "TABLEWARE",
    "name": "빈 접시 01",
    "subtitle": "Hand-glaze inspired ceramic tray",
    "description": "깊은 색감의 유약과 얇은 골드 림이 어우러진 세라믹 트레이. 낮은 굽과 오목한 형태가 안정감을 줍니다.",
    "price": 59000,
    "colors": [
      [
        "에스프레소",
        "#37261e"
      ],
      [
        "샌드",
        "#927e66"
      ],
      [
        "딥 그린",
        "#2d4949"
      ],
      [
        "코코아",
        "#705244"
      ],
      [
        "플럼",
        "#3d354d"
      ]
    ],
    "specs": [
      [
        "소재 콘셉트",
        "유약 세라믹 · 금빛 림"
      ],
      [
        "형태",
        "낮은 접시형 트레이"
      ],
      [
        "연출",
        "곡면 유약, 둥근 가장자리"
      ]
    ]
  },
  {
    "id": "candle",
    "photo": "05_candle",
    "category": "HOME FRAGRANCE",
    "name": "볶음밥 타임",
    "subtitle": "After Dinner scented candle",
    "description": "따뜻한 앰버빛 유리 용기에 담긴 향초. 크림색 라벨과 차분한 골드 포인트로 저녁 식사 후의 분위기를 표현합니다.",
    "price": 49000,
    "colors": [
      [
        "앰버",
        "#a85f2b"
      ],
      [
        "버건디",
        "#8b3433"
      ],
      [
        "올리브",
        "#626d39"
      ],
      [
        "네이비",
        "#3b566f"
      ],
      [
        "플럼",
        "#46344b"
      ]
    ],
    "specs": [
      [
        "소재 콘셉트",
        "컬러 유리 · 왁스"
      ],
      [
        "형태",
        "원통형 캔들"
      ],
      [
        "연출",
        "유리의 두께와 라벨, 심지"
      ]
    ]
  }
];
const photo = p => '../brands/aguccim/photos/' + p.photo + '.jpg';
const $ = id => document.getElementById(id);
const won = value => '₩' + value.toLocaleString('ko-KR');
const cart = [];
let current = products.find(p => p.id === new URLSearchParams(location.search).get('product')) || products[0];
let selected = 0;

function render() {
  document.title = current.name + ' | aGUCCIm';
  $('hero').src = photo(current);
  $('hero').alt = current.name + ' 광고 이미지';
  $('category').textContent = current.category;
  $('name').textContent = current.name;
  $('subtitle').textContent = current.subtitle;
  $('description').textContent = current.description;
  $('price').textContent = won(current.price);
  $('quantity').value = '1';
  $('feedback').textContent = '';
  $('specs').replaceChildren(...current.specs.flatMap(([key,value]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent=key;dd.textContent=value;return [dt,dd];
  }));
  renderColors();
  for (const card of $('catalog').children) card.classList.toggle('active', card.dataset.id === current.id);
}
function renderColors() {
  $('color-name').textContent = current.colors[selected][0];
  $('colors').replaceChildren(...current.colors.map(([name,color],i) => {
    const button=document.createElement('button');
    button.type='button';button.style.setProperty('--swatch',color);
    button.setAttribute('aria-label',name);button.title=name;
    button.setAttribute('aria-pressed',String(i===selected));
    button.addEventListener('click',()=>{selected=i;renderColors()});
    return button;
  }));
}
for (const p of products) {
  const a=document.createElement('a');a.href='?product='+p.id;a.dataset.id=p.id;
  const img=document.createElement('img');img.src=photo(p);img.alt=p.name;img.loading='lazy';
  const label=document.createElement('strong');label.textContent=p.name;
  const sub=document.createElement('span');sub.textContent=p.category;
  a.append(img,sub,label);
  a.addEventListener('click', event => {
    event.preventDefault();
    history.pushState(null, '', '?product=' + p.id);
    current = p;
    selected = 0;
    render();
    document.getElementById('collection').scrollIntoView({ behavior: 'smooth' });
  });
  $('catalog').append(a);
}
function add() {
  const color=current.colors[selected][0], quantity=Number($('quantity').value);
  const existing=cart.find(item=>item.id===current.id && item.color===color);
  if(existing) existing.quantity+=quantity;
  else cart.push({id:current.id, name:current.name, price:current.price, color, quantity});
  $('feedback').textContent=current.name+' · '+color+' '+quantity+'개 담았습니다.';
  renderCart();
}
function renderCart() {
  $('cart-count').textContent=cart.reduce((n,item)=>n+item.quantity,0);
  const entries=cart.map((item,index)=>{
    const line=document.createElement('div');line.className='cart-line';
    const text=document.createElement('div');const title=document.createElement('b'), detail=document.createElement('span');
    title.textContent=item.name;detail.textContent=item.color+' · '+item.quantity+'개';text.append(title,detail);
    const amount=document.createElement('b');amount.textContent=won(item.price*item.quantity);
    const remove=document.createElement('button');remove.type='button';remove.textContent='삭제';
    remove.addEventListener('click',()=>{cart.splice(index,1);renderCart()});
    line.append(text,amount,remove);return line;
  });
  if(!entries.length){const empty=document.createElement('p');empty.textContent='장바구니가 비어 있습니다.';entries.push(empty);}
  $('cart-items').replaceChildren(...entries);
  $('total').textContent=won(cart.reduce((n,item)=>n+item.price*item.quantity,0));
  $('order').disabled=!cart.length;
}
function showCart() {
 $('order-feedback').textContent='';renderCart();
 if(!$('cart-dialog').open) $('cart-dialog').showModal();
}
$('add').addEventListener('click', add);
$('buy').addEventListener('click',()=>{add();showCart()});
$('cart-open').addEventListener('click',showCart);
$('cart-close').addEventListener('click',()=> $('cart-dialog').close());
$('order').addEventListener('click',()=>{
 if(!cart.length)return;
 cart.length=0;renderCart();$('order-feedback').textContent='가상 주문을 확인했습니다. 실제 결제 및 배송은 진행되지 않습니다.';
});
render();
window.addEventListener('popstate', () => {
  current = products.find(p => p.id === new URLSearchParams(location.search).get('product')) || products[0];
  selected = 0;
  render();
});
