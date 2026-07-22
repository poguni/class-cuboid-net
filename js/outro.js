/* ---------- 마무리 화면 : 오늘 배운 내용 정리 ---------- */
/* activity3.js의 analyzeNet3 / buildFoldHinges를 그대로 재사용해서,
   전개도가 펼쳐졌다 접혔다를 자동으로 반복하는 작은 장식 애니메이션을 만든다.
   (사용자 조작 없이 화면이 보이는 동안만 계속 반복되고, 다른 화면으로 이동하면 스스로 멈춘다) */

let outroAnimId = null;

function startOutroFoldLoop(){
  const stage = document.getElementById('outroFoldStage');
  if(!stage) return;
  const cells = A3_NETS[0].cells; // 십자형(올바른 전개도) 재사용
  const analysis = analyzeNet3(cells);
  const folder = buildFoldHinges(stage, cells, 26, analysis);

  let t = 0, dir = 1, hold = 0;
  function loop(){
    const screen = document.getElementById('screen-outro');
    if(!screen || !screen.classList.contains('entering')){
      outroAnimId = null;
      return; // 화면을 벗어나면 스스로 멈춘다
    }
    if(hold > 0){
      hold--;
    } else {
      t += dir * 0.008;
      if(t >= 1){ t = 1; dir = -1; hold = 40; }
      if(t <= 0){ t = 0; dir = 1; hold = 40; }
    }
    folder.updateFold(t);
    outroAnimId = requestAnimationFrame(loop);
  }
  if(outroAnimId) cancelAnimationFrame(outroAnimId);
  loop();
}

/* ---------- 화면 진입 시 초기화 (nav.js에서 호출) ---------- */
function resetOutroScreen(){
  startOutroFoldLoop();
  const btn = document.getElementById('outroRestartBtn');
  if(btn && !btn.dataset.bound){
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => goTo('intro'));
  }
}
window.resetOutroScreen = resetOutroScreen;
