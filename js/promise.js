  /* ---------- 약속하기 : 전개도의 뜻 ---------- */
  const promiseBlank = document.getElementById('promiseBlank');
  const promiseHint = document.getElementById('promiseHint');
  let promiseRevealed = false;

  function resetPromiseScreen(){
    promiseRevealed = false;
    promiseBlank.classList.remove('revealed');
    promiseBlank.textContent = '';
    promiseHint.textContent = '화면을 클릭해 보세요';
  }

  promiseScreen.addEventListener('click', () => {
    playSound('click');
    if(!promiseRevealed){
      promiseBlank.textContent = '전개도';
      promiseBlank.classList.add('revealed');
      promiseRevealed = true;
      promiseHint.textContent = '화면을 클릭해서 다음 화면으로 넘어가세요.';
    } else {
      goTo('activity2');
    }
    updateGlobalNav();
  });
