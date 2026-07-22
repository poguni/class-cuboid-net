  /* ---------- 동기유발 관찰 활동 로직 (Three.js 렌더링) ---------- */
  const problems = [
    {
      type: 'box', w: 1.9, h: 0.85, d: 1.0, camDist: 7.0,
      reveal: '여섯 개의 직사각형 면으로 이루어진 상자 모양이 되었어요! 이런 모양을 <b>직육면체</b>라고 해요.'
    },
    {
      type: 'box', w: 1.3, h: 1.3, d: 1.3, camDist: 6.6,
      reveal: '여섯 개의 면이 모두 크기가 똑같은 정사각형이에요! 이런 모양을 <b>정육면체</b>라고 해요.'
    },
    {
      type: 'prism5', camDist: 7.5,
      reveal: '위와 아래는 정오각형, 옆면은 5개의 직사각형으로 이루어진 입체도형이에요! 이런 모양을 <b>오각기둥</b>이라고 해요.'
    }
  ];

  const foldSlider = document.getElementById('foldSlider');
  const quizCounter = document.getElementById('quizCounter');
  const quizDots = document.getElementById('quizDots');
  const mascotText = document.getElementById('mascotText');
  const predictBox = document.getElementById('predictBox');
  const revealBox = document.getElementById('revealBox');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  const motiCanvas = document.getElementById('motiCanvas');
  const motiStage = document.getElementById('motiStage');
  const motiDragHint = document.getElementById('motiDragHint');

  let currentIdx = 0;
  let rendererReady = false;
  const userNotes = ['', '', ''];

  function ensureRenderer(){
    if(rendererReady) return;
    if(window.MotiRenderer){
      window.MotiRenderer.init(motiCanvas, motiStage, motiDragHint);
      rendererReady = true;
    }
  }

  function initQuiz(){
    ensureRenderer();
    quizDots.innerHTML = '';
    problems.forEach((_, i) => {
      const d = document.createElement('span');
      if(i === 0) d.classList.add('on');
      quizDots.appendChild(d);
    });
    currentIdx = 0;
    renderProblem(0);
    updateGlobalNav();
  }

  function updateFold(val){
    const t = val / 100;
    if(window.MotiRenderer) window.MotiRenderer.setFold(t);
    revealBox.classList.toggle('show', val >= 95);
  }

  foldSlider.addEventListener('input', (e) => updateFold(Number(e.target.value)));

  predictBox.addEventListener('input', (e) => {
    userNotes[currentIdx] = e.target.value;
    nextBtn.classList.toggle('enabled', e.target.value.trim().length >= 2);
    updateGlobalNav();
  });

  function renderProblem(idx){
    ensureRenderer();
    const p = problems[idx];
    if(window.MotiRenderer){
      if(p.type === 'box') window.MotiRenderer.showBox(p.w, p.h, p.d, p.camDist);
      else if(p.type === 'prism5') window.MotiRenderer.showPrism5(p.camDist);
    }

    foldSlider.value = 0;
    updateFold(0);

    quizCounter.textContent = `${idx + 1} / ${problems.length}`;
    [...quizDots.children].forEach((d, i) => d.classList.toggle('on', i === idx));

    mascotText.textContent = '슬라이더를 움직이기 전에, 먼저 접힌 모습을 상상해서 적어보세요!';
    predictBox.value = userNotes[idx];
    revealBox.classList.remove('show');
    revealBox.innerHTML = p.reveal;

    nextBtn.textContent = '다음 →';
    nextBtn.classList.toggle('enabled', userNotes[idx].trim().length >= 2);
    prevBtn.disabled = idx === 0;
  }

  prevBtn.addEventListener('click', () => {
    if(currentIdx > 0){
      currentIdx--;
      renderProblem(currentIdx);
    }
    updateGlobalNav();
  });

  nextBtn.addEventListener('click', () => {
    if(!nextBtn.classList.contains('enabled')) return;
    if(currentIdx < problems.length - 1){
      currentIdx++;
      renderProblem(currentIdx);
      updateGlobalNav();
    } else {
      goTo('problem');
    }
  });
