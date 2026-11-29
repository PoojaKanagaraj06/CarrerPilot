import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, MessageSquareText, Plus, Sparkles, Trash2 } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

export default function InterviewJournalPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [resultFilter, setResultFilter] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [aiAnalysisMap, setAiAnalysisMap] = useState({});

  const [form, setForm] = useState({
    applicationId: '',
    interviewRound: 'Technical Round 1',
    interviewDate: new Date().toISOString().slice(0, 10),
    interviewDifficulty: 'MEDIUM',
    result: 'PENDING',
    technicalTopicsText: '',
    questionsAskedText: '',
    correctText: '',
    incorrectText: '',
    codingQuestionsText: '',
    communicationPerformance: 3,
    confidenceLevel: 3,
    personalReflections: '',
  });

  const interviewsQuery = useQuery({
    queryKey: ['interviews', search, resultFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (resultFilter) params.set('result', resultFilter);
      const res = await api.get(`/interviews?${params.toString()}`);
      return res.data.data;
    },
  });

  const appsQuery = useQuery({
    queryKey: ['applications'],
    queryFn: async () => (await api.get('/applications')).data.data.applications,
  });

  const createMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/interviews', payload)).data,
    onSuccess: () => {
      toast.success('Interview recorded');
      setAddOpen(false);
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
    },
    onError: (err) => toast.error('Failed to record interview', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => (await api.delete(`/interviews/${id}`)).data,
    onSuccess: () => {
      toast.info('Interview removed');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
    },
  });

  const analyzeMutation = useMutation({
    mutationFn: async (interviewId) =>
      (await api.post('/ai/interview-feedback', { interviewId })).data.data,
    onSuccess: (data, interviewId) => {
      toast.success('Analysis ready', `Engine: ${data.analysis.source}`);
      setAiAnalysisMap((prev) => ({ ...prev, [interviewId]: data.analysis }));
    },
    onError: (err) => toast.error('Analysis failed', err.message),
  });

  const splitLines = (text) =>
    text
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleCreate = (e) => {
    e.preventDefault();
    createMutation.mutate({
      applicationId: form.applicationId,
      interviewRound: form.interviewRound,
      interviewDate: form.interviewDate,
      interviewDifficulty: form.interviewDifficulty,
      result: form.result,
      technicalTopics: form.technicalTopicsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      questionsAsked: splitLines(form.questionsAskedText),
      questionsAnsweredCorrectly: splitLines(form.correctText),
      questionsAnsweredIncorrectly: splitLines(form.incorrectText),
      codingQuestions: splitLines(form.codingQuestionsText),
      communicationPerformance: Number(form.communicationPerformance),
      confidenceLevel: Number(form.confidenceLevel),
      personalReflections: form.personalReflections,
    });
  };

  const interviews = interviewsQuery.data?.interviews || [];
  const repeatedWeaknesses = interviewsQuery.data?.repeatedWeaknesses || [];
  const applications = appsQuery.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Interview Journal</h1>
          <p className="text-xs text-slate-500">
            Log questions asked per application, track communication &amp; confidence, and detect repeated topic weaknesses.
          </p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Record Interview
        </Button>
      </div>

      {repeatedWeaknesses.length > 0 ? (
        <Card className="border-amber-200 bg-amber-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Repeated Interview Weakness Signals
            </CardTitle>
            <CardDescription>
              Topics appearing in interviews with missed questions or failed rounds
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {repeatedWeaknesses.map((w) => (
              <Badge key={w.topic} tone="amber">
                {w.topic} ({w.failureCount} issue{w.failureCount > 1 ? 's' : ''} across {w.totalAppearances} interview{w.totalAppearances > 1 ? 's' : ''})
              </Badge>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            placeholder="Search company, topic, or question text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={resultFilter} onChange={(e) => setResultFilter(e.target.value)}>
          <option value="">All results</option>
          <option value="PENDING">Pending</option>
          <option value="PASSED">Passed</option>
          <option value="FAILED">Failed</option>
          <option value="ON_HOLD">On Hold</option>
        </Select>
      </div>

      {interviewsQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !interviews.length ? (
        <EmptyState
          icon={MessageSquareText}
          title="No interview entries recorded"
          description="Every interview entry links to one of your tracked job applications."
          action={
            <Button size="sm" onClick={() => setAddOpen(true)}>
              Record your first interview
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {interviews.map((iv) => {
            const analysis = aiAnalysisMap[iv._id];
            return (
              <Card key={iv._id}>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            iv.result === 'PASSED'
                              ? 'green'
                              : iv.result === 'FAILED'
                              ? 'red'
                              : 'indigo'
                          }
                        >
                          {iv.result}
                        </Badge>
                        <Badge tone="slate">{iv.interviewDifficulty}</Badge>
                        <span className="text-xs text-slate-400">
                          {new Date(iv.interviewDate).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">
                        {iv.company} — {iv.role}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Round: {iv.interviewRound} &bull; Comm: {iv.communicationPerformance}/5 &bull; Confidence: {iv.confidenceLevel}/5
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => analyzeMutation.mutate(iv._id)}
                        loading={analyzeMutation.isPending}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                        Analyze Feedback
                      </Button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(iv)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {iv.technicalTopics?.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {iv.technicalTopics.map((t) => (
                        <Badge key={t} tone="indigo">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  <div className="grid gap-3 md:grid-cols-2 text-xs">
                    {iv.questionsAnsweredCorrectly?.length ? (
                      <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3">
                        <p className="font-semibold text-emerald-900">Answered Well</p>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5 text-emerald-800">
                          {iv.questionsAnsweredCorrectly.map((q, idx) => (
                            <li key={idx}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {iv.questionsAnsweredIncorrectly?.length ? (
                      <div className="rounded-lg border border-red-100 bg-red-50/40 p-3">
                        <p className="font-semibold text-red-900">Struggled / Missed</p>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5 text-red-800">
                          {iv.questionsAnsweredIncorrectly.map((q, idx) => (
                            <li key={idx}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>

                  {iv.personalReflections ? (
                    <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                      <span className="font-semibold">Reflection:</span> {iv.personalReflections}
                    </p>
                  ) : null}

                  {analysis ? (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-indigo-950">AI Feedback Analysis</span>
                        <Badge tone="indigo">{analysis.source}</Badge>
                      </div>
                      <p className="text-slate-700">{analysis.actionSummary}</p>
                      <ul className="list-disc pl-4 space-y-1 text-slate-600">
                        {analysis.recommendations.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Record Interview Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Record Interview Entry"
        description="Associate this interview with one of your tracked job applications."
        maxWidth="max-w-2xl"
      >
        {!applications.length ? (
          <p className="text-xs text-slate-600">
            Please add an application in your Application Tracker first before recording an interview.
          </p>
        ) : (
          <form onSubmit={handleCreate} className="space-y-3">
            <Select
              label="Associated Job Application"
              required
              value={form.applicationId}
              onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
            >
              <option value="">Select application...</option>
              {applications.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.company} — {a.role} ({a.status})
                </option>
              ))}
            </Select>
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                label="Round"
                required
                value={form.interviewRound}
                onChange={(e) => setForm({ ...form, interviewRound: e.target.value })}
              />
              <Input
                label="Date"
                type="date"
                required
                value={form.interviewDate}
                onChange={(e) => setForm({ ...form, interviewDate: e.target.value })}
              />
              <Select
                label="Result"
                value={form.result}
                onChange={(e) => setForm({ ...form, result: e.target.value })}
              >
                <option value="PENDING">Pending</option>
                <option value="PASSED">Passed</option>
                <option value="FAILED">Failed</option>
                <option value="ON_HOLD">On Hold</option>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                label="Difficulty"
                value={form.interviewDifficulty}
                onChange={(e) => setForm({ ...form, interviewDifficulty: e.target.value })}
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </Select>
              <Input
                label="Communication (1–5)"
                type="number"
                min="1"
                max="5"
                value={form.communicationPerformance}
                onChange={(e) =>
                  setForm({ ...form, communicationPerformance: e.target.value })
                }
              />
              <Input
                label="Confidence (1–5)"
                type="number"
                min="1"
                max="5"
                value={form.confidenceLevel}
                onChange={(e) => setForm({ ...form, confidenceLevel: e.target.value })}
              />
            </div>
            <Input
              label="Technical topics covered (comma-separated)"
              placeholder="SQL, Joins, Node.js, Trees"
              value={form.technicalTopicsText}
              onChange={(e) => setForm({ ...form, technicalTopicsText: e.target.value })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Textarea
                label="Questions answered well (one per line)"
                rows={2}
                value={form.correctText}
                onChange={(e) => setForm({ ...form, correctText: e.target.value })}
              />
              <Textarea
                label="Questions struggled / missed (one per line)"
                rows={2}
                value={form.incorrectText}
                onChange={(e) => setForm({ ...form, incorrectText: e.target.value })}
              />
            </div>
            <Textarea
              label="Personal reflections"
              rows={2}
              value={form.personalReflections}
              onChange={(e) => setForm({ ...form, personalReflections: e.target.value })}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={createMutation.isPending}>
                Save Interview
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        loading={deleteMutation.isPending}
        title="Delete interview entry?"
        message={`Remove ${deleteTarget?.company} (${deleteTarget?.interviewRound}) from your journal?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
