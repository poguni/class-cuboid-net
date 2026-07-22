/* ---------- 활동3 : 전개도를 접으면 정말 직육면체가 될까요? ---------- */
/* activity2.js와 동일하게 순수 Vanilla JS, 비-모듈 <script> 로드.
   FACE_COLORS, FOLD_LINE, CUT_LINE, buildNetDOM 은 activity2.js에서 선언한 전역을 그대로 재사용한다.

   핵심 아이디어: activity2 방법2는 "고정된 십자형 전개도" 하나만 접었지만,
   여기서는 임의의(변형된) 6칸 전개도가 들어와도 동작하는 "범용 접기 알고리즘"이 필요하다.
   그래서 각 전개도를 인접 관계 기반 트리(BFS)로 분석해 힌지 구조를 자동 생성하고,
   3D 벡터 회전(로드리게스 공식)으로 "실제로 접었을 때 6면이 정육면체의 6방향에
   정확히 한 번씩 자리잡는지"를 수치로 검증한다. 이렇게 하면 겹치는 면이 어디인지도
   자동으로 찾아내서 이유를 설명할 수 있다. */

/* ---------- 3D 벡터 유틸 ---------- */
function a3sub(a, b){ return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function a3add(a, b){ return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
function a3scale(a, s){ return [a[0]*s, a[1]*s, a[2]*s]; }
function a3neg(a){ return a3scale(a, -1); }
function a3dot(a, b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function a3cross(a, b){ return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function a3rotate(v, axis, angleDeg){
  const rad = angleDeg * Math.PI / 180;
  const c = Math.cos(rad), s = Math.sin(rad);
  const t1 = a3scale(v, c);
  const t2 = a3scale(a3cross(axis, v), s);
  const t3 = a3scale(axis, a3dot(axis, v) * (1 - c));
  return a3add(a3add(t1, t2), t3);
}
function a3round(v){ return v.map(x => Math.round(x * 1000) / 1000); }

/* ---------- 전개도 분석: 인접 트리 구성 + 접었을 때의 실제 3D 위치 계산 ---------- */
function analyzeNet3(cells){
  const map = {};
  cells.forEach(c => { map[c.r + ',' + c.c] = c; });
  const DIRS = [[-1, 0, 'top'], [1, 0, 'bottom'], [0, -1, 'left'], [0, 1, 'right']];
  const idOf = c => c.r + ',' + c.c;

  let totalEdges = 0;
  cells.forEach(c => DIRS.forEach(([dr, dc]) => { if(map[(c.r+dr) + ',' + (c.c+dc)]) totalEdges++; }));
  totalEdges /= 2;
  const cycleEdges = totalEdges - (cells.length - 1);

  const visited = new Set();
  const root = cells[0];
  visited.add(idOf(root));
  const childrenOf = {};
  const queue = [root];
  while(queue.length){
    const cur = queue.shift();
    childrenOf[idOf(cur)] = [];
    DIRS.forEach(([dr, dc, dir]) => {
      const key = (cur.r+dr) + ',' + (cur.c+dc);
      const nb = map[key];
      if(nb && !visited.has(key)){
        visited.add(key);
        childrenOf[idOf(cur)].push({ cell: nb, dir: dir });
        queue.push(nb);
      }
    });
  }
  const connected = visited.size === cells.length;

  // t=1(완전히 접힘)일 때 각 면의 중심 좌표/법선 벡터 계산
  const frames = {};
  function fold(cell, parentFrame, dir){
    let frame;
    if(!parentFrame){
      frame = { center: [0,0,0], ex: [1,0,0], ey: [0,1,0], en: [0,0,1] };
    } else {
      let dirVec, axisVec, angle;
      if(dir === 'top'){ dirVec = a3neg(parentFrame.ey); axisVec = parentFrame.ex; angle = 90; }
      else if(dir === 'bottom'){ dirVec = parentFrame.ey; axisVec = parentFrame.ex; angle = -90; }
      else if(dir === 'left'){ dirVec = a3neg(parentFrame.ex); axisVec = parentFrame.ey; angle = -90; }
      else { dirVec = parentFrame.ex; axisVec = parentFrame.ey; angle = 90; }
      const pivot = a3add(parentFrame.center, a3scale(dirVec, 0.5));
      const preCenter = a3add(parentFrame.center, dirVec);
      const rel = a3sub(preCenter, pivot);
      const rotatedRel = a3rotate(rel, axisVec, angle);
      frame = {
        center: a3add(pivot, rotatedRel),
        ex: a3rotate(parentFrame.ex, axisVec, angle),
        ey: a3rotate(parentFrame.ey, axisVec, angle),
        en: a3rotate(parentFrame.en, axisVec, angle)
      };
    }
    frames[cell.id] = frame;
    (childrenOf[idOf(cell)] || []).forEach(ch => fold(ch.cell, frame, ch.dir));
  }
  fold(root, null, null);

  const byNormal = {}; // '0,0,1' 같은 방향 키 -> [id, id...]
  Object.keys(frames).forEach(id => {
    const key = a3round(frames[id].en).join(',');
    (byNormal[key] = byNormal[key] || []).push(id);
  });
  const usedNormals = Object.keys(byNormal);
  const ALL6 = ['1,0,0','-1,0,0','0,1,0','0,-1,0','0,0,1','0,0,-1'];
  const missingNormals = ALL6.filter(k => !byNormal[k]);
  const overlapGroups = usedNormals.map(k => byNormal[k]).filter(g => g.length > 1);

  const isValid = cells.length === 6 && connected && cycleEdges === 0 && overlapGroups.length === 0 && missingNormals.length === 0;

  return {
    childrenOf, connected, cycleEdges, frames,
    faceCount: cells.length, isValid, overlapGroups, missingCount: missingNormals.length
  };
}

/* ---------- 3D 접기 DOM 생성 (임의의 트리 구조 지원) ---------- */
function buildFoldHinges(container, cells, cellPx, analysis){
  container.innerHTML = '';
  const idOf = c => c.r + ',' + c.c;
  const cellMap = {};
  cells.forEach(c => { cellMap[idOf(c)] = c; });

  const viewer = document.createElement('div');
  viewer.className = 'a3-viewer';
  container.appendChild(viewer);

  const hingeEls = {}; // cellId -> element
  function build(cell, dir){
    const hinge = document.createElement('div');
    hinge.className = 'a3-hinge' + (dir ? (' a3-dir-' + dir) : ' a3-root');
    hinge.style.width = cellPx + 'px';
    hinge.style.height = cellPx + 'px';
    hinge.dataset.dir = dir || 'root';
    // 부모(힌지 컨테이너)의 로컬 좌표계 기준으로, 접힌 면이 어느 변에서 뻗어나오는지 위치 지정
    if(dir === 'top'){ hinge.style.left = '0'; hinge.style.top = (-cellPx) + 'px'; }
    else if(dir === 'bottom'){ hinge.style.left = '0'; hinge.style.top = cellPx + 'px'; }
    else if(dir === 'left'){ hinge.style.left = (-cellPx) + 'px'; hinge.style.top = '0'; }
    else if(dir === 'right'){ hinge.style.left = cellPx + 'px'; hinge.style.top = '0'; }

    const face = document.createElement('div');
    face.className = 'a3-face';
    face.style.background = FACE_COLORS[cells.findIndex(c => c.id === cell.id) % FACE_COLORS.length];
    hinge.appendChild(face);
    hingeEls[cell.id] = hinge;

    (analysis.childrenOf[idOf(cell)] || []).forEach(ch => {
      const childEl = build(ch.cell, ch.dir);
      hinge.appendChild(childEl);
    });
    return hinge;
  }
  viewer.appendChild(build(cells[0], null));

  function updateFold(t){
    Object.keys(hingeEls).forEach(id => {
      const el = hingeEls[id];
      const dir = el.dataset.dir;
      let deg = 0;
      if(dir === 'top') el.style.transform = 'rotateX(' + (90*t) + 'deg)';
      else if(dir === 'bottom') el.style.transform = 'rotateX(' + (-90*t) + 'deg)';
      else if(dir === 'left') el.style.transform = 'rotateY(' + (-90*t) + 'deg)';
      else if(dir === 'right') el.style.transform = 'rotateY(' + (90*t) + 'deg)';
    });
  }
  return { hingeEls: hingeEls, updateFold: updateFold, viewer: viewer };
}

/* ---------- 드래그로 상자를 돌려볼 수 있게 하는 회전 컨트롤 ---------- */
/* activity1의 드래그 회전과 동일한 UX. viewer 자체의 transform은 "카메라 기본 기울기(base) + 사용자가
   드래그한 만큼의 회전(user)"을 곱해서 적용한다. 접힘 애니메이션(updateFold)은 각 면의 hinge에,
   회전은 전체를 감싸는 viewer 하나에만 걸리므로 서로 간섭하지 않는다. */
function attachDragRotate(viewer, hitAreaEl){
  const base = { x: -24, y: -32 };
  let rot = { x: base.x, y: base.y };
  let dragging = false, lastX = 0, lastY = 0;

  function apply(){
    viewer.style.transform = 'rotateX(' + rot.x + 'deg) rotateY(' + rot.y + 'deg)';
  }
  apply();

  function pointerXY(e){
    if(e.touches && e.touches[0]) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  }
  function onDown(e){
    dragging = true;
    const p = pointerXY(e);
    lastX = p.x; lastY = p.y;
    hitAreaEl.classList.add('a3-dragging');
  }
  function onMove(e){
    if(!dragging) return;
    const p = pointerXY(e);
    const dx = p.x - lastX, dy = p.y - lastY;
    rot.y += dx * 0.5;
    rot.x = Math.max(-85, Math.min(85, rot.x - dy * 0.5));
    lastX = p.x; lastY = p.y;
    apply();
  }
  function onUp(){
    dragging = false;
    hitAreaEl.classList.remove('a3-dragging');
  }

  hitAreaEl.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  hitAreaEl.addEventListener('touchstart', onDown, { passive: true });
  hitAreaEl.addEventListener('touchmove', onMove, { passive: true });
  window.addEventListener('touchend', onUp);
}

/* ---------- 6개 전개도 후보 ---------- */
/* 격자 좌표(r,c)만 정의하면 analyzeNet3()가 자동으로 접힘 트리와 유효성을 계산한다.
   ✅ 올바른 전개도 3개(서로 다른 모양) + ❌ 잘못된 전개도 3개(서로 다른 이유)로 구성. */
const A3_NETS = [
  { name: '전개도 1', cells: [ {id:'a',r:0,c:1}, {id:'b',r:1,c:0}, {id:'c',r:1,c:1}, {id:'d',r:1,c:2}, {id:'e',r:2,c:1}, {id:'f',r:3,c:1} ] }, // 십자形 - 올바름
  { name: '전개도 2', cells: [ {id:'a',r:0,c:0}, {id:'b',r:0,c:1}, {id:'c',r:0,c:2}, {id:'d',r:1,c:1}, {id:'e',r:2,c:1}, {id:'f',r:3,c:1} ] }, // T+막대 - 올바름
  { name: '전개도 3', cells: [ {id:'a',r:0,c:0}, {id:'b',r:1,c:0}, {id:'c',r:1,c:1}, {id:'d',r:2,c:1}, {id:'e',r:2,c:2}, {id:'f',r:3,c:2} ] }, // 계단形 - 올바름
  { name: '전개도 4', cells: [ {id:'a',r:0,c:0}, {id:'b',r:0,c:1}, {id:'c',r:0,c:2}, {id:'d',r:0,c:3}, {id:'e',r:1,c:0}, {id:'f',r:1,c:3} ] }, // 가로4+양끝탭 - 틀림(겹침)
  { name: '전개도 5', cells: [ {id:'a',r:0,c:0}, {id:'b',r:0,c:1}, {id:'c',r:0,c:2}, {id:'d',r:1,c:0}, {id:'e',r:1,c:1}, {id:'f',r:1,c:2} ] }, // 2x3 직사각형 - 틀림(고리형)
  { name: '전개도 6', cells: [ {id:'a',r:0,c:1}, {id:'b',r:1,c:0}, {id:'c',r:1,c:1}, {id:'d',r:1,c:2}, {id:'e',r:2,c:1} ] } // 5칸 - 틀림(면 부족)
];

let a3Selected = 0;
const a3Checked = new Array(A3_NETS.length).fill(null); // null=미확인, true=정답, false=오답(사용자 판단과 무관, 실제로 접어본 결과만 기록)

/* ---------- 방법 복습 (방법1~4 클릭하면 하나씩 설명 나타나기) ---------- */
const A3_METHOD_TEXT = {
  1: '방법 1. 합동인 면이 세 쌍인지 세어 보세요. 마주 보는 면끼리 크기가 같아야 접었을 때 상자가 딱 맞아요.',
  2: '방법 2. 접었을 때 직각으로 만나는 두 모서리의 길이가 같은지 확인하세요. 길이가 다르면 상자가 어긋나요.',
  3: '방법 3. 면을 데굴데굴 굴려서 옮겨 보세요. 십자가 모양이 될 수 있으면 올바른 전개도예요.',
  4: '방법 4. 머릿속으로 선을 따라 접어 보세요. 겹치는 면이나 빈 곳이 생기는지 상상해 보는 것도 좋은 방법이에요.'
};

function initA3Recap(){
  const btns = [...document.querySelectorAll('#act3RecapRow .act3-recap-btn')];
  const textEl = document.getElementById('act3RecapText');
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const n = Number(btn.dataset.m);
      btns.forEach(b => b.classList.toggle('active', b === btn));
      textEl.textContent = A3_METHOD_TEXT[n];
      textEl.classList.add('a3-recap-pop');
      setTimeout(() => textEl.classList.remove('a3-recap-pop'), 300);
    });
  });
}

/* ---------- 6개 썸네일 갤러리 ---------- */
function renderA3Gallery(){
  const leftCol = document.getElementById('act3LeftCol');
  const rightCol = document.getElementById('act3RightCol');
  leftCol.innerHTML = '';
  rightCol.innerHTML = '';

  A3_NETS.forEach((net, idx) => {
    const btn = document.createElement('button');
    btn.className = 'act3-net-btn';
    btn.dataset.idx = idx;

    const badge = document.createElement('span');
    badge.className = 'act3-net-badge';
    badge.id = 'a3Badge' + idx;
    badge.textContent = '❓';

    const label = document.createElement('span');
    label.className = 'act3-net-label';
    label.textContent = net.name;

    const thumb = document.createElement('div');
    thumb.className = 'act3-net-thumb';
    buildNetDOM(thumb, net.cells, 18, { clickable: false });

    btn.appendChild(badge);
    btn.appendChild(thumb);
    btn.appendChild(label);
    btn.addEventListener('click', () => selectA3Net(idx));

    (idx < 3 ? leftCol : rightCol).appendChild(btn);
  });
}

function refreshA3Badges(){
  A3_NETS.forEach((net, idx) => {
    const badge = document.getElementById('a3Badge' + idx);
    if(!badge) return;
    if(a3Checked[idx] === null) badge.textContent = '❓';
    else badge.textContent = a3Checked[idx] ? '⭕' : '❌';
    document.querySelectorAll('.act3-net-btn')[idx]?.classList.toggle('active', idx === a3Selected);
  });
}

/* ---------- 가운데 판별 스테이지 ---------- */
function selectA3Net(idx){
  a3Selected = idx;
  const net = A3_NETS[idx];
  const analysis = analyzeNet3(net.cells);
  const stage = document.getElementById('act3Stage');

  stage.innerHTML =
    '<p class="a2-sub-title">🔍 ' + net.name + '</p>' +
    '<div class="a3-fold-wrap"><div class="a3-fold-stage" id="a3FoldStage"></div></div>' +
    '<div class="a3-drag-hint">👆 드래그해서 돌려보세요</div>' +
    '<div class="m2-slider-wrap" style="width:280px;">' +
      '<div class="fold-slider-labels"><span>펼치기</span><span>접기</span></div>' +
      '<input type="range" class="fold-slider" id="a3Slider" min="0" max="100" value="0">' +
    '</div>' +
    '<div class="a2-feedback" id="a3Feedback">슬라이더를 오른쪽 끝까지 움직여서 완전히 접어 보세요.</div>';

  const foldStageEl = document.getElementById('a3FoldStage');
  const folder = buildFoldHinges(foldStageEl, net.cells, 55, analysis);
  folder.updateFold(0);
  attachDragRotate(folder.viewer, foldStageEl);

  const slider = document.getElementById('a3Slider');
  const feedback = document.getElementById('a3Feedback');
  let revealed = false;

  slider.addEventListener('input', e => {
    const v = Number(e.target.value);
    const t = v / 100;
    folder.updateFold(t);

    if(v >= 95){
      if(!revealed){
        revealed = true;
        a3Checked[idx] = analysis.isValid;
        playSound(analysis.isValid ? 'correct' : 'incorrect');
        refreshA3Badges();
      }
      feedback.classList.toggle('bad', !analysis.isValid);
      if(analysis.isValid){
        feedback.textContent = '✅ 완전한 직육면체가 되었어요! 여섯 면이 겹치는 곳도, 빈 곳도 없이 정확히 맞아요.';
      } else {
        feedback.textContent = '❌ ' + a3ReasonText(net, analysis);
        // 겹치는 면을 붉게 표시
        analysis.overlapGroups.forEach(group => {
          group.forEach(id => {
            const el = folder.hingeEls[id];
            if(el) el.querySelector('.a3-face').classList.add('a3-face-overlap');
          });
        });
      }
    } else {
      feedback.classList.remove('bad');
      feedback.textContent = '슬라이더를 오른쪽 끝까지 움직여서 완전히 접어 보세요.';
      folder.hingeEls && Object.values(folder.hingeEls).forEach(el => el.querySelector('.a3-face').classList.remove('a3-face-overlap'));
    }
  });

  refreshA3Badges();
}

function a3ReasonText(net, analysis){
  if(analysis.faceCount < 6){
    return '면이 ' + analysis.faceCount + '개뿐이에요. 직육면체는 면이 정확히 6개 있어야 완전한 상자가 돼요.';
  }
  if(analysis.faceCount > 6){
    return '면이 ' + analysis.faceCount + '개예요. 직육면체보다 면이 많아서 접으면 남는 면이 생겨요.';
  }
  if(analysis.cycleEdges > 0){
    return '전개도가 고리 모양으로 빙 둘러 이어져 있어요. 이렇게 접으면 두 면이 같은 자리에서 겹치고, 반대쪽 면 자리는 비어 버려요.';
  }
  if(analysis.overlapGroups.length > 0){
    return '접어 보니 빨갛게 표시된 면끼리 같은 자리에서 겹쳐요. 다른 한 자리는 비어 있어서 완전한 직육면체가 만들어지지 않아요.';
  }
  return '이 전개도는 접었을 때 완전한 상자가 되지 않아요.';
}

/* ---------- 화면 진입 시 초기화 (nav.js에서 호출) ---------- */
function resetActivity3Screen(){
  a3Checked.fill(null);
  a3Selected = 0;
  initA3Recap();
  document.getElementById('act3RecapText').textContent = '위 버튼을 하나씩 눌러서 방법을 다시 확인해 보세요.';
  document.querySelectorAll('#act3RecapRow .act3-recap-btn').forEach(b => b.classList.remove('active'));
  renderA3Gallery();
  document.getElementById('act3Stage').innerHTML = '<p class="act3-stage-hint">왼쪽·오른쪽의 전개도 중 하나를 클릭해 보세요.</p>';
}
window.resetActivity3Screen = resetActivity3Screen;
