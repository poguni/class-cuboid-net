  const introScreen = document.getElementById('screen-intro');
  const goalScreen = document.getElementById('screen-goal');
  const motivateScreen = document.getElementById('screen-motivate');
  const problemScreen = document.getElementById('screen-problem');
  const activitiesScreen = document.getElementById('screen-activities');
  const activity1Screen = document.getElementById('screen-activity1');
  const promiseScreen = document.getElementById('screen-promise');
  const activity2Screen = document.getElementById('screen-activity2');
  const activity3Screen = document.getElementById('screen-activity3');
  const activity4Screen = document.getElementById('screen-activity4');
  const activity5Screen = document.getElementById('screen-activity5');
  const outroScreen = document.getElementById('screen-outro');

  const enterBtn = document.getElementById('enterBtn');
  const backBtn = document.getElementById('backBtn');
  const startQuizBtn = document.getElementById('startQuizBtn');

  let currentScreenName = 'intro';

  function goTo(target){
    [goalScreen, motivateScreen, problemScreen, activitiesScreen, activity1Screen, promiseScreen, activity2Screen, activity3Screen, activity4Screen, activity5Screen, outroScreen].forEach(s => s.classList.remove('entering'));
    currentScreenName = target;
    if(target === 'intro'){
      introScreen.classList.remove('leaving');
      updateGlobalNav();
      return;
    }
    introScreen.classList.add('leaving');
    if(target === 'goal') goalScreen.classList.add('entering');
    if(target === 'motivate') motivateScreen.classList.add('entering');
    if(target === 'problem'){
      problemScreen.classList.add('entering');
      resetProblemScreen();
    }
    if(target === 'activities'){
      activitiesScreen.classList.add('entering');
      resetActivitiesScreen();
    }
    if(target === 'activity1'){
      activity1Screen.classList.add('entering');
      resetActivity1Screen();
    }
    if(target === 'promise'){
      promiseScreen.classList.add('entering');
      resetPromiseScreen();
    }
    if(target === 'activity2'){
      activity2Screen.classList.add('entering');
      resetActivity2Screen();
    }
    if(target === 'activity3'){
      activity3Screen.classList.add('entering');
      resetActivity3Screen();
    }
    if(target === 'activity4'){
      activity4Screen.classList.add('entering');
      resetActivity4Screen();
    }
    if(target === 'activity5'){
      activity5Screen.classList.add('entering');
      resetActivity5Screen();
    }
    if(target === 'outro'){
      outroScreen.classList.add('entering');
      resetOutroScreen();
    }
    updateGlobalNav();
  }

  enterBtn.addEventListener('click', () => { playSound('click'); goTo('goal'); });
  backBtn.addEventListener('click', () => { playSound('click'); goTo('intro'); });
  startQuizBtn.addEventListener('click', () => { playSound('click'); goTo('motivate'); initQuiz(); });
  /* ---------- 전역 슬라이드 네비게이션 ---------- */
  const SLIDE_ORDER = ['intro', 'goal', 'motivate', 'problem', 'activities', 'activity1', 'promise', 'activity2', 'activity3', 'activity4', 'activity5', 'outro'];
  const globalPrev = document.getElementById('globalPrev');
  const globalNext = document.getElementById('globalNext');
  const globalDots = [...document.getElementById('globalDots').children];
  const globalSound = document.getElementById('globalSound');

  if(globalSound){
    globalSound.addEventListener('click', () => {
      const nowOn = !isSoundEnabled();
      setSoundEnabled(nowOn);
      globalSound.textContent = nowOn ? '🔊' : '🔇';
      globalSound.classList.toggle('muted', !nowOn);
      globalSound.title = nowOn ? '효과음 켜기/끄기' : '효과음이 꺼져 있어요';
      if(nowOn) playSound('click');
    });
  }

  function updateGlobalNav(){
    const pos = SLIDE_ORDER.indexOf(currentScreenName);
    globalDots.forEach((d, i) => d.classList.toggle('on', i === pos));
    globalPrev.disabled = (currentScreenName === 'intro');

    const navEl = document.querySelector('.global-nav');
    navEl.classList.toggle('hidden', currentScreenName === 'intro' || currentScreenName === 'goal');

    if(currentScreenName === 'motivate'){
      globalNext.disabled = !nextBtn.classList.contains('enabled');
      globalNext.textContent = '다음 →';
    } else if(currentScreenName === 'activity1'){
      globalNext.disabled = !isAct1Unfolded();
      globalNext.textContent = '다음 →';
    } else if(currentScreenName === 'outro'){
      // 마무리 화면이 현재 마지막 화면
      globalNext.disabled = true;
      globalNext.textContent = '다음 →';
    } else {
      globalNext.disabled = false;
      globalNext.textContent = '다음 →';
    }
  }

  function goNext(){
    switch(currentScreenName){
      case 'intro': goTo('goal'); break;
      case 'goal': goTo('motivate'); initQuiz(); break;
      case 'motivate': nextBtn.click(); break;
      case 'problem': problemScreen.click(); break;
      case 'activities':
        if(activityStep >= activityEls.length){ goTo('activity1'); }
        else { activitiesScreen.click(); }
        break;
      case 'activity1':
        if(isAct1Unfolded()){ goTo('promise'); }
        break;
      case 'promise':
        promiseScreen.click();
        break;
      case 'activity2':
        goTo('activity3');
        break;
      case 'activity3':
        goTo('activity4');
        break;
      case 'activity4':
        goTo('activity5');
        break;
      case 'activity5':
        goTo('outro');
        break;
      case 'outro':
        // 이후 화면 없음(마지막)
        break;
    }
  }

  function goPrev(){
    switch(currentScreenName){
      case 'goal': goTo('intro'); break;
      case 'motivate':
        if(currentIdx > 0){ prevBtn.click(); } else { goTo('goal'); }
        break;
      case 'problem': goTo('motivate'); updateGlobalNav(); break;
      case 'activities': goTo('problem'); break;
      case 'activity1': goTo('activities'); break;
      case 'promise': goTo('activity1'); break;
      case 'activity2': goTo('promise'); break;
      case 'activity3': goTo('activity2'); break;
      case 'activity4': goTo('activity3'); break;
      case 'activity5': goTo('activity4'); break;
      case 'outro': goTo('activity5'); break;
    }
  }

  globalPrev.addEventListener('click', () => { playSound('click'); goPrev(); });
  globalNext.addEventListener('click', () => { playSound('click'); goNext(); });

  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement.tagName;
    if(tag === 'TEXTAREA' || tag === 'INPUT') return;
    if(e.key === 'ArrowRight') goNext();
    if(e.key === 'ArrowLeft') goPrev();
  });

