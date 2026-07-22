  /* ---------- 학습 문제 화면 (클릭으로 닦아내기 효과) ---------- */
  const problemStatement = document.getElementById('problemStatement');
  const problemHint = document.getElementById('problemHint');
  let problemStep = 0;

  function resetProblemScreen(){
    problemStep = 0;
    problemStatement.classList.remove('revealed');
    problemHint.textContent = '화면을 클릭해 보세요';
  }

  problemScreen.addEventListener('click', () => {
    if(problemStep === 0){
      problemStatement.classList.add('revealed');
      problemHint.textContent = '화면을 클릭하면 다음으로 넘어가요';
      problemStep = 1;
    } else {
      goTo('activities');
    }
    updateGlobalNav();
  });
