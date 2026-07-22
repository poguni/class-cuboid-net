  /* ---------- 학습 활동 안내 화면 (클릭마다 활동 하나씩 등장) ---------- */
  const activityEls = [
    document.getElementById('activity-1'),
    document.getElementById('activity-2'),
    document.getElementById('activity-3')
  ];
  const activitiesHint = document.getElementById('activitiesHint');
  let activityStep = 0;

  function resetActivitiesScreen(){
    activityStep = 0;
    activityEls.forEach(el => el.classList.remove('revealed'));
    activitiesHint.textContent = '화면을 클릭해 보세요';
  }

  activitiesScreen.addEventListener('click', () => {
    if(activityStep < activityEls.length){
      activityEls[activityStep].classList.add('revealed');
      activityStep++;
      if(activityStep === activityEls.length){
        activitiesHint.textContent = '화면을 클릭하면 활동 1을 시작해요!';
      }
    } else {
      goTo('activity1');
    }
    updateGlobalNav();
  });


  updateGlobalNav();
