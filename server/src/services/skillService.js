import Skill, { DEFAULT_SKILL_CATALOG, SKILL_CATEGORIES } from '../models/Skill.js';

export async function ensureDefaultSkills(userId) {
  const existingCount = await Skill.countDocuments({ userId });
  if (existingCount > 0) {
    return;
  }

  const ops = DEFAULT_SKILL_CATALOG.map((item) => ({
    updateOne: {
      filter: { userId, category: item.category, name: item.name },
      update: {
        $setOnInsert: {
          userId,
          category: item.category,
          name: item.name,
          isCustom: false,
          preparationPercentage: 0,
          confidenceScore: 1,
        },
      },
      upsert: true,
    },
  }));

  await Skill.bulkWrite(ops, { ordered: false });
}

export function buildPreparationAnalytics(skills, logs) {
  const categoryStats = [];

  for (const category of SKILL_CATEGORIES) {
    const items = skills.filter((s) => s.category === category);
    if (!items.length) continue;

    const avgPrep = Math.round(
      items.reduce((sum, s) => sum + (s.preparationPercentage || 0), 0) / items.length
    );
    const avgConfidence = Number(
      (items.reduce((sum, s) => sum + (s.confidenceScore || 1), 0) / items.length).toFixed(2)
    );
    const totalAttempted = items.reduce((sum, s) => sum + (s.questionsAttempted || 0), 0);
    const totalCorrect = items.reduce((sum, s) => sum + (s.correctAnswers || 0), 0);
    const totalMinutes = items.reduce((sum, s) => sum + (s.practiceDurationMinutes || 0), 0);

    categoryStats.push({
      category,
      label: category.replace(/_/g, ' '),
      skillCount: items.length,
      avgPreparation: avgPrep,
      avgConfidence,
      confidenceScaled: Math.round(avgConfidence * 20),
      accuracy: totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0,
      practiceHours: Number((totalMinutes / 60).toFixed(1)),
    });
  }

  const totalMinutesAll = skills.reduce((sum, s) => sum + (s.practiceDurationMinutes || 0), 0);
  const totalProblemsSolved = skills.reduce((sum, s) => sum + (s.problemsSolved || 0), 0);
  const practicedSkills = skills.filter(
    (s) => s.preparationPercentage > 0 || s.questionsAttempted > 0 || s.practiceDurationMinutes > 0
  );

  // Weekly preparation hours across the last 7 days
  const weeklyChart = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);
    dayStart.setDate(dayStart.getDate() - i);

    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);

    const dayLogs = logs.filter((l) => {
      const d = new Date(l.date);
      return d >= dayStart && d <= dayEnd;
    });

    const minutes = dayLogs.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
    const problems = dayLogs.reduce((sum, l) => sum + (l.problemsSolved || 0), 0);

    weeklyChart.push({
      day: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
      date: dayStart.toISOString().slice(0, 10),
      minutes,
      hours: Number((minutes / 60).toFixed(2)),
      problemsSolved: problems,
    });
  }

  // Confidence vs preparation comparison gaps (independent metrics)
  const confidenceGaps = skills
    .filter((s) => s.preparationPercentage >= 35 && s.confidenceScore * 20 <= s.preparationPercentage - 15)
    .map((s) => ({
      skillId: s._id,
      name: s.name,
      category: s.category,
      preparationPercentage: s.preparationPercentage,
      confidenceScore: s.confidenceScore,
      gap: s.preparationPercentage - s.confidenceScore * 20,
    }))
    .sort((a, b) => b.gap - a.gap);

  return {
    summary: {
      totalSkills: skills.length,
      practicedSkillsCount: practicedSkills.length,
      totalPracticeHours: Number((totalMinutesAll / 60).toFixed(1)),
      totalProblemsSolved,
      overallPreparationAvg: skills.length
        ? Math.round(skills.reduce((sum, s) => sum + s.preparationPercentage, 0) / skills.length)
        : 0,
      overallConfidenceAvg: skills.length
        ? Number((skills.reduce((sum, s) => sum + s.confidenceScore, 0) / skills.length).toFixed(2))
        : 0,
    },
    categoryStats,
    weeklyChart,
    confidenceGaps,
  };
}
