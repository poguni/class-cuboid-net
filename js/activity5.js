/* ---------- 활동5 : 정리하기 (형성평가 5문제) ---------- */
/* activity2.js/activity3.js/activity4.js의 전역 함수를 재사용한다:
   - buildNetDOM, buildCuboidNetDOM, makeCuboidNetFaces (activity2.js)
   - analyzeNet3, a3round (activity3.js)
   - buildCuboidIllustrationSVG (activity4.js)
   문제 5개는 매번 다른 랜덤 조합(직육면체 치수, 전개도 선택)으로 새로 생성된다. */

/* ---------- 랜덤 유틸 ---------- */
function a5RandInt(min, max){ return min + Math.floor(Math.random() * (max - min + 1)); }
function a5Pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }
function a5Shuffle(arr){
  const a = arr.slice();
  for(let i = a.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function a5RandomDims(){
  let W, H, D;
  do { W = a5RandInt(2, 9); H = a5RandInt(2, 9); D = a5RandInt(2, 9); }
  while(W === H || H === D || W === D);
  return { W, H, D };
}

/* activity3.js의 A3_NETS(6개: 올바른 전개도 3개 + 잘못된 전개도 3개)를 그대로 재사용 */
const A5_VALID_NETS = [A3_NETS[0].cells, A3_NETS[1].cells, A3_NETS[2].cells];
const A5_INVALID_NETS = [A3_NETS[3].cells, A3_NETS[4].cells, A3_NETS[5].cells];

const A5_TYPE_LABEL = {
  parallel: '평행한 면 찾기',
  blank: '모서리 길이 구하기',
  sumwidth: '전개도 가로 길이의 합',
  judge: '전개도인지 판단하기',
  mcq: '전개도가 아닌 것 고르기'
};

/* ---------- 문제 5종 생성기 ---------- */
function genQParallel(){
  const cells = a5Pick(A5_VALID_NETS);
  const analysis = analyzeNet3(cells);
  const givenCell = a5Pick(cells);
  const givenNormal = analysis.frames[givenCell.id].en;
  const oppositeKey = a3round(givenNormal.map(x => -x)).join(',');
  const correctCell = cells.find(c => a3round(analysis.frames[c.id].en).join(',') === oppositeKey);
  return { type: 'parallel', cells: cells, givenId: givenCell.id, correctId: correctCell.id };
}

function genQBlank(){
  const { W, H, D } = a5RandomDims();
  return { type: 'blank', W: W, H: H, D: D, correctAnswer: D };
}

function genQSumWidth(){
  const { W, H, D } = a5RandomDims();
  const total = 2 * W + 2 * D;
  return { type: 'sumwidth', W: W, H: H, D: D, correctAnswer: total, explain: W + '+' + D + '+' + W + '+' + D + '=' + total };
}

function genQJudge(){
  const pool = a5Shuffle([
    ...A5_VALID_NETS.map(c => ({ cells: c, valid: true })),
    ...A5_INVALID_NETS.map(c => ({ cells: c, valid: false }))
  ]);
  const chosen = pool[0];
  return { type: 'judge', cells: chosen.cells, correctAnswer: chosen.valid };
}

function genQMcq(){
  const validPick = a5Shuffle(A5_VALID_NETS).slice(0, 3);
  const invalidPick = a5Pick(A5_INVALID_NETS);
  const options = a5Shuffle([
    ...validPick.map(c => ({ cells: c, valid: true })),
    { cells: invalidPick, valid: false }
  ]);
  const correctIdx = options.findIndex(o => !o.valid);
  return { type: 'mcq', options: options, correctAnswer: correctIdx };
}

function a5Generate(){
  a5Questions = [genQParallel(), genQBlank(), genQSumWidth(), genQJudge(), genQMcq()];
  a5Idx = 0;
  a5Score = 0;
  a5Answered = false;
}

/* ---------- 상태 ---------- */
let a5Questions = [];
let a5Idx = 0;
let a5Score = 0;
let a5Answered = false;
let a5Initialized = false;

function a5CorrectLabel(q){
  switch(q.type){
    case 'parallel': return '색칠한 면과 마주 보는 다른 면';
    case 'blank': return q.correctAnswer + 'cm';
    case 'sumwidth': return q.correctAnswer + 'cm (' + q.explain + ')';
    case 'judge': return q.correctAnswer ? '⭕ 된다' : '❌ 안 된다';
    case 'mcq': return String.fromCharCode(65 + q.correctAnswer) + '번';
  }
  return '';
}

function a5Submit(userAnswer, isCorrect, q){
  if(a5Answered) return;
  a5Answered = true;
  q.userAnswer = userAnswer;
  q.correct = isCorrect;
  playSound(isCorrect ? 'correct' : 'incorrect');
  if(isCorrect) a5Score++;
  const feedback = document.getElementById('a5Feedback');
  if(feedback){
    feedback.textContent = isCorrect ? '✅ 정답이에요!' : ('❌ 아쉬워요. 정답은 ' + a5CorrectLabel(q) + '예요.');
    feedback.classList.toggle('bad', !isCorrect);
  }
  showA5NextButton();
}

function showA5NextButton(){
  const row = document.getElementById('act5NextRow');
  row.style.display = 'flex';
  document.getElementById('act5NextBtn').textContent =
    (a5Idx === a5Questions.length - 1) ? '결과 보기 →' : '다음 문제 →';
}

/* ---------- 문제 유형별 렌더링 ---------- */
function renderParallel(q, area){
  area.innerHTML =
    '<p class="a5-prompt">🟧 색칠한 면과 <b>평행한(마주 보는) 면</b>을 찾아 클릭해 보세요.</p>' +
    '<div class="a2-net" id="a5Net"></div>' +
    '<div class="a2-feedback" id="a5Feedback">전개도를 접었을 때 마주 보는 면을 생각해 보세요.</div>';
  const container = document.getElementById('a5Net');
  const { els } = buildNetDOM(container, q.cells, 46, { clickable: true });
  els[q.givenId].style.background = '#FFC9A8';
  els[q.givenId].classList.remove('a2-clickable');
  Object.keys(els).forEach(id => {
    if(id === q.givenId) return;
    els[id].addEventListener('click', () => {
      if(a5Answered) return;
      const correct = id === q.correctId;
      els[id].style.background = correct ? '#B8F2D9' : '#FFD3DD';
      if(!correct) els[q.correctId].style.background = '#B8F2D9';
      a5Submit(id, correct, q);
    });
  });
}

function renderBlank(q, area){
  area.innerHTML =
    '<p class="a5-prompt">겨냥도를 보고, 전개도에서 <b style="color:#E2577A;">면 \'가\'</b>의 세로 길이를 구해 보세요.</p>' +
    '<div class="a5-row">' +
      '<div class="a5-illust" id="a5Illust"></div>' +
      '<div class="a2-net" id="a5Net"></div>' +
    '</div>' +
    '<div class="a5-answer-row">' +
      '<input type="number" id="a5Input" class="a5-input" placeholder="?">' +
      '<span>cm</span>' +
      '<button class="a2-ghost-btn" id="a5SubmitBtn">확인</button>' +
    '</div>' +
    '<div class="a2-feedback" id="a5Feedback">겨냥도와 비교해서 알맞은 길이를 입력해 보세요.</div>';
  document.getElementById('a5Illust').innerHTML = buildCuboidIllustrationSVG(q.W, q.H, q.D);
  const faces = makeCuboidNetFaces(q.W, q.H, q.D);
  const els = buildCuboidNetDOM(document.getElementById('a5Net'), faces, 16, { clickable: false });
  els['top'].innerHTML = '<span style="font-weight:700;color:#E2577A;font-size:16px;">가</span>';
  els['top'].style.display = 'flex';
  els['top'].style.alignItems = 'center';
  els['top'].style.justifyContent = 'center';

  function submit(){
    if(a5Answered) return;
    const val = Number(document.getElementById('a5Input').value);
    a5Submit(val, val === q.correctAnswer, q);
  }
  document.getElementById('a5SubmitBtn').addEventListener('click', submit);
  document.getElementById('a5Input').addEventListener('keydown', e => { if(e.key === 'Enter') submit(); });
}

function renderSumWidth(q, area){
  area.innerHTML =
    '<p class="a5-prompt">겨냥도를 보고, 전개도를 완전히 펼쳤을 때 <b>가로 길이의 합</b>은 몇 cm인지 구해 보세요.</p>' +
    '<div class="a5-row">' +
      '<div class="a5-illust" id="a5Illust"></div>' +
      '<div class="a2-net" id="a5Net"></div>' +
    '</div>' +
    '<div class="a5-answer-row">' +
      '<input type="number" id="a5Input" class="a5-input" placeholder="?">' +
      '<span>cm</span>' +
      '<button class="a2-ghost-btn" id="a5SubmitBtn">확인</button>' +
    '</div>' +
    '<div class="a2-feedback" id="a5Feedback">전개도의 가로로 이어진 면들의 길이를 모두 더해 보세요.</div>';
  document.getElementById('a5Illust').innerHTML = buildCuboidIllustrationSVG(q.W, q.H, q.D);
  const faces = makeCuboidNetFaces(q.W, q.H, q.D);
  buildCuboidNetDOM(document.getElementById('a5Net'), faces, 16, { clickable: false });

  function submit(){
    if(a5Answered) return;
    const val = Number(document.getElementById('a5Input').value);
    a5Submit(val, val === q.correctAnswer, q);
  }
  document.getElementById('a5SubmitBtn').addEventListener('click', submit);
  document.getElementById('a5Input').addEventListener('keydown', e => { if(e.key === 'Enter') submit(); });
}

function renderJudge(q, area){
  area.innerHTML =
    '<p class="a5-prompt">이 전개도를 접으면 완전한 <b>직육면체(상자)</b>가 될까요?</p>' +
    '<div class="a2-net" id="a5Net"></div>' +
    '<div class="a2-btn-row">' +
      '<button class="a2-ghost-btn a2-ghost-btn-lg" id="a5YesBtn">⭕ 된다</button>' +
      '<button class="a2-ghost-btn a2-ghost-btn-lg" id="a5NoBtn">❌ 안 된다</button>' +
    '</div>' +
    '<div class="a2-feedback" id="a5Feedback">전개도를 잘 살펴보세요.</div>';
  buildNetDOM(document.getElementById('a5Net'), q.cells, 40, { clickable: false });
  document.getElementById('a5YesBtn').addEventListener('click', () => a5Submit(true, q.correctAnswer === true, q));
  document.getElementById('a5NoBtn').addEventListener('click', () => a5Submit(false, q.correctAnswer === false, q));
}

function renderMcq(q, area){
  area.innerHTML =
    '<p class="a5-prompt">다음 중 직육면체의 전개도가 <b>아닌 것</b>은 어느 것인가요?</p>' +
    '<div class="a5-mcq-grid" id="a5McqGrid"></div>' +
    '<div class="a2-feedback" id="a5Feedback">네 전개도를 모두 살펴보고 골라 보세요.</div>';
  const grid = document.getElementById('a5McqGrid');
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'a5-mcq-btn';
    const label = document.createElement('span');
    label.className = 'a5-mcq-label';
    label.textContent = String.fromCharCode(65 + i);
    const thumb = document.createElement('div');
    thumb.className = 'a5-mcq-thumb';
    buildNetDOM(thumb, opt.cells, 20, { clickable: false });
    btn.appendChild(label);
    btn.appendChild(thumb);
    btn.addEventListener('click', () => {
      if(a5Answered) return;
      const correct = i === q.correctAnswer;
      btn.classList.add(correct ? 'a5-mcq-ok' : 'a5-mcq-no');
      if(!correct) grid.children[q.correctAnswer].classList.add('a5-mcq-ok');
      a5Submit(i, correct, q);
    });
    grid.appendChild(btn);
  });
}

function renderA5Question(idx){
  const q = a5Questions[idx];
  const area = document.getElementById('act5QuestionArea');
  if(q.type === 'parallel') renderParallel(q, area);
  else if(q.type === 'blank') renderBlank(q, area);
  else if(q.type === 'sumwidth') renderSumWidth(q, area);
  else if(q.type === 'judge') renderJudge(q, area);
  else if(q.type === 'mcq') renderMcq(q, area);
}

function nextA5(){
  a5Idx++;
  if(a5Idx >= a5Questions.length){ a5ShowResults(); return; }
  a5Answered = false;
  document.getElementById('act5Progress').textContent = '문제 ' + (a5Idx + 1) + ' / ' + a5Questions.length;
  document.getElementById('act5NextRow').style.display = 'none';
  renderA5Question(a5Idx);
}

/* ---------- 결과(채점 + 오답 리뷰) 화면 ---------- */
function a5ShowResults(){
  document.getElementById('act5Progress').textContent = '결과';
  document.getElementById('act5NextRow').style.display = 'none';
  const rows = a5Questions.map((q, i) =>
    '<div class="a5-review-row ' + (q.correct ? 'ok' : 'no') + '">' +
      '<span class="a5-review-num">' + (i + 1) + '</span>' +
      '<span class="a5-review-title">' + A5_TYPE_LABEL[q.type] + '</span>' +
      '<span class="a5-review-mark">' + (q.correct ? '✅' : '❌') + '</span>' +
      (!q.correct ? '<span class="a5-review-answer">정답: ' + a5CorrectLabel(q) + '</span>' : '') +
    '</div>'
  ).join('');
  document.getElementById('act5QuestionArea').innerHTML =
    '<div class="a5-score">🎉 5문제 중 <b>' + a5Score + '</b>문제 정답이에요!</div>' +
    '<div class="a5-review-list">' + rows + '</div>' +
    '<div class="a2-btn-row"><button class="a2-ghost-btn a2-ghost-btn-lg" id="act5RetryBtn">🔄 다른 문제로 다시 풀기</button></div>';
  document.getElementById('act5RetryBtn').addEventListener('click', resetActivity5Screen);
}

/* ---------- 화면 진입 시 초기화 (nav.js에서 호출) ---------- */
function resetActivity5Screen(){
  a5Generate();
  document.getElementById('act5Progress').textContent = '문제 1 / 5';
  document.getElementById('act5NextRow').style.display = 'none';
  if(!a5Initialized){
    document.getElementById('act5NextBtn').addEventListener('click', nextA5);
    a5Initialized = true;
  }
  renderA5Question(0);
}
window.resetActivity5Screen = resetActivity5Screen;
