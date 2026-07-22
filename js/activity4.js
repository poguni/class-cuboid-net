/* ---------- 활동4 : 여러 가지 직육면체의 전개도 그리기 ---------- */
/* activity2.js/activity3.js와 동일하게 순수 Vanilla JS + SVG, 비-모듈 <script> 로드.
   makeCuboidNetFaces()는 activity2.js에서 선언한 전역을 그대로 재사용한다. */

/* ---------- 겨냥도(3D 직육면체 그림) SVG 생성 ---------- */
/* 화면에 정확한 3D 렌더링을 할 필요는 없어서(Three.js 불필요) 간단한 사각뿔대 기법의
   손그림풍 SVG로 충분하다. 뒤쪽 숨은 모서리(왼쪽-아래-뒤 꼭짓점에서 만나는 3개)만
   점선으로 표시하고 나머지 9개 모서리는 실선으로 그린다. */
function buildCuboidIllustrationSVG(W, H, D){
  const s = 15; // px per cm
  const w = W * s, h = H * s, d = D * s * 0.6;
  const ang = 35 * Math.PI / 180;
  const ddx = d * Math.cos(ang), ddy = d * Math.sin(ang);
  const pad = 54;
  const off = (x, y) => [x + pad, y + pad + ddy];

  const FTL = off(0, 0), FTR = off(w, 0), FBL = off(0, h), FBR = off(w, h);
  const BTL = off(ddx, -ddy), BTR = off(w + ddx, -ddy), BBL = off(ddx, h - ddy), BBR = off(w + ddx, h - ddy);

  const totalW = w + ddx + pad * 2 + 96;
  const totalH = h + ddy + pad * 2;

  const pt = p => p[0] + ',' + p[1];
  const poly = pts => pts.map(pt).join(' ');
  const ln = (a, b, dashed) =>
    '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" ' +
    'stroke="#3A3A5C" stroke-width="2.4" stroke-linecap="round" ' +
    (dashed ? 'stroke-dasharray="6 5"' : '') + '/>';
  const leader = (a, b) =>
    '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" ' +
    'stroke="#6B6B8E" stroke-width="1.4" stroke-dasharray="3 3"/>';
  /* 흰색 외곽선(halo)을 둘러서 초록색 면 위에 놓여도 숫자가 또렷하게 보이도록 처리 */
  const label = (posx, posy, text, anchor) =>
    '<text x="' + posx + '" y="' + posy + '" font-family="Jua, sans-serif" font-size="17" font-weight="700" ' +
    'fill="#3A3A5C" text-anchor="' + (anchor || 'middle') + '" ' +
    'stroke="#FFFFFF" stroke-width="4.5" paint-order="stroke" stroke-linejoin="round">' + text + '</text>';

  let svg = '<svg viewBox="0 0 ' + totalW + ' ' + totalH + '" width="100%" height="100%">';
  svg += '<polygon points="' + poly([FTL, FTR, BTR, BTL]) + '" fill="#DFF6EA"/>';
  svg += '<polygon points="' + poly([FTR, BTR, BBR, FBR]) + '" fill="#6FCBA0"/>';
  svg += '<polygon points="' + poly([FTL, FTR, FBR, FBL]) + '" fill="#8FE3C0"/>';
  // 숨은 모서리(뒤-아래-왼쪽 꼭짓점에서 만나는 3개)
  svg += ln(BBL, BTL, true) + ln(BBL, BBR, true) + ln(BBL, FBL, true);
  // 보이는 모서리 9개
  svg += ln(FTL, FTR, false) + ln(FTR, FBR, false) + ln(FBR, FBL, false) + ln(FBL, FTL, false);
  svg += ln(FTL, BTL, false) + ln(FTR, BTR, false) + ln(BTL, BTR, false);
  svg += ln(BTR, BBR, false) + ln(BBR, FBR, false);
  // 치수 라벨: 높이(왼쪽), 가로(아래), 깊이(오른쪽 위로 지시선을 뽑아 명확히 표시)
  svg += label(FTL[0] - 24, (FTL[1] + FBL[1]) / 2 + 5, H + 'cm');
  svg += label((FBL[0] + FBR[0]) / 2, FBL[1] + 26, W + 'cm');

  const depthMid = [(FTR[0] + BTR[0]) / 2, (FTR[1] + BTR[1]) / 2];
  const leaderEnd = [depthMid[0] + ddx * 0.8 + 30, depthMid[1] - ddy * 0.8 - 6];
  svg += leader(depthMid, leaderEnd);
  svg += label(leaderEnd[0] + 4, leaderEnd[1] + 5, D + 'cm(깊이)', 'start');
  svg += '</svg>';
  return svg;
}

/* ---------- 정답 전개도(실치수) SVG 생성 ---------- */
/* activity2.js의 makeCuboidNetFaces()가 만든 십자형 배치를 그대로 사용하고,
   buildCuboidNetDOM과 동일한 방식(겹치는 변=점선, 바깥 둘레=실선)으로 분류한다. */
function classifyFaceBorders(faces){
  const EPS = 0.01;
  const overlap = (a1, a2, b1, b2) => Math.max(a1, b1) < Math.min(a2, b2) - EPS;
  return faces.map(f => ({
    f: f,
    hasLeft: faces.some(o => o !== f && Math.abs(o.x + o.w - f.x) < EPS && overlap(o.y, o.y + o.h, f.y, f.y + f.h)),
    hasRight: faces.some(o => o !== f && Math.abs(f.x + f.w - o.x) < EPS && overlap(o.y, o.y + o.h, f.y, f.y + f.h)),
    hasTop: faces.some(o => o !== f && Math.abs(o.y + o.h - f.y) < EPS && overlap(o.x, o.x + o.w, f.x, f.x + f.w)),
    hasBottom: faces.some(o => o !== f && Math.abs(f.y + f.h - o.y) < EPS && overlap(o.x, o.x + o.w, f.x, f.x + f.w))
  }));
}

function buildAnswerNetSVG(W, H, D){
  const faces = makeCuboidNetFaces(W, H, D);
  const classified = classifyFaceBorders(faces);
  const s = 22, pad = 18;
  const maxX = Math.max.apply(null, faces.map(f => f.x + f.w));
  const maxY = Math.max.apply(null, faces.map(f => f.y + f.h));
  const ln = (a, b, dashed) =>
    '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" ' +
    'stroke="#3A3A5C" stroke-width="2.6" stroke-linecap="square" ' +
    (dashed ? 'stroke-dasharray="7 6"' : '') + '/>';

  let svg = '<svg viewBox="0 0 ' + (maxX * s + pad * 2) + ' ' + (maxY * s + pad * 2) + '" width="100%" height="100%">';
  classified.forEach(({ f, hasLeft, hasRight, hasTop, hasBottom }) => {
    const x = f.x * s + pad, y = f.y * s + pad, w = f.w * s, h = f.h * s;
    svg += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#F3FBFF"/>';
    svg += ln([x, y], [x + w, y], hasTop);
    svg += ln([x, y + h], [x + w, y + h], hasBottom);
    svg += ln([x, y], [x, y + h], hasLeft);
    svg += ln([x + w, y], [x + w, y + h], hasRight);
  });
  svg += '</svg>';
  return svg;
}

/* ---------- 3문제 ---------- */
const A4_PROBLEMS = [
  { W: 3, H: 4, D: 2 },
  { W: 4, H: 3, D: 3 },
  { W: 2, H: 5, D: 3 }
];

/* ---------- 모눈종이 드로잉 도구 ---------- */
const A4_GRID_COLS = 20, A4_GRID_ROWS = 15, A4_CELL = 26, A4_MARGIN = 30;

let a4ProblemIdx = 0;
let a4Mode = 'solid';
let a4Segments = {};   // 'h:r:c' | 'v:r:c' -> 'solid' | 'dashed'
let a4History = [];    // [{key, prev}, ...] 단위의 배열(드래그 한 번 = 액션 하나)
let a4Dragging = false;
let a4Start = null;
let a4Initialized = false;

function a4VertexPx(r, c){
  return [A4_MARGIN + c * A4_CELL, A4_MARGIN + r * A4_CELL];
}

function a4CurrentSvg(){
  return document.getElementById('act4Svg');
}

function a4PointerXY(e){
  if(e.changedTouches && e.changedTouches[0]) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
  if(e.touches && e.touches[0]) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  return { x: e.clientX, y: e.clientY };
}

function a4NearestVertex(svg, clientX, clientY){
  const rect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scaleX = vb.width / rect.width, scaleY = vb.height / rect.height;
  const x = (clientX - rect.left) * scaleX, y = (clientY - rect.top) * scaleY;
  let c = Math.round((x - A4_MARGIN) / A4_CELL);
  let r = Math.round((y - A4_MARGIN) / A4_CELL);
  c = Math.max(0, Math.min(A4_GRID_COLS, c));
  r = Math.max(0, Math.min(A4_GRID_ROWS, r));
  return { r: r, c: c };
}

/* 대각선 드래그는 없으므로, 더 많이 움직인 축을 기준으로 수평/수직 중 하나로 스냅 */
function a4SnapEnd(start, cur){
  if(!start) return null;
  const dr = cur.r - start.r, dc = cur.c - start.c;
  if(dr === 0 && dc === 0) return { r: start.r, c: start.c };
  if(Math.abs(dc) >= Math.abs(dr)) return { r: start.r, c: cur.c };
  return { r: cur.r, c: start.c };
}

function a4ShowPreview(end){
  const line = document.getElementById('act4PreviewLine');
  if(!line || !a4Start) return;
  const a = a4VertexPx(a4Start.r, a4Start.c), b = a4VertexPx(end.r, end.c);
  line.setAttribute('x1', a[0]); line.setAttribute('y1', a[1]);
  line.setAttribute('x2', b[0]); line.setAttribute('y2', b[1]);
  line.setAttribute('stroke', a4Mode === 'dashed' ? '#3B6FE0' : '#E2577A');
  line.setAttribute('stroke-dasharray', a4Mode === 'dashed' ? '7 6' : '0');
  line.style.display = (a[0] === b[0] && a[1] === b[1]) ? 'none' : 'block';
}
function a4HidePreview(){
  const line = document.getElementById('act4PreviewLine');
  if(line) line.style.display = 'none';
}

function a4OnDown(e){
  const svg = a4CurrentSvg();
  if(!svg || !svg.contains(e.target)) return;
  a4Dragging = true;
  const p = a4PointerXY(e);
  a4Start = a4NearestVertex(svg, p.x, p.y);
}
function a4OnMove(e){
  if(!a4Dragging) return;
  const svg = a4CurrentSvg();
  if(!svg) return;
  const p = a4PointerXY(e);
  const cur = a4NearestVertex(svg, p.x, p.y);
  a4ShowPreview(a4SnapEnd(a4Start, cur));
}
function a4OnUp(e){
  if(!a4Dragging) return;
  a4Dragging = false;
  a4HidePreview();
  const svg = a4CurrentSvg();
  if(!svg || !a4Start) { a4Start = null; return; }
  const p = a4PointerXY(e);
  const cur = a4NearestVertex(svg, p.x, p.y);
  const end = a4SnapEnd(a4Start, cur);
  if(end.r !== a4Start.r || end.c !== a4Start.c){
    a4CommitLine(a4Start, end, a4Mode);
  }
  a4Start = null;
}

function a4CommitLine(start, end, style){
  const action = [];
  if(start.r === end.r){
    const r = start.r, c1 = Math.min(start.c, end.c), c2 = Math.max(start.c, end.c);
    for(let c = c1; c < c2; c++){
      const key = 'h:' + r + ':' + c;
      action.push({ key: key, prev: a4Segments[key] });
      a4Segments[key] = style;
    }
  } else {
    const c = start.c, r1 = Math.min(start.r, end.r), r2 = Math.max(start.r, end.r);
    for(let r = r1; r < r2; r++){
      const key = 'v:' + r + ':' + c;
      action.push({ key: key, prev: a4Segments[key] });
      a4Segments[key] = style;
    }
  }
  if(action.length){
    a4History.push(action);
    playSound('click');
    a4RenderSegments();
  }
}

function a4RenderSegments(){
  const g = document.getElementById('act4DrawnLines');
  if(!g) return;
  let markup = '';
  Object.keys(a4Segments).forEach(key => {
    const parts = key.split(':');
    const type = parts[0], r = Number(parts[1]), c = Number(parts[2]);
    const style = a4Segments[key];
    const a = type === 'h' ? a4VertexPx(r, c) : a4VertexPx(r, c);
    const b = type === 'h' ? a4VertexPx(r, c + 1) : a4VertexPx(r + 1, c);
    markup += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" ' +
      'stroke="#3A3A5C" stroke-width="3.4" stroke-linecap="round"' +
      (style === 'dashed' ? ' stroke-dasharray="7 6"' : '') + '/>';
  });
  g.innerHTML = markup;
}

function a4Undo(){
  const action = a4History.pop();
  if(!action) return;
  action.forEach(({ key, prev }) => {
    if(prev === undefined) delete a4Segments[key];
    else a4Segments[key] = prev;
  });
  a4RenderSegments();
}
function a4Reset(){
  a4Segments = {};
  a4History = [];
  a4RenderSegments();
}
function a4SetMode(mode){
  a4Mode = mode;
  const solidBtn = document.getElementById('act4SolidBtn');
  const dashedBtn = document.getElementById('act4DashedBtn');
  if(solidBtn) solidBtn.classList.toggle('active', mode === 'solid');
  if(dashedBtn) dashedBtn.classList.toggle('active', mode === 'dashed');
}

/* ---------- 모눈종이 SVG 초기화(문제가 바뀔 때마다 새로 생성) ---------- */
function a4InitGrid(){
  const wrap = document.getElementById('act4GridWrap');
  const totalW = A4_MARGIN + A4_GRID_COLS * A4_CELL + 14;
  const totalH = A4_MARGIN + A4_GRID_ROWS * A4_CELL + 14;

  let gridLines = '';
  for(let r = 0; r <= A4_GRID_ROWS; r++){
    const a = a4VertexPx(r, 0), b = a4VertexPx(r, A4_GRID_COLS);
    gridLines += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#BFE1F5" stroke-width="1" stroke-dasharray="2 3"/>';
  }
  for(let c = 0; c <= A4_GRID_COLS; c++){
    const a = a4VertexPx(0, c), b = a4VertexPx(A4_GRID_ROWS, c);
    gridLines += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#BFE1F5" stroke-width="1" stroke-dasharray="2 3"/>';
  }

  wrap.innerHTML =
    '<svg id="act4Svg" viewBox="0 0 ' + totalW + ' ' + totalH + '" style="width:100%; max-width:' + totalW + 'px; touch-action:none;">' +
      '<g id="act4GridLines">' + gridLines + '</g>' +
      '<g id="act4DrawnLines"></g>' +
      '<line id="act4PreviewLine" x1="0" y1="0" x2="0" y2="0" stroke="#E2577A" stroke-width="4" stroke-linecap="round" style="display:none;"/>' +
      '<text x="' + (A4_MARGIN - 6) + '" y="16" font-size="12" fill="#6B6B8E" text-anchor="middle">1cm</text>' +
      '<text x="10" y="' + (A4_MARGIN + 15) + '" font-size="12" fill="#6B6B8E" text-anchor="middle">1cm</text>' +
    '</svg>';
}

/* ---------- 문제 전환 / 정답 보기 ---------- */
function selectA4Problem(idx){
  a4ProblemIdx = idx;
  [...document.querySelectorAll('.act4-tab')].forEach((b, i) => b.classList.toggle('active', i === idx));
  const p = A4_PROBLEMS[idx];
  document.getElementById('act4Illust').innerHTML = buildCuboidIllustrationSVG(p.W, p.H, p.D);
  a4InitGrid();
  a4Segments = {};
  a4History = [];
  a4RenderSegments();
  closeA4Answer();
}

function openA4Answer(){
  playSound('click');
  const p = A4_PROBLEMS[a4ProblemIdx];
  document.getElementById('act4AnswerSvg').innerHTML = buildAnswerNetSVG(p.W, p.H, p.D);
  document.getElementById('act4AnswerOverlay').classList.add('show');
}
function closeA4Answer(){
  const overlay = document.getElementById('act4AnswerOverlay');
  if(overlay) overlay.classList.remove('show');
}

/* ---------- 화면 진입 시 초기화 (nav.js에서 호출) ---------- */
function resetActivity4Screen(){
  if(!a4Initialized){
    const gridWrap = document.getElementById('act4GridWrap');
    gridWrap.addEventListener('mousedown', a4OnDown);
    gridWrap.addEventListener('touchstart', a4OnDown, { passive: true });
    window.addEventListener('mousemove', a4OnMove);
    window.addEventListener('touchmove', a4OnMove, { passive: true });
    window.addEventListener('mouseup', a4OnUp);
    window.addEventListener('touchend', a4OnUp);

    [...document.querySelectorAll('.act4-tab')].forEach((btn, i) => btn.addEventListener('click', () => selectA4Problem(i)));
    document.getElementById('act4SolidBtn').addEventListener('click', () => a4SetMode('solid'));
    document.getElementById('act4DashedBtn').addEventListener('click', () => a4SetMode('dashed'));
    document.getElementById('act4UndoBtn').addEventListener('click', a4Undo);
    document.getElementById('act4ResetBtn').addEventListener('click', a4Reset);
    document.getElementById('act4CheckBtn').addEventListener('click', openA4Answer);
    document.getElementById('act4CloseAnswerBtn').addEventListener('click', closeA4Answer);
    a4Initialized = true;
  }
  a4SetMode('solid');
  selectA4Problem(0);
}
window.resetActivity4Screen = resetActivity4Screen;
