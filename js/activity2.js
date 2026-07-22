/* ---------- 활동2 : 직육면체의 전개도를 찾는 방법 4가지 ---------- */
/* 순수 Vanilla JS + DOM. Three.js/esbuild 번들링이 필요 없는 2D 인터랙션이라
   nav.js/problem.js와 동일하게 일반 <script> 태그(비-모듈)로 로드한다. */

const FACE_COLORS = ['#8FE3C0', '#FFC9A8', '#C9B8E8', '#FFE29A', '#9FD3F0', '#F49BB0'];

const act2Practice = document.getElementById('act2Practice');
const act2MethodBtns = [...document.querySelectorAll('#act2MethodCol .method-btn')];
let act2CurrentMethod = 1;

act2MethodBtns.forEach(btn => {
  btn.addEventListener('click', () => selectMethod(Number(btn.dataset.m)));
});

function selectMethod(n){
  act2CurrentMethod = n;
  act2MethodBtns.forEach(b => b.classList.toggle('active', Number(b.dataset.m) === n));
  renderMethod(n);
}

function renderMethod(n){
  act2Practice.innerHTML = '';
  if(n === 1) renderMethod1();
  else if(n === 2) renderMethod2();
  else if(n === 3) renderMethod3();
  else if(n === 4) renderMethod4();
}

/* ---------- 공통 유틸 : 격자 전개도를 DOM으로 렌더링 ---------- */
const FOLD_LINE = '2px dashed var(--ink)';
const CUT_LINE = '2px solid var(--ink)';

function buildNetDOM(container, cells, cellPx, opts){
  opts = opts || {};
  const rs = cells.map(c => c.r), cs = cells.map(c => c.c);
  const minR = Math.min.apply(null, rs), maxR = Math.max.apply(null, rs);
  const minC = Math.min.apply(null, cs), maxC = Math.max.apply(null, cs);
  container.innerHTML = '';
  container.style.width = ((maxC - minC + 1) * cellPx) + 'px';
  container.style.height = ((maxR - minR + 1) * cellPx) + 'px';
  const els = {};
  cells.forEach(cell => {
    const div = document.createElement('div');
    div.className = 'a2-cell' + (opts.clickable ? ' a2-clickable' : '');
    div.style.width = cellPx + 'px';
    div.style.height = cellPx + 'px';
    div.style.left = ((cell.c - minC) * cellPx) + 'px';
    div.style.top = ((cell.r - minR) * cellPx) + 'px';
    if(cell.bg) div.style.background = cell.bg;
    container.appendChild(div);
    els[cell.id] = div;
  });
  // 인접한 칸끼리 맞닿은 변 = 접히는 선(점선), 그 외 바깥 둘레 = 실선
  cells.forEach(cell => {
    const el = els[cell.id];
    const hasTop    = cells.some(o => o.r === cell.r - 1 && o.c === cell.c);
    const hasBottom = cells.some(o => o.r === cell.r + 1 && o.c === cell.c);
    const hasLeft   = cells.some(o => o.c === cell.c - 1 && o.r === cell.r);
    const hasRight  = cells.some(o => o.c === cell.c + 1 && o.r === cell.r);
    el.style.borderTop    = hasTop    ? FOLD_LINE : CUT_LINE;
    el.style.borderBottom = hasBottom ? FOLD_LINE : CUT_LINE;
    el.style.borderLeft   = hasLeft   ? FOLD_LINE : CUT_LINE;
    el.style.borderRight  = hasRight  ? FOLD_LINE : CUT_LINE;
  });
  return { els: els, minR: minR, minC: minC, maxR: maxR, maxC: maxC };
}

/* 실제 cm 치수(x,y,w,h)로 배치된 전개도를 틈 없이 렌더링 + 접히는 선/바깥선 자동 계산 */
function buildCuboidNetDOM(container, faces, scale, opts){
  opts = opts || {};
  const minX = Math.min.apply(null, faces.map(f => f.x));
  const minY = Math.min.apply(null, faces.map(f => f.y));
  const maxX = Math.max.apply(null, faces.map(f => f.x + f.w));
  const maxY = Math.max.apply(null, faces.map(f => f.y + f.h));
  container.innerHTML = '';
  container.style.width = ((maxX - minX) * scale) + 'px';
  container.style.height = ((maxY - minY) * scale) + 'px';
  const els = {};
  faces.forEach(f => {
    const div = document.createElement('div');
    div.className = 'a2-cell' + (opts.clickable ? ' a2-clickable' : '');
    div.style.left = ((f.x - minX) * scale) + 'px';
    div.style.top = ((f.y - minY) * scale) + 'px';
    div.style.width = (f.w * scale) + 'px';
    div.style.height = (f.h * scale) + 'px';
    container.appendChild(div);
    els[f.id] = div;
  });
  const EPS = 0.01;
  const overlap = (a1, a2, b1, b2) => Math.max(a1, b1) < Math.min(a2, b2) - EPS;
  faces.forEach(f => {
    const el = els[f.id];
    const hasLeft = faces.some(o => o !== f && Math.abs(o.x + o.w - f.x) < EPS && overlap(o.y, o.y + o.h, f.y, f.y + f.h));
    const hasRight = faces.some(o => o !== f && Math.abs(f.x + f.w - o.x) < EPS && overlap(o.y, o.y + o.h, f.y, f.y + f.h));
    const hasTop = faces.some(o => o !== f && Math.abs(o.y + o.h - f.y) < EPS && overlap(o.x, o.x + o.w, f.x, f.x + f.w));
    const hasBottom = faces.some(o => o !== f && Math.abs(f.y + f.h - o.y) < EPS && overlap(o.x, o.x + o.w, f.x, f.x + f.w));
    el.style.borderTop    = hasTop    ? FOLD_LINE : CUT_LINE;
    el.style.borderBottom = hasBottom ? FOLD_LINE : CUT_LINE;
    el.style.borderLeft   = hasLeft   ? FOLD_LINE : CUT_LINE;
    el.style.borderRight  = hasRight  ? FOLD_LINE : CUT_LINE;
  });
  return els;
}

function shapeEl(shape, color){
  const s = document.createElement('span');
  s.className = 'a2-shape a2-shape-' + shape;
  s.style.borderColor = color;
  if(shape === 'triangle') s.style.borderBottomColor = color;
  return s;
}

/* =========================================================
   방법1 : 합동인 면이 세 쌍인지 확인
   ========================================================= */
const PAIR_STYLE = {
  P1: { shape:'square',   color:'#3E9C6C', label:'앞·뒤면' },
  P2: { shape:'circle',   color:'#E2577A', label:'위·아래면' },
  P3: { shape:'triangle', color:'#3B6FE0', label:'옆면' }
};
const M1_SCALE = 9; // px per cm

/* 직육면체(가로 W, 세로 H, 높이 D, 단위 cm)를 실제 전개도 모양(십자형)으로 배치.
   앞/뒤(P1)=W×H, 위/아래(P2)=W×D, 옆/옆(P3)=D×H  -- 세 쌍의 크기가 서로 다르게 계산됨 */
function makeCuboidNetFaces(W, H, D){
  return [
    { id:'front',  x:D,     y:D,   w:W, h:H, pair:'P1' },
    { id:'back',   x:D+W+D, y:D,   w:W, h:H, pair:'P1' },
    { id:'top',    x:D,     y:0,   w:W, h:D, pair:'P2' },
    { id:'bottom', x:D,     y:D+H, w:W, h:D, pair:'P2' },
    { id:'left',   x:0,     y:D,   w:D, h:H, pair:'P3' },
    { id:'right',  x:D+W,   y:D,   w:D, h:H, pair:'P3' }
  ];
}

/* 실제 전개도처럼 이어져 있지만(변끼리 딱 맞닿음), 마주보는 면끼리는 크기가 어긋나도록 만든 "잘못된 전개도" */
function makeMismatchedNetFaces(){
  const W=16, H=10, Dtop=5, Dbottom=8, Dleft=6, Dright=9, Wback=12;
  return [
    { id:'front',  x:Dleft,          y:Dtop,   w:W,     h:H,       pair:'P1' },
    { id:'back',   x:Dleft+W+Dright, y:Dtop,   w:Wback, h:H,       pair:'P1' },
    { id:'top',    x:Dleft,          y:0,      w:W,     h:Dtop,    pair:'P2' },
    { id:'bottom', x:Dleft,          y:Dtop+H, w:W,     h:Dbottom, pair:'P2' },
    { id:'left',   x:0,              y:Dtop,   w:Dleft, h:H,       pair:'P3' },
    { id:'right',  x:Dleft+W,        y:Dtop,   w:Dright,h:H,       pair:'P3' }
  ];
}

const M1_VALID_NETS = [
  makeCuboidNetFaces(18, 10, 7),
  makeCuboidNetFaces(11, 15, 8)
];
const M1_INVALID_NET = makeMismatchedNetFaces();

let m1Idx = 0;
let m1Selected = null;
let m1Found = 0;

function renderMethod1(){
  m1Idx = 0;
  act2Practice.innerHTML =
    '<p class="a2-sub-title">✅ 방법 1 · 합동인 면 세 쌍 찾기</p>' +
    '<p style="font-size:14px;color:var(--ink-soft);margin:0;align-self:flex-start;">아래 전개도에서 <b>모양과 크기가 똑같은 면(합동인 면)</b> 두 개를 순서대로 클릭해서 세 쌍을 모두 찾아보세요.</p>' +
    '<div class="a2-row">' +
      '<div class="a2-col">' +
        '<span class="a2-col-label">🟢 예시 전개도 (직접 짝을 찾아보세요)</span>' +
        '<div class="a2-net" id="m1NetGood"></div>' +
        '<div class="a2-counter" id="m1Counter">찾은 쌍: 0 / 3</div>' +
      '</div>' +
      '<div class="a2-col">' +
        '<span class="a2-col-label">🔴 잘못된 전개도 (비교해 보세요)</span>' +
        '<div class="a2-net" id="m1NetBad"></div>' +
      '</div>' +
    '</div>' +
    '<div class="a2-feedback" id="m1Feedback">합동인 면 두 개를 클릭해서 짝을 지어 보세요.</div>' +
    '<div class="a2-btn-row"><button class="a2-ghost-btn" id="m1NextBtn">🔄 다른 예시 보기</button></div>';

  document.getElementById('m1NextBtn').addEventListener('click', () => {
    m1Idx = (m1Idx + 1) % M1_VALID_NETS.length;
    setupM1Good();
  });
  setupM1Good();
  setupM1Bad();
}

/* 방법1 예시 전개도의 여섯 면에 가·나·다·라·마·바 기호를 붙여, 학생들이 발표할 때
   "가와 다가 합동이에요"처럼 면을 쉽게 지칭할 수 있게 한다. */
const M1_FACE_LABELS = { top:'가', left:'나', front:'다', right:'라', back:'마', bottom:'바' };
function addM1FaceLabels(els){
  Object.keys(M1_FACE_LABELS).forEach(id => {
    if(!els[id]) return;
    const tag = document.createElement('span');
    tag.className = 'a2-face-tag';
    tag.textContent = M1_FACE_LABELS[id];
    els[id].appendChild(tag);
  });
}

function setupM1Good(){
  m1Selected = null; m1Found = 0;
  const container = document.getElementById('m1NetGood');
  const faces = M1_VALID_NETS[m1Idx];
  const els = buildCuboidNetDOM(container, faces, M1_SCALE, { clickable:true });
  addM1FaceLabels(els);
  const feedback = document.getElementById('m1Feedback');
  const counter = document.getElementById('m1Counter');
  feedback.textContent = '합동인 면 두 개를 클릭해서 짝을 지어 보세요.';
  feedback.classList.remove('bad');
  counter.textContent = '찾은 쌍: 0 / 3';

  faces.forEach(face => {
    const el = els[face.id];
    el.addEventListener('click', () => {
      if(el.classList.contains('a2-matched')) return;
      if(!m1Selected){
        m1Selected = face.id;
        el.classList.add('a2-selected');
        return;
      }
      if(m1Selected === face.id) return;
      const firstFace = faces.find(f => f.id === m1Selected);
      const firstEl = els[m1Selected];
      if(firstFace.pair === face.pair){
        playSound('correct');
        const style = PAIR_STYLE[face.pair];
        [firstEl, el].forEach(e => {
          e.classList.remove('a2-selected');
          e.classList.add('a2-matched');
          e.style.background = style.color + '22';
          e.innerHTML = '';
          e.appendChild(shapeEl(style.shape, style.color));
        });
        m1Found++;
        counter.textContent = '찾은 쌍: ' + m1Found + ' / 3';
        if(m1Found === 3){
          feedback.textContent = '🎉 합동인 면이 세 쌍이에요! 올바른 직육면체의 전개도입니다.';
          feedback.classList.remove('bad');
        } else {
          feedback.textContent = '좋아요! (' + style.label + ') 계속 찾아보세요.';
        }
      } else {
        playSound('incorrect');
        firstEl.classList.remove('a2-selected');
        el.classList.add('a2-wrong');
        feedback.textContent = '❌ 크기가 달라요. 합동인 면이 아니에요. 다시 시도해 보세요.';
        feedback.classList.add('bad');
        setTimeout(() => el.classList.remove('a2-wrong'), 450);
      }
      m1Selected = null;
    });
  });
}

function setupM1Bad(){
  const container = document.getElementById('m1NetBad');
  const faces = M1_INVALID_NET;
  const els = buildCuboidNetDOM(container, faces, M1_SCALE, { clickable:false });
  faces.forEach(face => {
    const style = PAIR_STYLE[face.pair];
    const el = els[face.id];
    el.style.background = style.color + '22';
    const label = document.createElement('span');
    label.style.cssText = 'font-size:11px;color:' + style.color + ';font-weight:700;';
    label.textContent = Math.round(face.w) + '×' + Math.round(face.h);
    el.appendChild(label);
  });
  const existingNote = container.parentElement.querySelector('.m1-bad-note');
  if(existingNote) existingNote.remove();
  const note = document.createElement('p');
  note.className = 'm1-bad-note';
  note.style.cssText = 'font-size:13px;color:var(--ink-soft);margin:4px 0 0;max-width:260px;text-align:center;';
  note.innerHTML = '앞면(16×10)과 뒷면(12×10)의 <b>가로 길이가 달라요.</b><br>위(16×5)와 아래(16×8)도, 왼쪽(6×10)과 오른쪽(9×10)도 <b>크기가 달라요.</b><br>→ 실제 전개도처럼 생겼지만 합동인 면이 세 쌍이 아니라서 <b>잘못된 전개도</b>예요.';
  container.parentElement.appendChild(note);
}

/* =========================================================
   방법2 : 직각을 이루는 두 모서리의 길이가 같은지 확인
   ========================================================= */
function renderMethod2(){
  act2Practice.innerHTML =
    '<p class="a2-sub-title">📐 방법 2 · 맞닿는 모서리의 길이 확인하기</p>' +
    '<p style="font-size:14px;color:var(--ink-soft);margin:0;align-self:flex-start;">슬라이더를 움직여 전개도를 접었다 펼쳐보세요. 서로 다른 면에 있던 <b style="color:#E2577A">빨간 모서리</b>와 <b style="color:#3B6FE0">파란 모서리</b>가 상자로 접히면서 만나요. 두 길이가 같은지 확인해 보세요.</p>' +
    '<div class="m2-stage-wrap">' +
      '<div class="m2-fold-stage"><div class="m2-viewer"><div class="m2-net" id="m2Net">' +
        '<div class="m2-face m2-front"></div>' +
        '<div class="m2-top-hinge" id="m2Top"><div class="m2-face"></div></div>' +
        '<div class="m2-bottom-hinge" id="m2Bottom"><div class="m2-face"></div></div>' +
        '<div class="m2-left-hinge" id="m2Left"><div class="m2-face"></div></div>' +
        '<div class="m2-right-hinge" id="m2Right">' +
          '<div class="m2-face"></div>' +
          '<div class="m2-back-hinge" id="m2Back"><div class="m2-face"></div></div>' +
        '</div>' +
      '</div></div></div>' +
      '<div class="m2-slider-wrap">' +
        '<div class="fold-slider-labels"><span>펼치기</span><span>접기</span></div>' +
        '<input type="range" class="fold-slider" id="m2Slider" min="0" max="100" value="0">' +
        '<div class="a2-feedback" id="m2Feedback">🔴 빨간 모서리: <b>6</b>cm　<br>🔵 파란 모서리: <b>6</b>cm</div>' +
      '</div>' +
    '</div>';

  const slider = document.getElementById('m2Slider');
  const feedback = document.getElementById('m2Feedback');
  const top = document.getElementById('m2Top');
  const bottom = document.getElementById('m2Bottom');
  const left = document.getElementById('m2Left');
  const right = document.getElementById('m2Right');
  const back = document.getElementById('m2Back');

  function updateFold(v){
    const t = v / 100; // 0=완전히 펼침(전개도), 1=완전히 접힘(상자)
    top.style.transform    = 'rotateX(' + (90 * t) + 'deg)';
    bottom.style.transform = 'rotateX(' + (-90 * t) + 'deg)';
    left.style.transform   = 'rotateY(' + (-90 * t) + 'deg)';
    right.style.transform  = 'rotateY(' + (90 * t) + 'deg)';
    back.style.transform   = 'rotateY(' + (90 * t) + 'deg)';
    if(v >= 95){
      feedback.innerHTML = '🔴 빨간 모서리: <b>6</b>cm　<br>🔵 파란 모서리: <b>6</b>cm　<br>→ ✅ 길이가 같아서 두 면이 딱 맞아요!';
      feedback.classList.remove('bad');
    } else {
      feedback.innerHTML = '🔴 빨간 모서리: <b>6</b>cm　<br>🔵 파란 모서리: <b>6</b>cm';
      feedback.classList.remove('bad');
    }
  }
  slider.addEventListener('input', e => updateFold(Number(e.target.value)));
  updateFold(0);
}

/* =========================================================
   방법3 : 면을 굴려서 십자가 모양 만들기
   ========================================================= */
/* 처음 배치(initial)에서 시작해, rolls 배열에 적힌 순서대로 "한 번에 한 면씩" 이웃 칸으로
   굴러서 최종적으로 십자가 모양이 되도록 구성. 슬라이더 구간을 rolls 개수만큼 나눠서
   한 구간에는 정확히 하나의 면만 움직이고(나머지는 정지), 움직이는 면은 90도 회전 +
   살짝 들리는 효과로 실제로 굴러 넘어가는 것처럼 보이게 한다. */
const M3_EXAMPLES = [
  {
    initial: {
      f1:{color:0,r:0,c:0}, f2:{color:1,r:1,c:0}, f3:{color:2,r:1,c:1},
      f4:{color:3,r:2,c:1}, f5:{color:4,r:2,c:2}, f6:{color:5,r:3,c:2}
    },
    rolls: [
      { id:'f1', to:[0,1] },
      { id:'f5', to:[1,2] },
      { id:'f6', to:[3,1] }
    ]
  },
  {
    initial: {
      g1:{color:0,r:0,c:0}, g2:{color:1,r:0,c:1}, g3:{color:2,r:1,c:1},
      g4:{color:3,r:1,c:2}, g5:{color:4,r:2,c:2}, g6:{color:5,r:2,c:3}
    },
    rolls: [
      { id:'g1', to:[1,0] },
      { id:'g5', to:[2,1] },
      { id:'g6', to:[2,2] },
      { id:'g6', to:[3,2] },
      { id:'g6', to:[3,1] }
    ]
  }
];
let m3Idx = 0;

function renderMethod3(){
  m3Idx = 0;
  act2Practice.innerHTML =
    '<p class="a2-sub-title">🔄 방법 3 · 면을 굴려서 십자가 모양 만들기</p>' +
    '<ul style="font-size:13.5px;color:var(--ink-soft);margin:0 0 4px;padding-left:18px;line-height:1.6;align-self:flex-start;">' +
      '<li>① 한 번에 90도만큼 굴릴 수 있습니다.</li>' +
      '<li>② 모서리의 길이가 같은 곳으로만 굴릴 수 있습니다.</li>' +
      '<li>③ 접힐 부분을 잘라서 옮겨도 됩니다.</li>' +
    '</ul>' +
    '<div style="display:flex;flex-direction:column;align-items:center;gap:10px;">' +
      '<div class="a2-net" id="m3Net"></div>' +
      '<div class="m2-slider-wrap" style="width:280px;">' +
        '<div class="fold-slider-labels"><span>처음</span><span>옮기기</span></div>' +
        '<input type="range" class="fold-slider" id="m3Slider" min="0" max="100" value="0">' +
      '</div>' +
      '<div class="a2-feedback" id="m3Feedback">슬라이더를 움직여서 면이 한 번에 하나씩 이웃 칸으로 굴러가는 모습을 살펴보세요.</div>' +
      '<div class="a2-btn-row"><button class="a2-ghost-btn" id="m3NextBtn">🔄 다른 예시 보기</button></div>' +
    '</div>';

  setupM3();
  document.getElementById('m3NextBtn').addEventListener('click', () => {
    m3Idx = (m3Idx + 1) % M3_EXAMPLES.length;
    setupM3();
  });
}

function setupM3(){
  const ex = M3_EXAMPLES[m3Idx];
  const ids = Object.keys(ex.initial);
  const N = ex.rolls.length;

  // rolls를 순서대로 적용하면서 각 단계(0~N) 시점의 전체 좌표 스냅샷을 미리 계산
  const stateAt = [];
  const state0 = {};
  ids.forEach(id => { state0[id] = [ex.initial[id].r, ex.initial[id].c]; });
  stateAt.push(state0);
  for(let k = 0; k < N; k++){
    const prev = stateAt[k];
    const next = Object.assign({}, prev);
    next[ex.rolls[k].id] = ex.rolls[k].to;
    stateAt.push(next);
  }

  // 격자 범위: 모든 단계에서 실제로 사용되는 좌표를 전부 포함하도록 계산
  let minR = Infinity, maxR = -Infinity, minC = Infinity, maxC = -Infinity;
  stateAt.forEach(state => {
    ids.forEach(id => {
      const r = state[id][0], c = state[id][1];
      if(r < minR) minR = r; if(r > maxR) maxR = r;
      if(c < minC) minC = c; if(c > maxC) maxC = c;
    });
  });

  const container = document.getElementById('m3Net');
  const cellPx = 50;
  container.innerHTML = '';
  container.style.width = ((maxC - minC + 1) * cellPx) + 'px';
  container.style.height = ((maxR - minR + 1) * cellPx) + 'px';

  const els = {};
  ids.forEach(id => {
    const div = document.createElement('div');
    div.className = 'a2-cell';
    div.style.width = cellPx + 'px';
    div.style.height = cellPx + 'px';
    div.style.background = FACE_COLORS[ex.initial[id].color % FACE_COLORS.length];
    container.appendChild(div);
    els[id] = div;
  });

  // 정지 상태(각 단계의 시작/끝)에서만 인접 관계를 계산해 접힘선(점선)/바깥선(실선)을 표시.
  // 굴러가는 중인 면은 실제로 붙어있지 않으므로 실선(자르는 선)으로 통일.
  function applyRestBorders(state){
    const cellsArr = ids.map(id => ({ id: id, r: state[id][0], c: state[id][1] }));
    cellsArr.forEach(cell => {
      const hasTop    = cellsArr.some(o => o.r === cell.r - 1 && o.c === cell.c);
      const hasBottom = cellsArr.some(o => o.r === cell.r + 1 && o.c === cell.c);
      const hasLeft   = cellsArr.some(o => o.c === cell.c - 1 && o.r === cell.r);
      const hasRight  = cellsArr.some(o => o.c === cell.c + 1 && o.r === cell.r);
      els[cell.id].style.borderTop    = hasTop    ? FOLD_LINE : CUT_LINE;
      els[cell.id].style.borderBottom = hasBottom ? FOLD_LINE : CUT_LINE;
      els[cell.id].style.borderLeft   = hasLeft   ? FOLD_LINE : CUT_LINE;
      els[cell.id].style.borderRight  = hasRight  ? FOLD_LINE : CUT_LINE;
    });
  }
  function applyMovingBorders(rollingId){
    ids.forEach(id => {
      els[id].style.borderTop = els[id].style.borderBottom =
      els[id].style.borderLeft = els[id].style.borderRight = CUT_LINE;
    });
  }

  function place(t){
    let step = N > 0 ? Math.floor(t * N) : 0;
    if(step >= N) step = Math.max(N - 1, 0);
    let localT = N > 0 ? (t * N - step) : 0;
    if(t <= 0){ step = 0; localT = 0; }
    if(t >= 1){ step = Math.max(N - 1, 0); localT = 1; }
    const settledNow = (t <= 0 || t >= 1);
    const finalState = t >= 1 ? stateAt[N] : stateAt[0];
    const rollingId = (!settledNow && N > 0) ? ex.rolls[step].id : null;

    ids.forEach(id => {
      const el = els[id];
      if(id === rollingId){
        const from = stateAt[step][id];
        const to = stateAt[step + 1][id];
        const r = from[0] + (to[0] - from[0]) * localT;
        const c = from[1] + (to[1] - from[1]) * localT;
        const lift = -10 * Math.sin(Math.PI * localT);
        const scale = 1 + 0.08 * Math.sin(Math.PI * localT);
        el.style.left = ((c - minC) * cellPx) + 'px';
        el.style.top = ((r - minR) * cellPx + lift) + 'px';
        el.style.transform = 'rotate(' + (90 * localT) + 'deg) scale(' + scale + ')';
        el.style.zIndex = '5';
        el.style.boxShadow = '0 6px 14px rgba(58,58,92,.25)';
      } else {
        const pos = settledNow ? finalState[id] : stateAt[step][id];
        el.style.left = ((pos[1] - minC) * cellPx) + 'px';
        el.style.top = ((pos[0] - minR) * cellPx) + 'px';
        el.style.transform = 'none';
        el.style.zIndex = '1';
        el.style.boxShadow = 'none';
      }
    });

    if(t <= 0) applyRestBorders(stateAt[0]);
    else if(t >= 1) applyRestBorders(stateAt[N]);
    else applyMovingBorders();
  }
  place(0);

  const slider = document.getElementById('m3Slider');
  const feedback = document.getElementById('m3Feedback');
  slider.value = 0;
  let m3SoundPlayed = false;
  slider.addEventListener('input', e => {
    const v = Number(e.target.value);
    place(v / 100);
    if(v >= 95){
      if(!m3SoundPlayed){ m3SoundPlayed = true; playSound('correct'); }
    } else {
      m3SoundPlayed = false;
    }
    feedback.textContent = v >= 95
      ? '🎉 십자가 모양이 되었어요! 올바른 직육면체의 전개도예요.'
      : '슬라이더를 움직여서 면이 한 번에 하나씩 이웃 칸으로 굴러가는 모습을 살펴보세요.';
  });
}

/* =========================================================
   방법4 : 상상으로 접어보기 (퀴즈)
   ========================================================= */
const M4_ITEMS = [
  { kind:'cuboid', faces: M1_VALID_NETS[0], valid:true,
    reason:'합동인 면이 세 쌍이라서 접으면 직육면체가 돼요.' },
  { kind:'grid', cells: [ {id:'r1',r:0,c:0},{id:'r2',r:0,c:1},{id:'r3',r:0,c:2},{id:'r4',r:1,c:0},{id:'r5',r:1,c:1},{id:'r6',r:1,c:2} ],
    valid:false, reason:'가지런한 직사각형 모양은 접었을 때 면이 겹치거나 빈 곳이 생겨요.' },
  { kind:'cuboid', faces: M1_VALID_NETS[1], valid:true,
    reason:'합동인 면이 세 쌍이라서 접으면 직육면체가 돼요.' },
  { kind:'grid', cells: [ {id:'s1',r:0,c:1},{id:'s2',r:1,c:0},{id:'s3',r:1,c:1},{id:'s4',r:1,c:2},{id:'s5',r:2,c:1} ],
    valid:false, reason:'면이 5개뿐이에요. 직육면체는 면이 6개 있어야 해요.' }
];
let m4Idx = 0, m4Score = 0, m4Answered = false;

function renderMethod4(){
  m4Idx = 0; m4Score = 0;
  act2Practice.innerHTML =
    '<p class="a2-sub-title">🧠 방법 4 · 머릿속으로 접어보기</p>' +
    '<p style="font-size:14px;color:var(--ink-soft);margin:0;align-self:flex-start;">전개도를 보고 접었을 때 직육면체가 되는지 상상해서 맞혀보세요.</p>' +
    '<div style="display:flex;flex-direction:column;align-items:center;gap:14px;">' +
      '<div class="a2-net" id="m4Net"></div>' +
      '<div class="a2-btn-row">' +
        '<button class="a2-ghost-btn a2-ghost-btn-lg" id="m4YesBtn">⭕ 된다</button>' +
        '<button class="a2-ghost-btn a2-ghost-btn-lg" id="m4NoBtn">❌ 안 된다</button>' +
      '</div>' +
      '<div class="a2-feedback" id="m4Feedback">전개도를 살펴보고 상상으로 접어보세요.</div>' +
      '<div class="a2-counter" id="m4Counter"></div>' +
      '<button class="a2-ghost-btn" id="m4NextBtn" style="display:none;">다음 문제 →</button>' +
    '</div>';

  document.getElementById('m4YesBtn').addEventListener('click', () => answerM4(true));
  document.getElementById('m4NoBtn').addEventListener('click', () => answerM4(false));
  document.getElementById('m4NextBtn').addEventListener('click', nextM4);
  showM4();
}

function showM4(){
  m4Answered = false;
  const item = M4_ITEMS[m4Idx];
  const container = document.getElementById('m4Net');
  if(item.kind === 'cuboid'){
    buildCuboidNetDOM(container, item.faces, M1_SCALE, { clickable:false });
  } else {
    buildNetDOM(container, item.cells, 46, { clickable:false });
  }
  document.getElementById('m4Feedback').textContent = '전개도를 살펴보고 상상으로 접어보세요.';
  document.getElementById('m4Feedback').classList.remove('bad');
  document.getElementById('m4Counter').textContent = '문제 ' + (m4Idx + 1) + ' / ' + M4_ITEMS.length + ' · 맞힌 개수 ' + m4Score;
  document.getElementById('m4NextBtn').style.display = 'none';
}

function answerM4(guessValid){
  if(m4Answered) return;
  m4Answered = true;
  const item = M4_ITEMS[m4Idx];
  const correct = guessValid === item.valid;
  playSound(correct ? 'correct' : 'incorrect');
  if(correct) m4Score++;
  const feedback = document.getElementById('m4Feedback');
  let text = (correct ? '✅ 정답이에요! ' : '❌ 아쉬워요. ') +
    (item.valid ? '올바른 전개도예요. ' : '올바르지 않은 전개도예요. ') + item.reason;
  if(m4Idx === M4_ITEMS.length - 1){
    text += '  (최종 ' + m4Score + ' / ' + M4_ITEMS.length + ')';
  }
  feedback.textContent = text;
  feedback.classList.toggle('bad', !correct);
  document.getElementById('m4Counter').textContent = '문제 ' + (m4Idx + 1) + ' / ' + M4_ITEMS.length + ' · 맞힌 개수 ' + m4Score;
  document.getElementById('m4NextBtn').style.display = (m4Idx < M4_ITEMS.length - 1) ? 'inline-flex' : 'none';
}

function nextM4(){
  m4Idx++;
  showM4();
}

/* ---------- 화면 진입 시 초기화 (nav.js에서 호출) ---------- */
function resetActivity2Screen(){
  selectMethod(1);
}
window.resetActivity2Screen = resetActivity2Screen;
