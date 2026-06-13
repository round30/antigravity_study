// 대학 전공 추천 알고리즘 로직

/**
 * 사용자의 응답 데이터와 개별 전공 간의 적합도 점수 및 매칭 항목을 계산합니다.
 * @param {Object} major - 전공 데이터 객체
 * @param {Object} userResponses - 사용자의 설문 응답 객체
 * @returns {Object} { score: 총점, matches: 매칭된 상세 항목들 }
 */
function calculateMatch(major, userResponses) {
  let score = 0;
  const matches = {
    interestFields: [],
    preferredSubjects: [],
    preferredActivities: [],
    learningStyle: false,
    careers: []
  };

  // 1. 관심 분야 일치 (항목당 3점)
  if (userResponses.interestFields && major.interestFields) {
    userResponses.interestFields.forEach(field => {
      if (major.interestFields.includes(field)) {
        score += 3;
        matches.interestFields.push(field);
      }
    });
  }

  // 2. 선호 과목 일치 (항목당 2점)
  if (userResponses.preferredSubjects && major.preferredSubjects) {
    userResponses.preferredSubjects.forEach(subject => {
      if (major.preferredSubjects.includes(subject)) {
        score += 2;
        matches.preferredSubjects.push(subject);
      }
    });
  }

  // 3. 선호 활동 일치 (항목당 2점)
  if (userResponses.preferredActivities && major.preferredActivities) {
    userResponses.preferredActivities.forEach(activity => {
      if (major.preferredActivities.includes(activity)) {
        score += 2;
        matches.preferredActivities.push(activity);
      }
    });
  }

  // 4. 학습 스타일 일치 (1점)
  if (userResponses.learningStyle && major.learningStyle) {
    if (userResponses.learningStyle === major.learningStyle) {
      score += 1;
      matches.learningStyle = true;
    }
  }

  // 5. 희망 진로 일치 (항목당 3점)
  if (userResponses.careers && major.careers) {
    userResponses.careers.forEach(career => {
      if (major.careers.includes(career)) {
        score += 3;
        matches.careers.push(career);
      }
    });
  }

  return { score, matches };
}

/**
 * 매칭된 항목들을 바탕으로 동적인 추천 이유 문장을 조립합니다.
 * @param {Object} major - 전공 데이터 객체
 * @param {Object} matches - 매칭된 정보 객체
 * @param {number} score - 매칭 총 점수
 * @returns {string} 추천 이유
 */
function generateRecommendationReason(major, matches, score) {
  const reasonParts = [];

  if (matches.interestFields.length > 0) {
    reasonParts.push(`<strong>${matches.interestFields.join(', ')}</strong> 분야에 관한 관심`);
  }
  if (matches.preferredSubjects.length > 0) {
    reasonParts.push(`<strong>${matches.preferredSubjects.join(', ')}</strong> 과목에 대한 흥미`);
  }
  if (matches.preferredActivities.length > 0) {
    reasonParts.push(`<strong>${matches.preferredActivities.join(', ')}</strong> 활동 선호`);
  }
  if (matches.learningStyle) {
    reasonParts.push(`<strong>${major.learningStyle}</strong> 스타일과의 부합`);
  }
  if (matches.careers.length > 0) {
    reasonParts.push(`<strong>${matches.careers.join(', ')}</strong> 관련 진로 희망`);
  }

  if (reasonParts.length === 0) {
    return "전체적인 적성 성향 및 진로 탐색 결과, 무난하게 이수한 학생들의 성향과 매칭되어 추천되었습니다. (적합도: " + score + "점)";
  }

  return `회원님이 선택하신 ${reasonParts.join(', ')}이(가) 이 전공의 학습 환경 및 진로 방향과 잘 일치합니다. (적합도: ${score}점)`;
}

/**
 * 전체 전공 목록을 사용자의 응답과 매칭하여 상위 5개 전공을 산출합니다.
 * @param {Array} majorsList - 전체 전공 데이터 배열
 * @param {Object} userResponses - 사용자의 설문 응답 객체
 * @returns {Array} 추천 결과 목록 (상위 5개)
 */
function getTopRecommendations(majorsList, userResponses) {
  const scoredMajors = majorsList.map(major => {
    const { score, matches } = calculateMatch(major, userResponses);
    const reason = generateRecommendationReason(major, matches, score);
    return {
      ...major,
      matchScore: score,
      matchDetails: matches,
      recommendationReason: reason
    };
  });

  // 점수가 높은 순으로 정렬, 점수가 같으면 전공 명칭 사전순으로 정렬
  scoredMajors.sort((a, b) => {
    if (b.matchScore !== a.matchScore) {
      return b.matchScore - a.matchScore;
    }
    return a.name.localeCompare(b.name, 'ko');
  });

  // 상위 5개 전공 슬라이싱 반환
  return scoredMajors.slice(0, 5);
}

// 모듈 내보내기 (테스트 및 SPA 통합용)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculateMatch, generateRecommendationReason, getTopRecommendations };
}
