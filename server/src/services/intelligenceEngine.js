export const DEFAULT_WEAKNESS_WEIGHTS = Object.freeze({
  lowAccuracy: 0.3,
  lowConfidence: 0.3,
  interviewFailure: 0.25,
  recencyDecay: 0.15,
});

function daysSince(dateVal) {
  if (!dateVal) return null;
  const diffMs = Date.now() - new Date(dateVal).getTime();
  return Math.max(0, Math.floor(diffMs / 86400000));
}

/**
 * Layer 1: Rule-based weakness detection across Skills, PreparationLogs, and Interviews.
 */
export function analyzeWeaknesses({
  skills = [],
  logs = [],
  interviews = [],
  weights = DEFAULT_WEAKNESS_WEIGHTS,
}) {
  // Count topic appearances & failures across interviews
  const interviewTopicFailures = new Map();
  const interviewTopicMentions = new Map();

  for (const iv of interviews) {
    const hasMistakes = (iv.questionsAnsweredIncorrectly || []).length > 0 || iv.result === 'FAILED';
    for (const raw of iv.technicalTopics || []) {
      const key = raw.trim().toLowerCase();
      if (!key) continue;
      interviewTopicMentions.set(key, (interviewTopicMentions.get(key) || 0) + 1);
      if (hasMistakes) {
        interviewTopicFailures.set(key, (interviewTopicFailures.get(key) || 0) + 1);
      }
    }
  }

  const skillEvaluations = skills.map((skill) => {
    const key = skill.name.trim().toLowerCase();
    const failCount = interviewTopicFailures.get(key) || 0;
    const hasPracticeData =
      skill.preparationPercentage > 0 ||
      skill.questionsAttempted > 0 ||
      skill.practiceDurationMinutes > 0 ||
      failCount > 0;

    if (!hasPracticeData) {
      return {
        skillId: skill._id,
        name: skill.name,
        category: skill.category,
        weaknessScore: 0,
        hasEvidence: false,
        reasons: [],
      };
    }

    const accuracyPenalty =
      skill.questionsAttempted >= 3 ? Math.max(0, 100 - (skill.accuracy || 0)) : 25;
    const confidencePenalty = ((5 - (skill.confidenceScore || 1)) / 4) * 100;
    const interviewPenalty = Math.min(100, failCount * 50);

    const days = daysSince(skill.lastPracticedAt);
    const recencyPenalty = days === null ? 50 : Math.min(100, Math.round((days / 30) * 100));

    const weaknessScore = Math.round(
      accuracyPenalty * weights.lowAccuracy +
        confidencePenalty * weights.lowConfidence +
        interviewPenalty * weights.interviewFailure +
        recencyPenalty * weights.recencyDecay
    );

    const reasons = [];
    if (skill.questionsAttempted >= 3 && skill.accuracy < 60) {
      reasons.push(`Low practice accuracy (${skill.accuracy}% over ${skill.questionsAttempted} questions)`);
    }
    if (skill.preparationPercentage >= 35 && skill.confidenceScore * 20 <= skill.preparationPercentage - 15) {
      reasons.push(
        `Confidence (${skill.confidenceScore}/5) lags behind preparation (${skill.preparationPercentage}%)`
      );
    } else if (skill.confidenceScore <= 2) {
      reasons.push(`Low confidence rating (${skill.confidenceScore}/5)`);
    }
    if (failCount > 0) {
      reasons.push(`Missed or struggled in ${failCount} interview record(s)`);
    }
    if (days !== null && days >= 14) {
      reasons.push(`Inactive for ${days} days — due for revision`);
    }

    return {
      skillId: skill._id,
      name: skill.name,
      category: skill.category,
      preparationPercentage: skill.preparationPercentage,
      confidenceScore: skill.confidenceScore,
      accuracy: skill.accuracy,
      lastPracticedAt: skill.lastPracticedAt,
      interviewFailureCount: failCount,
      weaknessScore,
      hasEvidence: true,
      reasons,
    };
  });

  const evaluated = skillEvaluations
    .filter((s) => s.hasEvidence)
    .sort((a, b) => b.weaknessScore - a.weaknessScore);

  const repeatedInterviewWeaknesses = Array.from(interviewTopicFailures.entries())
    .map(([topicKey, failureCount]) => ({
      topic: topicKey,
      failureCount,
      mentions: interviewTopicMentions.get(topicKey) || failureCount,
      isRepeated: failureCount >= 2,
    }))
    .sort((a, b) => b.failureCount - a.failureCount);

  const lowConfidenceSkills = evaluated.filter((s) => s.confidenceScore <= 2);
  const lowAccuracySkills = evaluated.filter(
    (s) => skills.find((sk) => String(sk._id) === String(s.skillId))?.questionsAttempted >= 3 && s.accuracy < 60
  );
  const revisionNeeded = evaluated.filter((s) => {
    const days = daysSince(s.lastPracticedAt);
    return days !== null && days >= 14;
  });

  // Study habit consistency over last 7 days
  const last7DaysSet = new Set();
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);
  for (const log of logs) {
    const d = new Date(log.date);
    if (d >= sevenDaysAgo) {
      last7DaysSet.add(d.toISOString().slice(0, 10));
    }
  }
  const activeStudyDaysLast7 = last7DaysSet.size;
  const inconsistentHabits = logs.length > 0 && activeStudyDaysLast7 < 3;

  return {
    weights,
    topWeaknesses: evaluated.slice(0, 8),
    repeatedInterviewWeaknesses,
    lowConfidenceSkills: lowConfidenceSkills.slice(0, 6),
    lowAccuracySkills: lowAccuracySkills.slice(0, 6),
    revisionNeeded: revisionNeeded.slice(0, 6),
    studyConsistency: {
      activeStudyDaysLast7,
      inconsistentHabits,
      totalLogs: logs.length,
    },
  };
}

/**
 * Placement Readiness Score with explicit insufficient-data protection.
 */
export function computePlacementReadiness({ skills = [], logs = [], interviews = [] }) {
  const practicedSkills = skills.filter(
    (s) => s.preparationPercentage > 0 || s.questionsAttempted > 0 || s.practiceDurationMinutes > 0
  );

  const sufficientData = practicedSkills.length >= 3 || logs.length >= 2 || interviews.length >= 1;

  const methodology = {
    weights: {
      technicalReadiness: '25%',
      codingReadiness: '25%',
      aptitudeReadiness: '15%',
      communicationReadiness: '15%',
      interviewReadiness: '20%',
    },
    formulaSummary:
      'Skill readiness combines recorded preparation % (50%), confidence scaled 0–100 (25%), and question accuracy (25%, or preparation fallback when unassessed). Interview readiness incorporates pass rate, communication, and confidence ratings.',
    minimumRequirement: 'At least 3 practiced skills, 2 study logs, or 1 recorded interview.',
  };

  if (!sufficientData) {
    return {
      sufficientData: false,
      overallScore: null,
      dimensions: null,
      skillScores: [],
      progressOverTime: [],
      recommendations: [
        'Log at least 3 skills in the Preparation Tracker or record 2 study sessions to unlock your evidence-based readiness score.',
      ],
      lastUpdatedAt: null,
      methodology,
    };
  }

  const scoreSkill = (s) => {
    const confScaled = (s.confidenceScore || 1) * 20;
    const accComponent = s.questionsAttempted > 0 ? s.accuracy : s.preparationPercentage;
    return Math.round(s.preparationPercentage * 0.5 + confScaled * 0.25 + accComponent * 0.25);
  };

  const avgForCategories = (cats) => {
    const items = practicedSkills.filter((s) => cats.includes(s.category));
    if (!items.length) return null;
    return Math.round(items.reduce((sum, s) => sum + scoreSkill(s), 0) / items.length);
  };

  const technicalReadiness =
    avgForCategories(['PROGRAMMING', 'DATABASE', 'CORE_COMPUTER_SCIENCE', 'DEVELOPMENT', 'CLOUD_AND_DEVOPS']) ??
    avgForCategories(['CUSTOM']) ??
    0;

  const codingReadiness = avgForCategories(['DATA_STRUCTURES_AND_ALGORITHMS', 'PROGRAMMING']) ?? 0;
  const aptitudeReadiness = avgForCategories(['APTITUDE']) ?? 0;

  const commSkillScore = avgForCategories(['COMMUNICATION']);
  const ivCommAvg = interviews.length
    ? Math.round(
        (interviews.reduce((sum, i) => sum + (i.communicationPerformance || 3), 0) /
          interviews.length) *
          20
      )
    : null;
  const communicationReadiness =
    commSkillScore !== null && ivCommAvg !== null
      ? Math.round((commSkillScore + ivCommAvg) / 2)
      : commSkillScore ?? ivCommAvg ?? 0;

  let interviewReadiness = 0;
  if (interviews.length > 0) {
    const passed = interviews.filter((i) => i.result === 'PASSED').length;
    const completed = interviews.filter((i) => i.result === 'PASSED' || i.result === 'FAILED').length;
    const passRate = completed > 0 ? Math.round((passed / completed) * 100) : 60;
    const avgConf = Math.round(
      (interviews.reduce((sum, i) => sum + (i.confidenceLevel || 3), 0) / interviews.length) * 20
    );
    interviewReadiness = Math.round(passRate * 0.6 + avgConf * 0.4);
  } else {
    interviewReadiness = Math.round((codingReadiness + communicationReadiness) / 2);
  }

  const overallScore = Math.round(
    technicalReadiness * 0.25 +
      codingReadiness * 0.25 +
      aptitudeReadiness * 0.15 +
      communicationReadiness * 0.15 +
      interviewReadiness * 0.2
  );

  // Progress over last 4 weeks from preparation logs
  const progressOverTime = [];
  const now = Date.now();
  for (let w = 3; w >= 0; w -= 1) {
    const weekStart = new Date(now - (w + 1) * 7 * 86400000);
    const weekEnd = new Date(now - w * 7 * 86400000);
    const weekLogs = logs.filter((l) => {
      const d = new Date(l.date);
      return d >= weekStart && d <= weekEnd;
    });
    const hours = Number(
      (weekLogs.reduce((sum, l) => sum + (l.durationMinutes || 0), 0) / 60).toFixed(1)
    );
    const avgAfter = weekLogs.filter((l) => l.preparationPercentageAfter !== null).length
      ? Math.round(
          weekLogs
            .filter((l) => l.preparationPercentageAfter !== null)
            .reduce((sum, l) => sum + l.preparationPercentageAfter, 0) /
            weekLogs.filter((l) => l.preparationPercentageAfter !== null).length
        )
      : null;

    progressOverTime.push({
      label: w === 0 ? 'This week' : `${w}w ago`,
      studyHours: hours,
      avgSkillPrep: avgAfter,
    });
  }

  const weaknessReport = analyzeWeaknesses({ skills, logs, interviews });
  const recommendations = [];

  for (const w of weaknessReport.topWeaknesses.slice(0, 3)) {
    if (w.reasons.length) {
      recommendations.push(`${w.name}: ${w.reasons[0]}.`);
    }
  }
  if (aptitudeReadiness < 40) {
    recommendations.push('Aptitude readiness is under 40% — schedule short timed Quantitative & Logical drills.');
  }
  if (weaknessReport.studyConsistency.inconsistentHabits) {
    recommendations.push(
      `Only ${weaknessReport.studyConsistency.activeStudyDaysLast7} active study day(s) in the last week — aim for 4+ focused sessions.`
    );
  }
  if (!recommendations.length) {
    recommendations.push('Maintain your current cadence and log mock/real interviews to refine interview readiness.');
  }

  const latestTimestamps = [
    ...practicedSkills.map((s) => new Date(s.updatedAt).getTime()),
    ...logs.map((l) => new Date(l.date).getTime()),
    ...interviews.map((i) => new Date(i.updatedAt).getTime()),
  ].filter(Boolean);

  return {
    sufficientData: true,
    overallScore,
    dimensions: {
      technicalReadiness,
      codingReadiness,
      aptitudeReadiness,
      communicationReadiness,
      interviewReadiness,
    },
    skillScores: practicedSkills
      .map((s) => ({
        id: s._id,
        name: s.name,
        category: s.category,
        score: scoreSkill(s),
        preparationPercentage: s.preparationPercentage,
        confidenceScore: s.confidenceScore,
        accuracy: s.accuracy,
      }))
      .sort((a, b) => a.score - b.score),
    progressOverTime,
    recommendations,
    lastUpdatedAt: latestTimestamps.length ? new Date(Math.max(...latestTimestamps)).toISOString() : new Date().toISOString(),
    methodology,
  };
}
