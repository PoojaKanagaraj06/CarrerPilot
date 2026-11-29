import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Brain, CheckSquare, FileSearch, HelpCircle, Info, Sparkles, Square } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input, Textarea } from '../../components/ui/Input';
import { Skeleton } from '../../components/ui/Feedback';

export default function AiIntelligencePage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [targetRole, setTargetRole] = useState('Software Developer');
  const [mockTopics, setMockTopics] = useState('SQL Joins, Node.js, Arrays');
  const [mockQuestions, setMockQuestions] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [jdText, setJdText] = useState('');
  const [jdComparison, setJdComparison] = useState(null);

  const readinessQuery = useQuery({
    queryKey: ['readinessAnalytics'],
    queryFn: async () => (await api.get('/analytics/readiness')).data.data,
  });

  const plansQuery = useQuery({
    queryKey: ['studyPlans'],
    queryFn: async () => (await api.get('/ai/study-plans')).data.data.plans,
  });

  const generatePlanMutation = useMutation({
    mutationFn: async () => (await api.post('/ai/study-plan', { targetRole })).data.data.plan,
    onSuccess: (plan) => {
      toast.success('Study plan generated', `Engine: ${plan.source}`);
      queryClient.invalidateQueries({ queryKey: ['studyPlans'] });
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
    },
    onError: (err) => toast.error('Could not generate study plan', err.message),
  });

  const toggleTaskMutation = useMutation({
    mutationFn: async ({ planId, taskId }) =>
      (await api.patch(`/ai/study-plans/${planId}/tasks/${taskId}/toggle`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['studyPlans'] }),
  });

  const mockMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/ai/mock-questions', {
          targetRole,
          topics: mockTopics
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        })
      ).data.data,
    onSuccess: (data) => setMockQuestions(data),
    onError: (err) => toast.error('Failed to generate questions', err.message),
  });

  const compareMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post('/ai/resume-jd-compare', {
          resumeSummaryText: resumeText,
          jobDescription: jdText,
        })
      ).data.data.comparison,
    onSuccess: (data) => setJdComparison(data),
    onError: (err) => toast.error('Comparison failed', err.message),
  });

  if (readinessQuery.isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  const { readiness, weaknessAnalysis } = readinessQuery.data || {};
  const plans = plansQuery.data || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Career Intelligence &amp; Placement Readiness
        </h1>
        <p className="text-xs text-slate-500">
          Hybrid analytics combining explainable rule-based scoring with Google Gemini AI (automatic rule-based fallback when API key is not configured).
        </p>
      </div>

      {/* Placement Readiness Section */}
      {!readiness?.sufficientData ? (
        <Card className="border-indigo-200 bg-indigo-50/40">
          <CardContent className="flex items-start gap-3 p-6">
            <Info className="mt-0.5 h-5 w-5 text-indigo-600 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Insufficient Evidence for Readiness Score
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                CareerPilot does not display arbitrary readiness percentages without recorded evidence. {readiness?.methodology?.minimumRequirement}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Overall Placement Readiness</CardTitle>
                <Badge tone="indigo">{readiness.overallScore}%</Badge>
              </div>
              <CardDescription>
                Updated {new Date(readiness.lastUpdatedAt).toLocaleDateString()}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                ['Technical Readiness', readiness.dimensions.technicalReadiness],
                ['Coding Readiness', readiness.dimensions.codingReadiness],
                ['Aptitude Readiness', readiness.dimensions.aptitudeReadiness],
                ['Communication Readiness', readiness.dimensions.communicationReadiness],
                ['Interview Readiness', readiness.dimensions.interviewReadiness],
              ].map(([label, score]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{label}</span>
                    <span className="font-semibold text-slate-900">{score}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              ))}
              <div className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500">
                <strong>Methodology:</strong> {readiness.methodology.formulaSummary}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Progress &amp; Weakness Evidence</CardTitle>
              <CardDescription>4-week study cadence and rule-based improvement priorities</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={readiness.progressOverTime || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="studyHours"
                      name="Study Hours"
                      stroke="#4F46E5"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-800">Top Rule-Based Weaknesses</p>
                {weaknessAnalysis?.topWeaknesses?.length ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {weaknessAnalysis.topWeaknesses.slice(0, 4).map((w) => (
                      <div
                        key={w.skillId}
                        className="rounded-lg border border-slate-200/80 bg-slate-50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">{w.name}</span>
                          <Badge tone={w.weaknessScore >= 50 ? 'red' : 'amber'}>
                            Risk {w.weaknessScore}
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600">
                          {w.reasons[0] || `Prep ${w.preparationPercentage}% • Conf ${w.confidenceScore}/5`}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No weak skills flagged.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Study Plan Generator */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-indigo-600" />
              Personalized Study Plan Generator
            </CardTitle>
            <CardDescription>
              Prioritizes your weakest skills and repeated interview topics
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Input
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Target role"
              className="w-48"
            />
            <Button onClick={() => generatePlanMutation.mutate()} loading={generatePlanMutation.isPending}>
              <Sparkles className="h-4 w-4" />
              Generate Plan
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {plans.length ? (
            <div className="space-y-4">
              {plans.slice(0, 1).map((plan) => (
                <div key={plan._id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">{plan.title}</h4>
                      <p className="text-xs text-slate-500">{plan.evidenceSummary}</p>
                    </div>
                    <Badge tone="indigo">{plan.source}</Badge>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {plan.dailyTasks.map((t) => (
                      <button
                        key={t._id}
                        type="button"
                        onClick={() =>
                          toggleTaskMutation.mutate({ planId: plan._id, taskId: t._id })
                        }
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition-colors ${
                          t.completed
                            ? 'border-emerald-200 bg-emerald-50/50 text-slate-500 line-through'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        {t.completed ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">
                            {t.day}: {t.topic} ({t.durationMinutes}m)
                          </p>
                          <p className="mt-0.5 text-slate-600">{t.task}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Click &ldquo;Generate Plan&rdquo; to create an actionable study schedule.</p>
          )}
        </CardContent>
      </Card>

      {/* Mock Questions & Resume vs JD */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-indigo-600" />
              Mock Interview Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Topics (comma-separated)"
                  value={mockTopics}
                  onChange={(e) => setMockTopics(e.target.value)}
                />
              </div>
              <Button variant="secondary" onClick={() => mockMutation.mutate()} loading={mockMutation.isPending}>
                Generate
              </Button>
            </div>
            {mockQuestions ? (
              <div className="space-y-2.5">
                <Badge tone="indigo">{mockQuestions.source}</Badge>
                {mockQuestions.questions.map((q, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                    <p className="font-semibold text-slate-900">
                      [{q.topic} &bull; {q.difficulty}] {q.question}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Expected: {q.whatGoodLooksLike}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSearch className="h-4 w-4 text-indigo-600" />
              Resume &amp; Job Description Matcher
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              label="Resume highlights / skills summary"
              rows={2}
              placeholder="Built Node.js REST APIs, React dashboards, MongoDB schemas..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
            />
            <Textarea
              label="Target job description"
              rows={3}
              placeholder="Paste job description requirements here..."
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
            />
            <Button
              variant="secondary"
              onClick={() => compareMutation.mutate()}
              loading={compareMutation.isPending}
              disabled={!jdText.trim()}
            >
              Compare Alignment
            </Button>
            {jdComparison ? (
              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="font-semibold text-slate-900">{jdComparison.alignmentSummary}</p>
                <div className="flex flex-wrap gap-1.5">
                  {jdComparison.matchedKeywords.map((k) => (
                    <Badge key={k} tone="green">
                      Matched: {k}
                    </Badge>
                  ))}
                  {jdComparison.missingKeywords.map((k) => (
                    <Badge key={k} tone="red">
                      Missing: {k}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
