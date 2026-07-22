import * as THREE from './vendor/three.module.min.js';

/* ---------- 활동1 : 직육면체 상자 오려서 펼쳐보기 (Three.js 버전) ---------- */

const EDGES = [
  { id:'gr', label:'모서리 ㄱㄹ' },
  { id:'dr', label:'모서리 ㄷㄹ' },
  { id:'nd', label:'모서리 ㄴㄷ' },
  { id:'ro', label:'모서리 ㄹㅇ' },
  { id:'mo', label:'모서리 ㅁㅇ' },
  { id:'so', label:'모서리 ㅅㅇ' },
  { id:'bs', label:'모서리 ㅂㅅ' }
];

const stage = document.getElementById('act1Stage');
const canvas = document.getElementById('act1Canvas');
const labelLayer = document.getElementById('act1LabelLayer');
const dragHint = document.getElementById('dragHint');
const act1Note = document.getElementById('act1Note');
const edgeChipList = document.getElementById('edgeChipList');
const unfoldBtn = document.getElementById('unfoldBtn');
const refoldBtn = document.getElementById('refoldBtn');
const act1RevealBox = document.getElementById('act1RevealBox');

const DEFAULT_NOTE = '상자를 드래그해서 돌려보면, 앞에서 안 보이던 꼭짓점(ㄷ, ㄹ, ㅅ, ㅇ)도 볼 수 있어요!';

/* ---------- 색상 (기존 디자인 시스템과 동일) ---------- */
const COLORS = {
  front:0x8FE3C0, top:0xFFE29A, bottom:0x9FD3F0,
  left:0xC9B8E8, right:0xFFC9A8, back:0xF49BB0, ink:0x3A3A5C, cut:0xE2577A
};

/* ---------- 크기 ---------- */
const W = 1.9, H = 1.2, D = 1.1;

/* ---------- Scene / Camera / Renderer ---------- */
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(0, 0, 4.4);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, preserveDrawingBuffer:true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

/* ---------- 상자(경첩 구조) ---------- */
const rig = new THREE.Group();
rig.rotation.set(0.32, -0.55, 0);
scene.add(rig);

function makeFace(w, h, color){
  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color: COLORS.ink, linewidth:2 })
  );
  edges.position.z = 0.002;
  mesh.add(edges);
  return mesh;
}

function makeCutLine(a, b){
  const group = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  dir.normalize();
  const dashLen = 0.05, gapLen = 0.045;
  const step = dashLen + gapLen;
  const count = Math.max(1, Math.floor(len / step));
  const mat = new THREE.MeshBasicMaterial({ color: COLORS.cut });
  for(let i = 0; i < count; i++){
    const geo = new THREE.BoxGeometry(dashLen, 0.028, 0.028);
    const dash = new THREE.Mesh(geo, mat);
    const t = (i + 0.5) * step;
    if(t > len) break;
    dash.position.copy(a).addScaledVector(dir, t);
    // 선분 방향으로 정렬
    if(Math.abs(dir.x) > 0.5){ /* x축 방향, 기본 회전 유지 */ }
    else if(Math.abs(dir.y) > 0.5){ dash.rotation.z = Math.PI/2; }
    group.add(dash);
  }
  group.visible = false;
  group.renderOrder = 10;
  return group;
}

// 정면 (고정)
const frontMesh = makeFace(W, H, COLORS.front);
frontMesh.position.set(0, 0, D/2);
rig.add(frontMesh);

// 윗면
const topGroup = new THREE.Group();
topGroup.position.set(0, H/2, D/2);
const topMesh = makeFace(W, D, COLORS.top);
topMesh.position.set(0, D/2, 0);
topGroup.add(topMesh);
const lineGR = makeCutLine(new THREE.Vector3(-W/2,0,0), new THREE.Vector3(-W/2,D,0));
const lineND = makeCutLine(new THREE.Vector3(W/2,0,0), new THREE.Vector3(W/2,D,0));
topGroup.add(lineGR, lineND);
rig.add(topGroup);

// 아랫면
const bottomGroup = new THREE.Group();
bottomGroup.position.set(0, -H/2, D/2);
const bottomMesh = makeFace(W, D, COLORS.bottom);
bottomMesh.position.set(0, -D/2, 0);
bottomGroup.add(bottomMesh);
const lineMO = makeCutLine(new THREE.Vector3(-W/2,0,0), new THREE.Vector3(-W/2,-D,0));
const lineBS = makeCutLine(new THREE.Vector3(W/2,0,0), new THREE.Vector3(W/2,-D,0));
bottomGroup.add(lineMO, lineBS);
rig.add(bottomGroup);

// 왼쪽 면
const leftGroup = new THREE.Group();
leftGroup.position.set(-W/2, 0, D/2);
const leftMesh = makeFace(D, H, COLORS.left);
leftMesh.position.set(-D/2, 0, 0);
leftGroup.add(leftMesh);
rig.add(leftGroup);

// 오른쪽 면 (+ 그 안에 중첩된 뒷면)
const rightGroup = new THREE.Group();
rightGroup.position.set(W/2, 0, D/2);
const rightMesh = makeFace(D, H, COLORS.right);
rightMesh.position.set(D/2, 0, 0);
rightGroup.add(rightMesh);

const backGroup = new THREE.Group();
backGroup.position.set(D, 0, 0); // rightGroup 로컬 좌표계 기준 (오른쪽 면의 먼 쪽 변)
const backMesh = makeFace(W, H, COLORS.back);
backMesh.position.set(W/2, 0, 0);
backGroup.add(backMesh);
const lineDR = makeCutLine(new THREE.Vector3(0,H/2,0), new THREE.Vector3(W,H/2,0));
const lineSO = makeCutLine(new THREE.Vector3(0,-H/2,0), new THREE.Vector3(W,-H/2,0));
const lineRO = makeCutLine(new THREE.Vector3(W,H/2,0), new THREE.Vector3(W,-H/2,0));
backGroup.add(lineDR, lineSO, lineRO);
rightGroup.add(backGroup);
rig.add(rightGroup);

const CUT_LINES = { gr:lineGR, nd:lineND, mo:lineMO, bs:lineBS, dr:lineDR, so:lineSO, ro:lineRO };

const ALL_FACE_MESHES = [frontMesh, topMesh, bottomMesh, leftMesh, rightMesh, backMesh];

/* ---------- 꼭짓점 라벨 : {parent, local} ---------- */
const VERT = {
  g: { parent: rig, local: new THREE.Vector3(-W/2,  H/2, D/2) },
  n: { parent: rig, local: new THREE.Vector3( W/2,  H/2, D/2) },
  b: { parent: rig, local: new THREE.Vector3( W/2, -H/2, D/2) },
  m: { parent: rig, local: new THREE.Vector3(-W/2, -H/2, D/2) },
  d: { parent: backGroup, local: new THREE.Vector3(0,  H/2, 0) },
  r: { parent: backGroup, local: new THREE.Vector3(W,  H/2, 0) },
  s: { parent: backGroup, local: new THREE.Vector3(0, -H/2, 0) },
  o: { parent: backGroup, local: new THREE.Vector3(W, -H/2, 0) }
};

/* ---------- 접기 상태 (t: 1=닫힌 상자, 0=평평하게 펼침) ---------- */
let foldT = 1;
let animTarget = 1;
let animating = false;

function applyFold(t){
  topGroup.rotation.x = -Math.PI/2 * t;
  bottomGroup.rotation.x = Math.PI/2 * t;
  leftGroup.rotation.y = -Math.PI/2 * t;
  rightGroup.rotation.y = Math.PI/2 * t;
  backGroup.rotation.y = Math.PI/2 * t;
}
applyFold(foldT);

function easeInOut(x){ return x < 0.5 ? 2*x*x : 1-Math.pow(-2*x+2,2)/2; }

let animStart = 0, animFrom = 1;
const animDuration = 1200;
let rigRotFrom = new THREE.Euler();
let rigRotTo = null;
let rigScaleFrom = 1, rigScaleTo = null;
function animateFoldTo(target, alignFront){
  animTarget = target;
  animFrom = foldT;
  animStart = performance.now();
  animating = true;
  if(alignFront){
    rigRotFrom.copy(rig.rotation);
    rigRotTo = { x: 0, y: 0 };
    rigScaleFrom = rig.scale.x;
    rigScaleTo = 0.56; // 펼친 전개도는 상자보다 훨씬 크므로 화면에 맞게 축소
  } else {
    rigRotTo = null;
    rigScaleFrom = rig.scale.x;
    rigScaleTo = 1;
  }
}

/* ---------- 크기 조정 ---------- */
function resize(){
  const w = stage.clientWidth, h = stage.clientHeight;
  if(w === 0 || h === 0) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

/* ---------- 드래그로 회전 ---------- */
let dragging = false, lastX = 0, lastY = 0;

function onPointerDown(e){
  if(act1Unfolded) return;
  dragging = true;
  lastX = e.clientX; lastY = e.clientY;
  dragHint.classList.add('hide');
  canvas.setPointerCapture(e.pointerId);
}
function onPointerMove(e){
  if(!dragging || act1Unfolded) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  const s = 0.008;
  rig.rotation.y += dx * s;
  rig.rotation.x = Math.max(-1.1, Math.min(1.1, rig.rotation.x + dy * s));
}
function onPointerUp(){ dragging = false; }

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
window.addEventListener('pointerup', onPointerUp);

/* ---------- 렌더 루프 ---------- */
const raycaster = new THREE.Raycaster();
const tmpVec = new THREE.Vector3();
const camWorldPos = new THREE.Vector3();

function updateLabels(){
  camera.getWorldPosition(camWorldPos);
  const cw = stage.clientWidth, ch = stage.clientHeight;
  for(const key in VERT){
    const v = VERT[key];
    const world = v.parent.localToWorld(v.local.clone());
    const el = document.getElementById('v3d-' + key);

    const ndc = tmpVec.copy(world).project(camera);
    if(ndc.z > 1){ el.style.opacity = 0; continue; }
    const x = (ndc.x * 0.5 + 0.5) * cw;
    const y = (1 - (ndc.y * 0.5 + 0.5)) * ch;

    const dir = tmpVec.copy(world).sub(camWorldPos);
    const dist = dir.length();
    dir.normalize();
    raycaster.set(camWorldPos, dir);
    raycaster.far = dist - 0.03;
    raycaster.near = 0.01;
    const hits = raycaster.intersectObjects(ALL_FACE_MESHES, false);
    const occluded = hits.length > 0;

    el.style.transform = `translate(${x - 13}px, ${y - 13}px)`;
    el.style.opacity = occluded ? 0.16 : 1;
  }
}

let onFoldAnimDoneCb = () => {};
function onFoldAnimDone(){ onFoldAnimDoneCb(); }

function tick(now){
  if(animating){
    const t = Math.min(1, (now - animStart) / animDuration);
    const e = easeInOut(t);
    foldT = animFrom + (animTarget - animFrom) * e;
    applyFold(foldT);
    if(rigRotTo){
      rig.rotation.x = rigRotFrom.x + (rigRotTo.x - rigRotFrom.x) * e;
      rig.rotation.y = rigRotFrom.y + (rigRotTo.y - rigRotFrom.y) * e;
    }
    if(rigScaleTo !== null){
      const s = rigScaleFrom + (rigScaleTo - rigScaleFrom) * e;
      rig.scale.setScalar(s);
    }
    if(t >= 1){ animating = false; foldT = animTarget; applyFold(foldT); onFoldAnimDone(); }
  }
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  updateLabels();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/* ---------- 모서리 자르기 UI (기존과 동일한 패턴) ---------- */
let act1CutIndex = 0;
let act1Unfolded = false;

function renderEdgeChips(){
  edgeChipList.innerHTML = '';
  EDGES.forEach((edge, i) => {
    const btn = document.createElement('button');
    const done = i < act1CutIndex;
    const locked = i > act1CutIndex;
    btn.className = 'edge-chip' + (done ? ' done' : '') + (locked ? ' locked' : '');
    btn.textContent = (done ? '✅ ' : '✂️ ') + edge.label;
    btn.disabled = done || locked;
    btn.addEventListener('click', () => cutAct1Edge(i));
    edgeChipList.appendChild(btn);
  });
}

function cutAct1Edge(i){
  if(i !== act1CutIndex || act1Unfolded) return;
  playSound('scissors');
  const line = CUT_LINES[EDGES[i].id];
  if(line) line.visible = true;
  act1CutIndex++;
  renderEdgeChips();
  if(act1CutIndex >= EDGES.length){
    unfoldBtn.disabled = false;
    act1Note.textContent = '모서리 7개를 모두 잘랐어요! "펼쳐보기" 버튼을 눌러 보세요.';
  } else {
    act1Note.textContent = `${EDGES[act1CutIndex - 1].label}을(를) 잘랐어요. (${act1CutIndex}/${EDGES.length})`;
  }
  updateGlobalNav();
}

unfoldBtn.addEventListener('click', () => {
  if(act1CutIndex < EDGES.length) return;
  playSound('fold');
  unfoldBtn.style.display = 'none';
  act1Note.textContent = '상자가 평평하게 펼쳐지고 있어요...';
  onFoldAnimDoneCb = () => {
    act1Unfolded = true;
    stage.classList.add('locked');
    dragHint.classList.add('hide');
    act1Note.textContent = '상자가 평평하게 펼쳐졌어요!';
    act1RevealBox.classList.add('show');
    refoldBtn.style.display = 'inline-flex';
    updateGlobalNav();
    onFoldAnimDoneCb = () => {};
  };
  animateFoldTo(0, true);
  updateGlobalNav();
});

refoldBtn.addEventListener('click', () => {
  playSound('fold');
  resetActivity1Screen();
});

function isAct1Unfolded(){ return act1Unfolded; }

function resetActivity1Screen(){
  act1CutIndex = 0;
  act1Unfolded = false;
  stage.classList.remove('locked');
  animating = false;
  foldT = 1;
  applyFold(1);
  rig.rotation.set(0.32, -0.55, 0);
  rig.scale.setScalar(1);
  Object.values(CUT_LINES).forEach(l => l.visible = false);
  unfoldBtn.disabled = true;
  unfoldBtn.style.display = '';
  refoldBtn.style.display = 'none';
  act1RevealBox.classList.remove('show');
  act1Note.textContent = DEFAULT_NOTE;
  dragHint.classList.remove('hide');
  renderEdgeChips();
  updateGlobalNav();
}

// nav.js(비-모듈 스크립트)에서 호출할 수 있도록 전역에 노출
window.resetActivity1Screen = resetActivity1Screen;
window.isAct1Unfolded = isAct1Unfolded;

resetActivity1Screen();
