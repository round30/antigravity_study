// 대학 전공 탐색 MVP 메인 애플리케이션 로직

// 1. 상태 관리 객체 (State)
const state = {
  currentUser: null,
  currentStep: 1,
  answers: {
    interestFields: [],
    preferredSubjects: [],
    preferredActivities: [],
    learningStyle: null,
    careers: []
  },
  activeView: 'home',
  currentResult: null // 현재 계산된 검사 결과 저장
};

// 2. 초기화 및 이벤트 바인딩
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

function initApp() {
  // 과거 버전의 공유 테스트 계정 정리
  removeLegacySharedDemoUser();
  
  // 로그인 세션 확인
  checkSession();
  
  // URL Hash 라우팅 연결
  window.addEventListener('hashchange', handleRouteChange);
  
  // 초기 로딩 시 라우트 실행
  handleRouteChange();

  // 글로벌 이벤트 바인딩
  bindGlobalEvents();
}

// 3. 과거 버전의 공유 테스트 계정 정리
// 이전 버전에서는 test@example.com / password123 공유 계정을 제공했습니다.
// 같은 브라우저에서 여러 사용자가 동일한 계정 이력을 공유하는 혼란을 줄이기 위해
// 새 버전에서는 공유 계정을 자동 등록하지 않고, 1회용 데모 계정을 생성하도록 변경했습니다.
function removeLegacySharedDemoUser() {
  const users = JSON.parse(localStorage.getItem('users')) || [];
  const legacyDemoUser = users.find(u => u.email === 'test@example.com');

  if (!legacyDemoUser) return;

  const filteredUsers = users.filter(u => u.email !== 'test@example.com');
  localStorage.setItem('users', JSON.stringify(filteredUsers));

  const history = JSON.parse(localStorage.getItem('testHistory')) || [];
  const filteredHistory = history.filter(h => h.userId !== legacyDemoUser.id);
  localStorage.setItem('testHistory', JSON.stringify(filteredHistory));

  const session = JSON.parse(localStorage.getItem('currentUser') || 'null');
  if (session && session.email === 'test@example.com') {
    localStorage.removeItem('currentUser');
  }
}

// 4. 세션 관리
function checkSession() {
  const session = localStorage.getItem('currentUser');
  if (session) {
    state.currentUser = JSON.parse(session);
  } else {
    state.currentUser = null;
  }
  renderHeaderAuth();
}

function renderHeaderAuth() {
  const authContainer = document.getElementById('auth-header-actions');
  if (!authContainer) return;

  if (state.currentUser) {
    authContainer.innerHTML = `
      <div class="user-menu-info">
        <span class="user-nickname" id="header-user-nickname">👤 ${state.currentUser.nickname} 님</span>
        <button class="btn btn-secondary btn-text" id="logout-btn">로그아웃</button>
      </div>
    `;
    
    // 로그아웃 이벤트 등록
    document.getElementById('logout-btn').addEventListener('click', handleLogout);
  } else {
    authContainer.innerHTML = `
      <a href="#auth" class="btn btn-primary" id="login-nav-btn">로그인</a>
    `;
  }
}

// 5. SPA 라우팅 제어 (Hash-based Routing)
function handleRouteChange() {
  const hash = window.location.hash || '#home';
  const viewId = hash.substring(1);
  
  // 유효한 뷰 목록 정의
  const validViews = ['home', 'auth', 'test', 'result', 'mypage'];
  if (!validViews.includes(viewId)) {
    window.location.hash = '#home';
    return;
  }

  // 비로그인 사용자 가드 설정 (로그인이 필요한 뷰: test, mypage, result)
  const loginRequiredViews = ['test', 'mypage', 'result'];
  if (loginRequiredViews.includes(viewId) && !state.currentUser) {
    alert('검사 진행 및 정보 확인을 위해 로그인이 필요합니다. 로그인 화면으로 이동합니다.');
    window.location.hash = '#auth';
    return;
  }

  // 로그인 상태에서 로그인 화면 진입 차단
  if (viewId === 'auth' && state.currentUser) {
    window.location.hash = '#home';
    return;
  }

  // 뷰 가시성 전환
  switchView(viewId);
  
  // 메뉴 하이라이팅
  updateNavLinks(viewId);

  // 각 뷰별 특화 렌더링 로직 호출
  if (viewId === 'test') {
    // 새로 검사 화면에 진입할 때는 항상 새 검사로 시작합니다.
    // 결과 화면의 '다시 검사하기'나 상단 메뉴를 눌렀을 때 이전 응답이 남아 있는 문제를 방지합니다.
    resetTestState();
    startTest();
  } else if (viewId === 'result') {
    renderResultView();
  } else if (viewId === 'mypage') {
    renderMypageView();
  }
}

function switchView(viewId) {
  // 모든 뷰 섹션 비활성화
  const sections = document.querySelectorAll('.view-section');
  sections.forEach(sec => sec.classList.remove('active'));
  
  // 해당 뷰 활성화
  const targetSection = document.getElementById(`${viewId}-view`);
  if (targetSection) {
    targetSection.classList.add('active');
    state.activeView = viewId;
  }
  
  // 화면 전환 시 맨 위로 스크롤
  window.scrollTo(0, 0);
}

function updateNavLinks(viewId) {
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.id === `link-${viewId}`) {
      link.classList.add('active');
    }
  });
}

// 6. 글로벌 버튼 및 폼 바인딩
function bindGlobalEvents() {
  // 경고 배너 닫기
  const warningCloseBtn = document.getElementById('warning-close-btn');
  if (warningCloseBtn) {
    warningCloseBtn.addEventListener('click', () => {
      document.getElementById('warning-banner').style.display = 'none';
    });
  }

  // 로그인/회원가입 탭 토글
  const tabLoginBtn = document.getElementById('tab-login-btn');
  const tabSignupBtn = document.getElementById('tab-signup-btn');
  
  if (tabLoginBtn && tabSignupBtn) {
    tabLoginBtn.addEventListener('click', () => toggleAuthTab('login'));
    tabSignupBtn.addEventListener('click', () => toggleAuthTab('signup'));
  }

  // 로그인 폼 제출
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLoginSubmit);
  }

  // 회원가입 폼 제출
  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', handleSignupSubmit);
  }

  // 1회용 데모 계정 생성
  const createDemoUserBtn = document.getElementById('create-demo-user-btn');
  if (createDemoUserBtn) {
    createDemoUserBtn.addEventListener('click', handleCreateDemoUser);
  }

  // 프로필 편집 폼 제출 (마이페이지)
  const profileForm = document.getElementById('profile-edit-form');
  if (profileForm) {
    profileForm.addEventListener('submit', handleProfileUpdateSubmit);
  }

  // 회원 탈퇴 버튼
  const deleteAccountBtn = document.getElementById('delete-account-btn');
  if (deleteAccountBtn) {
    deleteAccountBtn.addEventListener('click', handleDeleteAccount);
  }

  // 모달 닫기 버튼들
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalCloseBottomBtn = document.getElementById('modal-close-bottom-btn');
  const detailModal = document.getElementById('detail-modal');
  
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeMajorModal);
  if (modalCloseBottomBtn) modalCloseBottomBtn.addEventListener('click', closeMajorModal);
  if (detailModal) {
    detailModal.addEventListener('click', (e) => {
      if (e.target === detailModal) closeMajorModal();
    });
  }

  // 모달 탭 전환 바인딩
  const modalTabButtons = document.querySelectorAll('.modal-tab-btn');
  modalTabButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const targetTab = e.target.getAttribute('data-tab');
      switchModalTab(targetTab, e.target);
    });
  });
}

// 7. 인증 로직 구현
function toggleAuthTab(mode) {
  const tabLoginBtn = document.getElementById('tab-login-btn');
  const tabSignupBtn = document.getElementById('tab-signup-btn');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');

  if (mode === 'login') {
    tabLoginBtn.classList.add('active');
    tabSignupBtn.classList.remove('active');
    loginForm.classList.add('active');
    signupForm.classList.remove('active');
  } else {
    tabSignupBtn.classList.add('active');
    tabLoginBtn.classList.remove('active');
    signupForm.classList.add('active');
    loginForm.classList.remove('active');
  }
}

function isAllowedEmailCharacters(email) {
  // 데모 프로젝트에서는 브라우저 localStorage에만 저장되므로 간단한 영문 이메일 형식만 허용합니다.
  // 한글 등 비영문 문자가 들어오면 사용자에게 명확한 안내를 제공합니다.
  return /^[A-Za-z0-9@._%+\-]+$/.test(email);
}

function isValidEmailFormat(email) {
  // 영문/숫자/허용 기호로만 이루어진 일반적인 이메일 형식을 검사합니다.
  // 예: demo@example.com, student_01@test.co.kr
  return /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+$/.test(email);
}

function validateDemoEmail(email) {
  if (!email) {
    return '이메일을 입력해 주세요.';
  }

  if (!isAllowedEmailCharacters(email)) {
    return '이메일은 영어, 숫자, @, ., _, -, + 기호만 입력해 주세요.';
  }

  if (!isValidEmailFormat(email)) {
    return '이메일은 example@email.com 형식으로 입력해 주세요.';
  }

  return '';
}

function getSelectionLimitMessage(stepData, maxSelect) {
  const messages = {
    1: `관심 분야는 최대 ${maxSelect}개까지만 선택할 수 있습니다.`,
    2: `선호 과목은 최대 ${maxSelect}개까지만 선택할 수 있습니다.`,
    3: `선호 활동은 최대 ${maxSelect}개까지만 선택할 수 있습니다.`,
    5: `희망 진로는 최대 ${maxSelect}개까지만 선택할 수 있습니다.`
  };

  return messages[stepData.step] || `${stepData.title}은/는 최대 ${maxSelect}개까지만 선택할 수 있습니다.`;
}

function isValidNicknameLength(nickname) {
  return nickname.length <= 10;
}

function handleCreateDemoUser() {
  const randomCode = Math.random().toString(36).slice(2, 8);
  const now = Date.now();
  const demoUser = {
    id: `demo_${now}_${randomCode}`,
    email: `demo-${randomCode}@example.local`,
    nickname: `데모학생${randomCode.toUpperCase()}`,
    password: `demo-${randomCode}`
  };

  const users = JSON.parse(localStorage.getItem('users')) || [];
  users.push(demoUser);
  localStorage.setItem('users', JSON.stringify(users));

  const sessionUser = { id: demoUser.id, email: demoUser.email, nickname: demoUser.nickname };
  localStorage.setItem('currentUser', JSON.stringify(sessionUser));
  state.currentUser = sessionUser;
  state.currentResult = null;
  resetTestState();

  alert(`${demoUser.nickname} 계정으로 로그인되었습니다. 이 계정과 검사 이력은 현재 브라우저에만 저장됩니다.`);
  renderHeaderAuth();
  window.location.hash = '#home';
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const emailInput = document.getElementById('login-email').value.trim();
  const passwordInput = document.getElementById('login-password').value;

  const emailError = validateDemoEmail(emailInput);
  if (emailError) {
    alert(emailError);
    return;
  }

  const users = JSON.parse(localStorage.getItem('users')) || [];
  const user = users.find(u => u.email === emailInput);

  if (!user || user.password !== passwordInput) {
    alert('이메일 또는 비밀번호가 올바르지 않습니다.');
    return;
  }

  // 세션 설정
  const sessionUser = { id: user.id, email: user.email, nickname: user.nickname };
  localStorage.setItem('currentUser', JSON.stringify(sessionUser));
  state.currentUser = sessionUser;

  alert(`${user.nickname}님, 환영합니다!`);
  renderHeaderAuth();
  
  // 로그인 성공 후 메인 페이지 또는 테스트 페이지로 이동
  window.location.hash = '#home';
}

function handleSignupSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('signup-email').value.trim();
  const nickname = document.getElementById('signup-nickname').value.trim();
  const password = document.getElementById('signup-password').value;
  const passwordConfirm = document.getElementById('signup-password-confirm').value;

  // 유효성 검증
  const emailError = validateDemoEmail(email);
  if (emailError) {
    alert(emailError);
    return;
  }

  if (!nickname) {
    alert('닉네임을 입력해 주세요.');
    return;
  }

  if (!isValidNicknameLength(nickname)) {
    alert('닉네임은 최대 10자까지 입력할 수 있습니다.');
    return;
  }

  // 유효성 검증
  if (password.length < 6) {
    alert('비밀번호는 최소 6자 이상이어야 합니다.');
    return;
  }

  if (password !== passwordConfirm) {
    alert('비밀번호가 일치하지 않습니다.');
    return;
  }

  const users = JSON.parse(localStorage.getItem('users')) || [];
  const isEmailTaken = users.some(u => u.email === email);

  if (isEmailTaken) {
    alert('이미 가입된 이메일 주소입니다.');
    return;
  }

  // 새로운 사용자 등록
  const newUser = {
    id: 'user_' + Date.now(),
    email,
    nickname,
    password
  };

  users.push(newUser);
  localStorage.setItem('users', JSON.stringify(users));

  alert('회원가입이 완료되었습니다. 자동으로 로그인됩니다.');
  
  // 가입 후 자동 로그인
  const sessionUser = { id: newUser.id, email: newUser.email, nickname: newUser.nickname };
  localStorage.setItem('currentUser', JSON.stringify(sessionUser));
  state.currentUser = sessionUser;
  
  renderHeaderAuth();
  toggleAuthTab('login'); // 탭 초기화
  
  // 회원가입 폼 리셋
  document.getElementById('signup-form').reset();
  
  window.location.hash = '#home';
}

function handleLogout() {
  localStorage.removeItem('currentUser');
  state.currentUser = null;
  state.currentResult = null;
  
  // 테스트 문항 상태 리셋
  resetTestState();

  alert('로그아웃 되었습니다.');
  renderHeaderAuth();
  window.location.hash = '#home';
}

// 8. 적성검사 제어 엔진
function resetTestState() {
  state.currentStep = 1;
  state.answers = {
    interestFields: [],
    preferredSubjects: [],
    preferredActivities: [],
    learningStyle: null,
    careers: []
  };
}

function startTest() {
  // 처음 진입하면 문항 초기화
  if (state.currentStep === 1 && 
      state.answers.interestFields.length === 0 && 
      state.answers.preferredSubjects.length === 0) {
    resetTestState();
  }
  
  renderTestStep();
  
  // 이전/다음 버튼 이벤트 바인딩
  const nextBtn = document.getElementById('test-next-btn');
  const prevBtn = document.getElementById('test-prev-btn');
  
  // 이전 바인딩 제거 후 재연결 (중복 호출 방지)
  nextBtn.replaceWith(nextBtn.cloneNode(true));
  prevBtn.replaceWith(prevBtn.cloneNode(true));
  
  document.getElementById('test-next-btn').addEventListener('click', handleTestNext);
  document.getElementById('test-prev-btn').addEventListener('click', handleTestPrev);
}


function getStepDescriptionWithSelectionCount(stepData) {
  const baseDescription = stepData.description;
  const fieldName = getFieldNameByStep(state.currentStep);
  const currentVal = state.answers[fieldName];

  if (stepData.type === 'checkbox' && stepData.maxSelect) {
    const selectedCount = Array.isArray(currentVal) ? currentVal.length : 0;
    return `${baseDescription} 현재 ${selectedCount}/${stepData.maxSelect}개 선택했습니다.`;
  }

  return baseDescription;
}

function renderTestStep() {
  const stepData = testSteps[state.currentStep - 1];
  
  // 상단 진행 상태 표시 업데이트
  document.getElementById('current-step-badge').innerText = `${state.currentStep}단계 / 5단계`;
  const percent = state.currentStep * 20;
  document.getElementById('progress-text').innerText = `${percent}% 완료`;
  document.getElementById('progress-fill').style.width = `${percent}%`;

  // 제목 및 가이드 메시지 업데이트
  document.getElementById('test-step-title').innerText = `${state.currentStep}. ${stepData.title}`;
  document.getElementById('test-step-desc').innerText = getStepDescriptionWithSelectionCount(stepData);

  // 옵션 컨테이너 비우기
  const container = document.getElementById('test-options-container');
  container.innerHTML = '';

  // 응답 필드 매핑명 구하기
  const fieldName = getFieldNameByStep(state.currentStep);

  // 옵션 카드 렌더링
  stepData.options.forEach(option => {
    const isSelected = isOptionSelected(fieldName, option);
    const optionCard = document.createElement('div');
    optionCard.className = `option-item ${isSelected ? 'selected' : ''}`;
    optionCard.setAttribute('data-type', stepData.type);
    optionCard.setAttribute('data-value', option);
    
    optionCard.innerHTML = `
      <div class="option-indicator"></div>
      <span class="option-text">${option}</span>
    `;

    // 카드 선택 인터랙션
    optionCard.addEventListener('click', () => handleOptionClick(fieldName, option, stepData.type, optionCard));
    container.appendChild(optionCard);
  });

  // 이전 버튼 비활성화 여부 제어
  document.getElementById('test-prev-btn').disabled = (state.currentStep === 1);
  
  // 다음 버튼 텍스트 제어
  const nextBtn = document.getElementById('test-next-btn');
  if (state.currentStep === 5) {
    nextBtn.innerText = '검사 완료 및 결과 보기';
  } else {
    nextBtn.innerText = '다음 단계';
  }
}

function getFieldNameByStep(step) {
  const mapping = {
    1: 'interestFields',
    2: 'preferredSubjects',
    3: 'preferredActivities',
    4: 'learningStyle',
    5: 'careers'
  };
  return mapping[step];
}

function isOptionSelected(fieldName, option) {
  const currentVal = state.answers[fieldName];
  if (Array.isArray(currentVal)) {
    return currentVal.includes(option);
  }
  return currentVal === option;
}

function handleOptionClick(fieldName, option, type, cardElement) {
  if (type === 'radio') {
    // 라디오: 이전 선택 해제 후 단일 할당
    state.answers[fieldName] = option;
    
    // UI 토글
    const siblings = cardElement.parentNode.children;
    for (let sib of siblings) {
      sib.classList.remove('selected');
    }
    cardElement.classList.add('selected');
  } else {
    // 체크박스: 다중 선택 토글. 동점 과다 발생을 줄이기 위해 단계별 최대 선택 개수를 제한합니다.
    const stepData = testSteps[state.currentStep - 1];
    const maxSelect = stepData.maxSelect || Infinity;
    const index = state.answers[fieldName].indexOf(option);

    if (index > -1) {
      state.answers[fieldName].splice(index, 1);
      cardElement.classList.remove('selected');
    } else {
      if (state.answers[fieldName].length >= maxSelect) {
        alert(getSelectionLimitMessage(stepData, maxSelect));
        return;
      }
      state.answers[fieldName].push(option);
      cardElement.classList.add('selected');
    }
  }

  const stepData = testSteps[state.currentStep - 1];
  document.getElementById('test-step-desc').innerText = getStepDescriptionWithSelectionCount(stepData);
}

function handleTestNext() {
  const fieldName = getFieldNameByStep(state.currentStep);
  const currentVal = state.answers[fieldName];

  // 유효성 검사: 아무것도 고르지 않았으면 경고
  if (!currentVal || (Array.isArray(currentVal) && currentVal.length === 0)) {
    alert('다음 단계로 진행하기 위해 최소 하나의 선택지를 골라주세요.');
    return;
  }

  if (state.currentStep < 5) {
    state.currentStep++;
    renderTestStep();
  } else {
    // 마지막 5단계인 경우 결과 계산 및 완료
    processTestComplete();
  }
}

function handleTestPrev() {
  if (state.currentStep > 1) {
    state.currentStep--;
    renderTestStep();
  }
}

// 9. 결과 도출 및 로컬스토리지 저장
function processTestComplete() {
  // getTopRecommendations 알고리즘 호출
  const topRecommendations = getTopRecommendations(majors, state.answers);
  state.currentResult = topRecommendations;

  // 로컬스토리지에 이력 기록 누적
  const history = JSON.parse(localStorage.getItem('testHistory')) || [];
  const newRecord = {
    id: 'history_' + Date.now(),
    userId: state.currentUser.id,
    date: new Date().toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }),
    answers: JSON.parse(JSON.stringify(state.answers)),
    recommendedMajors: topRecommendations.map(r => ({
      id: r.id,
      name: r.name,
      matchScore: r.matchScore,
      recommendationReason: r.recommendationReason
    }))
  };

  history.push(newRecord);
  localStorage.setItem('testHistory', JSON.stringify(history));

  // 결과 페이지 뷰 해시로 이동
  window.location.hash = '#result';
}

// 10. 추천 결과 화면 렌더링
function getCompetitionRank(results, index) {
  const currentScore = results[index].matchScore;
  return results.filter(item => item.matchScore > currentScore).length + 1;
}

function hasSameScorePeer(results, index) {
  const currentScore = results[index].matchScore;
  return results.some((item, itemIndex) => itemIndex !== index && item.matchScore === currentScore);
}

function getRankLabel(results, index) {
  const rank = getCompetitionRank(results, index);
  return hasSameScorePeer(results, index) ? `공동 ${rank}위` : `${rank}위`;
}

function renderResultView() {
  if (!state.currentResult) {
    // 새로고침 등으로 메모리의 현재 결과가 사라진 경우,
    // localStorage에 저장된 가장 최근 검사 이력을 복원합니다.
    const history = JSON.parse(localStorage.getItem('testHistory')) || [];
    const latestRecord = history
      .filter(h => state.currentUser && h.userId === state.currentUser.id)
      .slice(-1)[0];

    if (latestRecord) {
      state.answers = JSON.parse(JSON.stringify(latestRecord.answers));
      state.currentResult = getTopRecommendations(majors, state.answers);
    } else {
      alert('완료된 검사 결과가 없습니다. 홈에서 적성검사를 새로 진행해 주세요.');
      window.location.hash = '#home';
      return;
    }
  }

  // 선택 성향 요약 태그 렌더링
  const tagsContainer = document.getElementById('result-summary-tags');
  tagsContainer.innerHTML = '';

  const addTag = (text) => {
    const tag = document.createElement('span');
    tag.className = 'summary-tag';
    tag.innerText = text;
    tagsContainer.appendChild(tag);
  };

  // 5대 영역의 태그들을 차례대로 추가
  state.answers.interestFields.forEach(f => addTag(`관심: ${f}`));
  state.answers.preferredSubjects.forEach(s => addTag(`과목: ${s}`));
  state.answers.preferredActivities.forEach(a => addTag(`활동: ${a}`));
  if (state.answers.learningStyle) {
    addTag(`스타일: ${state.answers.learningStyle}`);
  }
  state.answers.careers.forEach(c => addTag(`진로: ${c}`));

  // 추천 학과 Top 5 렌더링
  const listContainer = document.getElementById('recommendations-list-container');
  listContainer.innerHTML = '';

  state.currentResult.forEach((major, index) => {
    const card = document.createElement('div');
    const rank = getCompetitionRank(state.currentResult, index);
    const isJointRank = hasSameScorePeer(state.currentResult, index);
    const rankLabel = isJointRank ? `공동 ${rank}위` : `${rank}위`;

    card.className = `recommendation-card ${rank === 1 ? 'rank-1' : ''}`;
    
    card.innerHTML = `
      <div class="card-top">
        <span class="rank-badge">${rankLabel}</span>
        <span class="match-score-badge">${major.matchScore}점 매칭</span>
      </div>
      <div class="card-title-group">
        <div class="card-category">${major.category}</div>
        <h3 class="card-title">${major.name}</h3>
      </div>
      <p class="card-description">${major.description}</p>
      <div class="reason-box">
        <strong>💡 추천 이유:</strong> ${major.recommendationReason}
      </div>
    `;

    // 학과 카드 클릭 시 상세 모달 오픈
    card.addEventListener('click', () => openMajorDetail(major));
    listContainer.appendChild(card);
  });
}

// 11. 전공 상세 모달창 제어 및 내부 탭 제어
function openMajorDetail(major) {
  const modal = document.getElementById('detail-modal');
  if (!modal) return;

  // 데이터 바인딩
  document.getElementById('modal-major-category').innerText = major.category;
  document.getElementById('modal-major-name').innerText = major.name;
  document.getElementById('modal-major-desc').innerText = major.description;

  // 커리큘럼 리스트 렌더링
  const curriculumUl = document.getElementById('modal-major-curriculum');
  curriculumUl.innerHTML = '';
  major.curriculum.forEach(item => {
    const li = document.createElement('li');
    li.innerText = item;
    curriculumUl.appendChild(li);
  });

  // 관련 직업 리스트 렌더링
  const jobsUl = document.getElementById('modal-major-jobs');
  jobsUl.innerHTML = '';
  major.jobs.forEach(item => {
    const li = document.createElement('li');
    li.innerText = item;
    jobsUl.appendChild(li);
  });

  // 필요 역량 리스트 렌더링
  const skillsUl = document.getElementById('modal-major-skills');
  skillsUl.innerHTML = '';
  major.skills.forEach(item => {
    const li = document.createElement('li');
    li.innerText = item;
    skillsUl.appendChild(li);
  });

  // 모달 탭 메뉴 디폴트로 첫 번째 '전공 소개' 활성화
  const defaultTabBtn = document.querySelector('.modal-tab-btn[data-tab="tab-intro"]');
  switchModalTab('tab-intro', defaultTabBtn);

  // 모달 활성화
  modal.classList.add('active');
}

function closeMajorModal() {
  const modal = document.getElementById('detail-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function switchModalTab(tabId, tabButtonElement) {
  // 모달 탭 버튼 활성화/비활성화
  const tabBtns = document.querySelectorAll('.modal-tab-btn');
  tabBtns.forEach(btn => btn.classList.remove('active'));
  tabButtonElement.classList.add('active');

  // 모달 내 컨텐츠 가시성 전환
  const contents = document.querySelectorAll('.modal-tab-content');
  contents.forEach(content => content.classList.remove('active'));

  const targetContent = document.getElementById(tabId);
  if (targetContent) {
    targetContent.classList.add('active');
  }
}

// 12. 마이페이지 제어 (프로필 변경, 이력 복원 및 탈퇴)
function renderMypageView() {
  if (!state.currentUser) return;

  // 유저 정보 출력
  document.getElementById('profile-name').innerText = `👤 ${state.currentUser.nickname} 님`;
  document.getElementById('profile-email').innerText = state.currentUser.email;
  document.getElementById('edit-nickname').value = state.currentUser.nickname;

  // 검사 이력 렌더링
  const historyContainer = document.getElementById('history-list-container');
  historyContainer.innerHTML = '';

  const history = JSON.parse(localStorage.getItem('testHistory')) || [];
  // 현재 유저의 이력만 필터링하여 최신 일자순으로 정렬
  const userHistory = history
    .filter(h => h.userId === state.currentUser.id)
    .reverse();

  if (userHistory.length === 0) {
    historyContainer.innerHTML = `
      <div class="no-history-box">
        <p>진행한 적성검사 이력이 없습니다.</p>
        <a href="#test" class="btn btn-secondary btn-full">검사 진행하러 가기</a>
      </div>
    `;
    return;
  }

  userHistory.forEach(record => {
    const historyItem = document.createElement('div');
    historyItem.className = 'history-item';
    
    // 추천 전공들의 이름만 쉼표로 나열한 프리뷰 텍스트 생성
    const majorsPreview = record.recommendedMajors.map(m => m.name).slice(0, 3).join(', ');
    const majorsSubCount = record.recommendedMajors.length > 3 ? ` 외 ${record.recommendedMajors.length - 3}개` : '';

    historyItem.innerHTML = `
      <div class="history-item-left">
        <span class="history-date">${record.date}</span>
        <span class="history-majors-preview">${majorsPreview}${majorsSubCount}</span>
        <span class="history-majors-sub">최고 일치 점수: ${record.recommendedMajors[0].matchScore}점 (${getRankLabel(record.recommendedMajors, 0)}: ${record.recommendedMajors[0].name})</span>
      </div>
      <div class="history-item-right">➔</div>
    `;

    // 이력 행 클릭 시 당시 결과로 복원 및 결과 페이지 이동
    historyItem.addEventListener('click', () => restoreHistoryRecord(record));
    historyContainer.appendChild(historyItem);
  });
}

function restoreHistoryRecord(record) {
  // 답변 상태 복원
  state.answers = JSON.parse(JSON.stringify(record.answers));
  state.currentStep = 5; // 이력에서 들어가면 검사 완료 상태로 복원

  // 결과 복원
  // 이전 데이터 호환성 및 실시간 정렬 보장을 위해 getTopRecommendations 호출로 동적 복원
  state.currentResult = getTopRecommendations(majors, state.answers);

  // 결과 화면으로 강제 리다이렉트
  window.location.hash = '#result';
}

function handleProfileUpdateSubmit(e) {
  e.preventDefault();
  const newNickname = document.getElementById('edit-nickname').value.trim();

  if (!newNickname) {
    alert('닉네임을 입력해 주세요.');
    return;
  }

  if (!isValidNicknameLength(newNickname)) {
    alert('닉네임은 최대 10자까지 입력할 수 있습니다.');
    return;
  }

  // 1. users DB의 정보 업데이트
  const users = JSON.parse(localStorage.getItem('users')) || [];
  const userIdx = users.findIndex(u => u.id === state.currentUser.id);
  if (userIdx > -1) {
    users[userIdx].nickname = newNickname;
    localStorage.setItem('users', JSON.stringify(users));
  }

  // 2. 현재 세션 상태 업데이트
  state.currentUser.nickname = newNickname;
  localStorage.setItem('currentUser', JSON.stringify(state.currentUser));

  alert('닉네임이 성공적으로 변경되었습니다.');
  
  // UI 갱신
  renderHeaderAuth();
  renderMypageView();
}

function handleDeleteAccount() {
  const confirmDelete = confirm('현재 데모 계정을 삭제할까요? 삭제하면 이 브라우저에 저장된 해당 계정의 검사 이력도 함께 삭제되며 복구할 수 없습니다.');
  if (!confirmDelete) return;

  // 1. Users DB에서 삭제
  const users = JSON.parse(localStorage.getItem('users')) || [];
  const filteredUsers = users.filter(u => u.id !== state.currentUser.id);
  localStorage.setItem('users', JSON.stringify(filteredUsers));

  // 2. 해당 유저의 이력 삭제
  const history = JSON.parse(localStorage.getItem('testHistory')) || [];
  const filteredHistory = history.filter(h => h.userId !== state.currentUser.id);
  localStorage.setItem('testHistory', JSON.stringify(filteredHistory));

  // 3. 로그아웃 상태 처리
  localStorage.removeItem('currentUser');
  state.currentUser = null;
  state.currentResult = null;
  resetTestState();

  alert('데모 계정 삭제가 완료되었습니다.');
  renderHeaderAuth();
  window.location.hash = '#home';
}
