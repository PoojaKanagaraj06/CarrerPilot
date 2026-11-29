import { z } from 'zod';
import env from '../config/env.js';
import { analyzeWeaknesses } from './intelligenceEngine.js';

const studyPlanOutputSchema = z.object({
  title: z.string().min(3),
  evidenceSummary: z.string().min(5),
  focusTopics: z.array(z.string()).min(1),
  dailyTasks: z
    .array(
      z.object({
        day: z.string(),
        topic: z.string(),
        task: z.string(),
        durationMinutes: z.number().min(10).max(240),
      })
    )
    .min(1),
  practiceQuestions: z
    .array(
      z.object({
        topic: z.string(),
        question: z.string(),
        difficulty: z.string(),
      })
    )
    .min(1),
});

const interviewAnalysisOutputSchema = z.object({
  detectedTopics: z.array(z.string()),
  repeatedWeaknesses: z.array(z.string()),
  strengths: z.array(z.string()),
  recommendations: z.array(z.string()).min(1),
  actionSummary: z.string(),
});

const mockQuestionsOutputSchema = z.object({
  targetRole: z.string(),
  questions: z
    .array(
      z.object({
        topic: z.string(),
        difficulty: z.string(),
        question: z.string(),
        whatGoodLooksLike: z.string(),
      })
    )
    .min(1),
});

const resumeCompareOutputSchema = z.object({
  matchedKeywords: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  alignmentSummary: z.string(),
  suggestions: z.array(z.string()).min(1),
});

async function callGeminiJson(promptText, zodSchema) {
  if (!env.geminiApiKey) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      env.geminiApiKey
    )}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3,
        },
      }),
    });

    if (!response.ok) return null;
    const body = await response.json();
    const rawText = body?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText);
    const validated = zodSchema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function buildDailyRecommendation({ skills = [], logs = [], interviews = [] }) {
  const analysis = analyzeWeaknesses({ skills, logs, interviews });

  // Priority 1: Confidence lags preparation (e.g. SQL / Joins)
  const confidenceLag = analysis.topWeaknesses.find(
    (w) => w.preparationPercentage >= 35 && w.confidenceScore * 20 <= w.preparationPercentage - 15
  );
  if (confidenceLag) {
    return {
      source: 'RULE_BASED',
      headline: `Your ${confidenceLag.name} confidence (${confidenceLag.confidenceScore}/5) is lower than your preparation level (${confidenceLag.preparationPercentage}%).`,
      actionText: `Practice ${confidenceLag.name} timed problems today to close the confidence gap.`,
      focusTopic: confidenceLag.name,
      evidence: confidenceLag.reasons,
    };
  }

  // Priority 2: Repeated interview weakness
  if (analysis.repeatedInterviewWeaknesses.length > 0) {
    const topIv = analysis.repeatedInterviewWeaknesses[0];
    return {
      source: 'RULE_BASED',
      headline: `${topIv.topic} appeared in ${topIv.failureCount} challenging interview record(s).`,
      actionText: `Review core ${topIv.topic} concepts and re-attempt missed interview questions today.`,
      focusTopic: topIv.topic,
      evidence: [`Appeared in ${topIv.mentions} interview(s) with recorded mistakes.`],
    };
  }

  // Priority 3: Top weakness or starter guidance
  if (analysis.topWeaknesses.length > 0) {
    const top = analysis.topWeaknesses[0];
    return {
      source: 'RULE_BASED',
      headline: `Focus area detected: ${top.name}`,
      actionText: top.reasons[0] || `Spend 30 minutes strengthening ${top.name}.`,
      focusTopic: top.name,
      evidence: top.reasons,
    };
  }

  return {
    source: 'RULE_BASED',
    headline: 'Start tracking your preparation to unlock personalized daily guidance.',
    actionText: 'Update 3 skills in the Preparation Tracker or log your first study session today.',
    focusTopic: 'Onboarding',
    evidence: ['No practice logs recorded yet.'],
  };
}

export async function generateStudyPlan({ targetRole = 'Software Developer', skills = [], logs = [], interviews = [] }) {
  const weakness = analyzeWeaknesses({ skills, logs, interviews });
  const focusTopics = weakness.topWeaknesses.slice(0, 4).map((w) => w.name);
  const safeTopics = focusTopics.length ? focusTopics : ['SQL', 'Arrays', 'JavaScript', 'OOP'];

  // Anonymized payload — never send PII
  const anonymizedContext = {
    targetRole,
    weakSkills: weakness.topWeaknesses.slice(0, 5).map((w) => ({
      name: w.name,
      prep: w.preparationPercentage,
      confidence: w.confidenceScore,
      accuracy: w.accuracy,
      reasons: w.reasons,
    })),
    repeatedInterviewWeaknesses: weakness.repeatedInterviewWeaknesses.slice(0, 4),
  };

  const prompt = `You are CareerPilot's study planner. Given this anonymized skill and interview weakness summary (JSON): ${JSON.stringify(
    anonymizedContext
  )}. Return strictly valid JSON matching: { "title": string, "evidenceSummary": string, "focusTopics": string[], "dailyTasks": [{ "day": string, "topic": string, "task": string, "durationMinutes": number }], "practiceQuestions": [{ "topic": string, "question": string, "difficulty": "Easy"|"Medium"|"Hard" }] }. Never guarantee job placement.`;

  const aiResult = await callGeminiJson(prompt, studyPlanOutputSchema);
  if (aiResult) {
    return { ...aiResult, source: 'GEMINI_AI' };
  }

  // Deterministic rule-based fallback
  const dailyTasks = safeTopics.map((topic, idx) => ({
    day: `Day ${idx + 1}`,
    topic,
    task: `Review core patterns in ${topic}, solve 5 targeted exercises, and record updated confidence & accuracy.`,
    durationMinutes: 45,
  }));

  const practiceQuestions = safeTopics.map((topic) => ({
    topic,
    difficulty: 'Medium',
    question:
      topic.toLowerCase().includes('join') || topic.toLowerCase() === 'sql'
        ? 'Write a SQL query using INNER JOIN and LEFT JOIN to find departments with zero active candidates.'
        : `Explain a common edge case or performance pitfall in ${topic} and walk through an example.`,
  }));

  return {
    source: 'RULE_BASED',
    title: `Targeted 4-Day Improvement Plan for ${targetRole}`,
    evidenceSummary: weakness.topWeaknesses.length
      ? `Prioritized from ${weakness.topWeaknesses.length} tracked skill(s) and ${interviews.length} interview record(s).`
      : 'Starter foundational plan generated while practice history builds up.',
    focusTopics: safeTopics,
    dailyTasks,
    practiceQuestions,
  };
}

export async function analyzeInterviewRecord({ interview, allInterviews = [] }) {
  const repeated = new Map();
  for (const iv of allInterviews) {
    const failed = iv.result === 'FAILED' || (iv.questionsAnsweredIncorrectly || []).length > 0;
    if (!failed) continue;
    for (const t of iv.technicalTopics || []) {
      const key = t.trim();
      if (key) repeated.set(key, (repeated.get(key) || 0) + 1);
    }
  }

  const repeatedWeaknesses = Array.from(repeated.entries())
    .filter(([, count]) => count >= 2)
    .map(([topic, count]) => `${topic} (${count} interviews)`);

  const anonymized = {
    round: interview.interviewRound,
    difficulty: interview.interviewDifficulty,
    result: interview.result,
    topics: interview.technicalTopics,
    correctCount: (interview.questionsAnsweredCorrectly || []).length,
    incorrectQuestions: interview.questionsAnsweredIncorrectly || [],
    communicationPerformance: interview.communicationPerformance,
    confidenceLevel: interview.confidenceLevel,
    repeatedWeaknesses,
  };

  const prompt = `Analyze this anonymized interview performance record: ${JSON.stringify(
    anonymized
  )}. Return strictly valid JSON: { "detectedTopics": string[], "repeatedWeaknesses": string[], "strengths": string[], "recommendations": string[], "actionSummary": string }. Never guarantee selection.`;

  const aiResult = await callGeminiJson(prompt, interviewAnalysisOutputSchema);
  if (aiResult) {
    return { ...aiResult, source: 'GEMINI_AI' };
  }

  const strengths = [];
  if ((interview.questionsAnsweredCorrectly || []).length > 0) {
    strengths.push(`Answered ${interview.questionsAnsweredCorrectly.length} question(s) accurately.`);
  }
  if (interview.communicationPerformance >= 4) {
    strengths.push(`Strong communication rating (${interview.communicationPerformance}/5).`);
  }
  if (!strengths.length) {
    strengths.push('Completed interview documentation for continuous feedback tracking.');
  }

  const recommendations = [];
  if ((interview.questionsAnsweredIncorrectly || []).length > 0) {
    recommendations.push(
      `Revisit missed questions: ${interview.questionsAnsweredIncorrectly.slice(0, 2).join('; ')}`
    );
  }
  if (repeatedWeaknesses.length > 0) {
    recommendations.push(`Repeated gap across rounds: ${repeatedWeaknesses.join(', ')}.`);
  }
  if (interview.confidenceLevel <= 2) {
    recommendations.push('Run 2 timed mock explanations to build confidence under interview pacing.');
  }
  if (!recommendations.length) {
    recommendations.push('Log follow-up practice sessions for each technical topic covered in this round.');
  }

  return {
    source: 'RULE_BASED',
    detectedTopics: interview.technicalTopics || [],
    repeatedWeaknesses,
    strengths,
    recommendations,
    actionSummary: recommendations[0],
  };
}

export async function generateSkillGapExplanation({ skill, interviews = [] }) {
  const relatedFailures = interviews.filter((iv) =>
    (iv.technicalTopics || []).some((t) => t.toLowerCase() === skill.name.toLowerCase()) &&
    (iv.result === 'FAILED' || (iv.questionsAnsweredIncorrectly || []).length > 0)
  );

  const evidence = [];
  if (skill.preparationPercentage >= 35 && skill.confidenceScore <= 2) {
    evidence.push(
      `Preparation is ${skill.preparationPercentage}% while confidence is ${skill.confidenceScore}/5.`
    );
  }
  if (skill.questionsAttempted > 0) {
    evidence.push(`Practice accuracy is ${skill.accuracy}% across ${skill.questionsAttempted} questions.`);
  }
  if (relatedFailures.length > 0) {
    evidence.push(`Struggled on ${skill.name} in ${relatedFailures.length} interview record(s).`);
  }
  if (!evidence.length) {
    evidence.push('Limited recorded practice history for this skill so far.');
  }

  return {
    source: 'RULE_BASED',
    skillName: skill.name,
    evidence,
    recommendedActions: [
      `Complete 10 focused practice questions on ${skill.name} without notes.`,
      `Summarize key edge cases of ${skill.name} in your own words to improve recall confidence.`,
    ],
  };
}

export async function generateMockQuestions({ targetRole = 'Software Developer', topics = [] }) {
  const safeTopics = topics.length ? topics : ['SQL Joins', 'Arrays', 'REST APIs'];

  const prompt = `Generate 4 realistic technical interview questions for a ${targetRole} candidate focusing on ${safeTopics.join(
    ', '
  )}. Return strictly valid JSON: { "targetRole": string, "questions": [{ "topic": string, "difficulty": "Easy"|"Medium"|"Hard", "question": string, "whatGoodLooksLike": string }] }.`;

  const aiResult = await callGeminiJson(prompt, mockQuestionsOutputSchema);
  if (aiResult) {
    return { ...aiResult, source: 'GEMINI_AI' };
  }

  return {
    source: 'RULE_BASED',
    targetRole,
    questions: safeTopics.slice(0, 4).map((topic, idx) => ({
      topic,
      difficulty: idx % 2 === 0 ? 'Medium' : 'Easy',
      question: `Walk through how you would debug or optimize a real-world ${topic} scenario for a ${targetRole} system.`,
      whatGoodLooksLike:
        'States clear assumptions, covers time/space or query complexity, and handles boundary cases cleanly.',
    })),
  };
}

export async function compareResumeAndJobDescription({ resumeSummaryText, jobDescription, skills = [] }) {
  const prompt = `Compare this anonymized candidate technical summary with the job description. Candidate summary: "${resumeSummaryText.slice(
    0,
    1200
  )}". Tracked skills: ${skills
    .filter((s) => s.preparationPercentage >= 40)
    .map((s) => s.name)
    .slice(0, 20)
    .join(', ')}. Job description: "${jobDescription.slice(
    0,
    1500
  )}". Return strictly valid JSON: { "matchedKeywords": string[], "missingKeywords": string[], "alignmentSummary": string, "suggestions": string[] }. Never claim guaranteed hiring.`;

  const aiResult = await callGeminiJson(prompt, resumeCompareOutputSchema);
  if (aiResult) {
    return { ...aiResult, source: 'GEMINI_AI' };
  }

  // Deterministic keyword extraction fallback
  const jdLower = jobDescription.toLowerCase();
  const resumeLower = `${resumeSummaryText} ${skills
    .filter((s) => s.preparationPercentage >= 30)
    .map((s) => s.name)
    .join(' ')}`.toLowerCase();

  const knownKeywords = Array.from(
    new Set([
      ...skills.map((s) => s.name),
      'REST',
      'TypeScript',
      'System Design',
      'Microservices',
      'Git',
      'Testing',
      'Linux',
    ])
  );

  const jdKeywords = knownKeywords.filter((kw) => jdLower.includes(kw.toLowerCase()));
  const matchedKeywords = jdKeywords.filter((kw) => resumeLower.includes(kw.toLowerCase()));
  const missingKeywords = jdKeywords.filter((kw) => !resumeLower.includes(kw.toLowerCase()));

  return {
    source: 'RULE_BASED',
    matchedKeywords,
    missingKeywords,
    alignmentSummary: jdKeywords.length
      ? `Matched ${matchedKeywords.length} of ${jdKeywords.length} detected technical keywords from the job description.`
      : 'Provide more specific technical stack keywords in the job description for detailed matching.',
    suggestions: missingKeywords.length
      ? [
          `Add concrete project evidence or practice hours for: ${missingKeywords.slice(0, 5).join(', ')}.`,
          'Quantify impact in your resume bullets (latency, scale, test coverage).',
        ]
      : ['Your tracked technical keywords align well with the listed stack; tailor project bullets to match role outcomes.'],
  };
}
