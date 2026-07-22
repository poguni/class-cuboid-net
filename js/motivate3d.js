import * as THREE from './vendor/three.module.min.js';

/* ---------- 검증된 정오각기둥 힌지 구조 ----------
   (box와 동일하게 실제 Group 힌지 트리로 구성해서, 접히는 중간 과정에서도
    면들이 계속 모서리로 붙어있도록 함. side0을 고정하고 옆면 4개를 사슬처럼 중첩,
    위/아래 오각형 캡은 side0에 직접 부착. 부호 조합(옆면 회전 방향, 캡 회전 방향)을
    별도 스크립트로 전수 검증해서 닫힘 상태의 꼭짓점 10개가 정확히 3면씩 공유되는
    유일한 조합(옆면 +72°, 윗캡 -90°, 아랫캡 +90°)을 확인 후 채택함) */
const PRISM5_E = 1, PRISM5_H = 1.15;
const PRISM5_R = PRISM5_E / (2 * Math.sin(Math.PI / 5));
const PRISM5_APOTHEM = PRISM5_R * Math.cos(Math.PI / 5);
const PENT_LOCAL = [-126, -54, 18, 90, 162].map(deg => {
  const a = deg * Math.PI / 180;
  return [PRISM5_R * Math.cos(a), PRISM5_R * Math.sin(a)];
});
const PENT_LOCAL_FLIP = PENT_LOCAL.map(([x, y]) => [-x, -y]); // 아래쪽 캡용(180도 회전한 모양)

const PASTELS = [0xFFC9D9, 0xBFE3FF, 0xFFEBA8, 0xC7F0D8, 0xDCC8FF, 0xFFD3AE, 0xB8E8E0];

let renderer, scene, camera, rig;
let canvas, stage, dragHint;
let dragging = false, lastX = 0, lastY = 0;
let dragEnabled = true;
let userRotated = false; // 사용자가 직접 드래그로 회전시킨 적이 있으면 자동 정렬을 하지 않음
let boxParts = null;   // 상자류(직육면체/정육면체) 관련 객체
let prism5Group = null; // 정오각기둥 관련 객체
let currentType = null;
let foldT = 0;

const VIEW_ANGLE = { x: 0.32, y: -0.5 }; // 접힌 입체를 볼 때의 기본 시점
const FLAT_ANGLE = { x: 0, y: 0 };       // 완전히 펼쳤을 때(전개도) 정면 시점 — 왜곡 없이 보임

function initScene(){
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 5.2);
  rig = new THREE.Group();
  rig.rotation.set(0.32, -0.5, 0);
  scene.add(rig);

  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if(w === 0 || h === 0) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  MotiRenderer._resize = resize;
  new ResizeObserver(resize).observe(stage);
  resize();

  canvas.addEventListener('pointerdown', (e) => {
    if(!dragEnabled) return;
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    userRotated = true;
    dragHint.classList.add('hide');
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if(!dragging || !dragEnabled) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    rig.rotation.y += dx * 0.008;
    rig.rotation.x = Math.max(-1.1, Math.min(1.1, rig.rotation.x + dy * 0.008));
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  function tick(){
    requestAnimationFrame(tick);
    renderer.render(scene, camera);
  }
  tick();
}

/* ---------- 상자류(직육면체/정육면체) ---------- */
function makeFace(w, h, color){
  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x2b2f38 }));
  mesh.add(edges);
  return mesh;
}

function buildBox(w, h, d){
  const group = new THREE.Group();
  const mint = 0x8FE3C0, sun = 0xFFE29A, lav = 0xC9B8E8;

  const front = makeFace(w, h, mint);
  front.position.set(0, 0, d / 2);
  group.add(front);
  const back = makeFace(w, h, mint);

  const topGroup = new THREE.Group();
  topGroup.position.set(0, h / 2, d / 2);
  const topMesh = makeFace(w, d, sun);
  topMesh.position.set(0, d / 2, 0);
  topGroup.add(topMesh);
  group.add(topGroup);

  const bottomGroup = new THREE.Group();
  bottomGroup.position.set(0, -h / 2, d / 2);
  const bottomMesh = makeFace(w, d, sun);
  bottomMesh.position.set(0, -d / 2, 0);
  bottomGroup.add(bottomMesh);
  group.add(bottomGroup);

  const leftGroup = new THREE.Group();
  leftGroup.position.set(-w / 2, 0, d / 2);
  const leftMesh = makeFace(d, h, lav);
  leftMesh.position.set(-d / 2, 0, 0);
  leftGroup.add(leftMesh);
  group.add(leftGroup);

  const rightGroup = new THREE.Group();
  rightGroup.position.set(w / 2, 0, d / 2);
  const rightMesh = makeFace(d, h, lav);
  rightMesh.position.set(d / 2, 0, 0);
  rightGroup.add(rightMesh);
  group.add(rightGroup);

  const backGroup = new THREE.Group();
  backGroup.position.set(d, 0, 0); // rightGroup 로컬 좌표계 기준 (오른쪽 면의 먼 쪽 변)
  back.position.set(w / 2, 0, 0);
  backGroup.add(back);
  rightGroup.add(backGroup);

  group.userData.hinges = { topGroup, bottomGroup, leftGroup, rightGroup, backGroup };
  group.userData.dims = { w, h, d };
  return group;
}

function updateBoxFold(t){
  if(!boxParts) return;
  const { topGroup, bottomGroup, leftGroup, rightGroup, backGroup } = boxParts.group.userData.hinges;
  topGroup.rotation.x = -Math.PI / 2 * t;
  bottomGroup.rotation.x = Math.PI / 2 * t;
  leftGroup.rotation.y = -Math.PI / 2 * t;
  rightGroup.rotation.y = Math.PI / 2 * t;
  backGroup.rotation.y = Math.PI / 2 * t;
}

/* ---------- 정오각기둥 (box와 동일한 실제 힌지 Group 구조) ---------- */
function buildPrism5(){
  const group = new THREE.Group();

  const rectGeo = new THREE.PlaneGeometry(PRISM5_E, PRISM5_H);
  const rectEdges = new THREE.EdgesGeometry(rectGeo);
  function makeRect(colorIdx){
    const mat = new THREE.MeshBasicMaterial({ color: PASTELS[colorIdx % PASTELS.length], side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(rectGeo, mat);
    mesh.add(new THREE.LineSegments(rectEdges, new THREE.LineBasicMaterial({ color: 0x2b2f38 })));
    return mesh;
  }
  function makePent(localVerts, colorIdx){
    const shape = new THREE.Shape();
    shape.moveTo(localVerts[0][0], localVerts[0][1]);
    for(let k = 1; k < 5; k++) shape.lineTo(localVerts[k][0], localVerts[k][1]);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const mat = new THREE.MeshBasicMaterial({ color: PASTELS[colorIdx % PASTELS.length], side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x2b2f38 })));
    return mesh;
  }

  // side0 (고정 기준면)
  const side0 = makeRect(0);
  group.add(side0);

  // 위쪽 오각형 캡 : side0의 위쪽 변에 힌지
  const topHinge = new THREE.Group();
  topHinge.position.set(0, PRISM5_H / 2, 0);
  const topMesh = makePent(PENT_LOCAL, 5);
  topMesh.position.set(0, PRISM5_APOTHEM, 0);
  topHinge.add(topMesh);
  group.add(topHinge);

  // 아래쪽 오각형 캡 : side0의 아래쪽 변에 힌지 (모양을 180도 돌려서 붙임)
  const bottomHinge = new THREE.Group();
  bottomHinge.position.set(0, -PRISM5_H / 2, 0);
  const bottomMesh = makePent(PENT_LOCAL_FLIP, 6);
  bottomMesh.position.set(0, -PRISM5_APOTHEM, 0);
  bottomHinge.add(bottomMesh);
  group.add(bottomHinge);

  // 옆면 1~4 : side0 -> side1 -> side2 -> side3 -> side4 로 사슬처럼 중첩된 힌지
  const sideHinges = [];
  let parent = side0;
  for(let i = 1; i <= 4; i++){
    const hinge = new THREE.Group();
    hinge.position.set(i === 1 ? PRISM5_E / 2 : PRISM5_E, 0, 0);
    const mesh = makeRect(i);
    mesh.position.set(PRISM5_E / 2, 0, 0);
    hinge.add(mesh);
    parent.add(hinge);
    sideHinges.push(hinge);
    parent = hinge;
  }

  // 펼쳤을 때(옆면 5개가 가로띠) 화면 중앙에 오도록 보정
  group.position.set(-2 * PRISM5_E, 0, 0);

  group.userData.hinges = { topHinge, bottomHinge, sideHinges };
  return group;
}

function updatePrism5Fold(t){
  if(!prism5Group) return;
  const { topHinge, bottomHinge, sideHinges } = prism5Group.userData.hinges;
  topHinge.rotation.x = -Math.PI / 2 * t;
  bottomHinge.rotation.x = Math.PI / 2 * t;
  sideHinges.forEach(h => { h.rotation.y = (2 * Math.PI / 5) * t; });
}

/* ---------- 공개 API ---------- */
function clearContent(){
  if(boxParts){ rig.remove(boxParts.group); boxParts = null; }
  if(prism5Group){ rig.remove(prism5Group); prism5Group = null; }
}

const MotiRenderer = {
  init(canvasEl, stageEl, dragHintEl){
    canvas = canvasEl; stage = stageEl; dragHint = dragHintEl;
    initScene();
  },
  showBox(w, h, d, camDist){
    if(this._resize) this._resize();
    clearContent();
    const group = buildBox(w, h, d);
    // 중심을 대략 상자 중앙으로 맞추기 위해 살짝 이동
    group.position.set(-w / 2, 0, -d / 2);
    boxParts = { group };
    rig.add(group);
    currentType = 'box';
    camera.position.set(0, 0, camDist);
    rig.rotation.set(VIEW_ANGLE.x, VIEW_ANGLE.y, 0);
    userRotated = false;
    dragEnabled = true;
    dragHint.classList.remove('hide');
    this.setFold(foldT);
  },
  showPrism5(camDist){
    if(this._resize) this._resize();
    clearContent();
    prism5Group = buildPrism5();
    rig.add(prism5Group);
    currentType = 'prism5';
    camera.position.set(0, 0, camDist);
    rig.rotation.set(VIEW_ANGLE.x, VIEW_ANGLE.y, 0);
    userRotated = false;
    dragEnabled = true;
    dragHint.classList.remove('hide');
    this.setFold(foldT);
  },
  setFold(t){
    foldT = t;
    if(currentType === 'box') updateBoxFold(t);
    else if(currentType === 'prism5') updatePrism5Fold(t);
    // 사용자가 직접 돌려보지 않았다면, 펼칠수록(t→0) 정면 시점으로,
    // 접을수록(t→1) 원래의 입체감 있는 시점으로 자동 정렬 (전개도가 기울어져 보이는 것 방지)
    if(!userRotated){
      rig.rotation.x = FLAT_ANGLE.x + (VIEW_ANGLE.x - FLAT_ANGLE.x) * t;
      rig.rotation.y = FLAT_ANGLE.y + (VIEW_ANGLE.y - FLAT_ANGLE.y) * t;
    }
  },
};

window.MotiRenderer = MotiRenderer;
