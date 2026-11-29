import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Clock, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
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
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Feedback';

const CATEGORIES = [
  'PROGRAMMING',
  'DATA_STRUCTURES_AND_ALGORITHMS',
  'DATABASE',
  'CORE_COMPUTER_SCIENCE',
  'DEVELOPMENT',
  'CLOUD_AND_DEVOPS',
  'APTITUDE',
  'COMMUNICATION',
  'CUSTOM',
];

export default function PreparationTrackerPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [customModal, setCustomModal] = useState(false);
  const [logModalSkill, setLogModalSkill] = useState(null);

  const [customForm, setCustomForm] = useState({
    name: '',
    category: 'CUSTOM',
    preparationPercentage: 0,
    confidenceScore: 1,
  });

  const [logForm, setLogForm] = useState({
    durationMinutes: 45,
    questionsAttempted: 10,
    correctAnswers: 7,
    problemsSolved: 3,
    preparationPercentageAfter: '',
    confidenceScoreAfter: '',
    notes: '',
  });

  const skillsQuery = useQuery({
    queryKey: ['skills'],
    queryFn: async () => (await api.get('/skills')).data.data.skills,
  });

  const analyticsQuery = useQuery({
    queryKey: ['prepAnalytics'],
    queryFn: async () => (await api.get('/preparation/analytics')).data.data,
  });

  const logsQuery = useQuery({
    queryKey: ['prepLogs'],
    queryFn: async () => (await api.get('/preparation/logs?limit=20')).data.data.logs,
  });

  const updateSkillMutation = useMutation({
    mutationFn: async ({ id, payload }) => (await api.patch(`/skills/${id}`, payload)).data,
    onSuccess: () => {
      toast.success('Skill metrics updated');
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      queryClient.invalidateQueries({ queryKey: ['prepAnalytics'] });
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
    },
    onError: (err) => toast.error('Update failed', err.message),
  });

  const addSkillMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/skills', payload)).data,
    onSuccess: () => {
      toast.success('Custom skill added');
      setCustomModal(false);
      setCustomForm({ name: '', category: 'CUSTOM', preparationPercentage: 0, confidenceScore: 1 });
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      queryClient.invalidateQueries({ queryKey: ['prepAnalytics'] });
    },
    onError: (err) => toast.error('Could not add skill', err.message),
  });

  const deleteCustomMutation = useMutation({
    mutationFn: async (id) => (await api.delete(`/skills/${id}`)).data,
    onSuccess: () => {
      toast.info('Custom skill removed');
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      queryClient.invalidateQueries({ queryKey: ['prepAnalytics'] });
    },
  });

  const logSessionMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/preparation/logs', payload)).data,
    onSuccess: () => {
      toast.success('Practice session logged');
      setLogModalSkill(null);
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      queryClient.invalidateQueries({ queryKey: ['prepAnalytics'] });
      queryClient.invalidateQueries({ queryKey: ['prepLogs'] });
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
    },
    onError: (err) => toast.error('Failed to log session', err.message),
  });

  const openLogModal = (skill) => {
    setLogModalSkill(skill);
    setLogForm({
      durationMinutes: 45,
      questionsAttempted: 10,
      correctAnswers: 7,
      problemsSolved: 3,
      preparationPercentageAfter: String(skill.preparationPercentage),
      confidenceScoreAfter: String(skill.confidenceScore),
      notes: '',
    });
  };

  if (skillsQuery.isLoading || analyticsQuery.isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  const skills = skillsQuery.data || [];
  const analytics = analyticsQuery.data || {};
  const logs = logsQuery.data || [];
  const visibleSkills =
    selectedCategory === 'ALL' ? skills : skills.filter((s) => s.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Skill Preparation Tracker</h1>
          <p className="text-xs text-slate-500">
            Track curriculum completion and confidence (1–5) independently across core placement domains.
          </p>
        </div>
        <Button size="sm" onClick={() => setCustomModal(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add Custom Skill
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Avg Preparation</p>
            <p className="mt-1 text-xl font-bold text-indigo-600">
              {analytics.summary?.overallPreparationAvg ?? 0}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Avg Confidence (1–5)</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {analytics.summary?.overallConfidenceAvg ?? 0} / 5
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Practice Hours</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {analytics.summary?.totalPracticeHours ?? 0}h
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Problems Solved</p>
            <p className="mt-1 text-xl font-bold text-emerald-600">
              {analytics.summary?.totalProblemsSolved ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Radar + Weekly Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Preparation vs Confidence Radar</CardTitle>
            <CardDescription>Confidence (1–5) scaled to 0–100 alongside Preparation %</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={analytics.categoryStats || []}>
                <PolarGrid />
                <PolarAngleAxis dataKey="label" tick={{ fontSize: 10 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar
                  name="Preparation %"
                  dataKey="avgPreparation"
                  stroke="#4F46E5"
                  fill="#4F46E5"
                  fillOpacity={0.3}
                />
                <Radar
                  name="Confidence (Scaled)"
                  dataKey="confidenceScaled"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.2}
                />
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly Study Activity</CardTitle>
            <CardDescription>Minutes practiced and problems solved over the last 7 days</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.weeklyChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="minutes" name="Minutes" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="problemsSolved" name="Problems" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Confidence Gaps */}
      {analytics.confidenceGaps?.length ? (
        <Card className="border-amber-200 bg-amber-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-950">
              <Sparkles className="h-4 w-4 text-amber-600" />
              Confidence vs Preparation Gaps Detected
            </CardTitle>
            <CardDescription>
              Topics where your confidence lags behind your recorded preparation percentage
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {analytics.confidenceGaps.map((g) => (
              <Badge key={g.skillId} tone="amber">
                {g.name}: Prep {g.preparationPercentage}% vs Conf {g.confidenceScore}/5
              </Badge>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {['ALL', ...CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* Skills Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {visibleSkills.map((skill) => (
          <Card key={skill._id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{skill.name}</h3>
                    {skill.isCustom ? <Badge tone="indigo">Custom</Badge> : null}
                  </div>
                  <p className="text-[11px] text-slate-500">{skill.category.replace(/_/g, ' ')}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => openLogModal(skill)}>
                    <Clock className="h-3.5 w-3.5" />
                    Log Session
                  </Button>
                  {skill.isCustom ? (
                    <button
                      type="button"
                      onClick={() => deleteCustomMutation.mutate(skill._id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete custom skill"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Independent Preparation % Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">Preparation Completion</span>
                  <span className="font-semibold text-indigo-600">{skill.preparationPercentage}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={skill.preparationPercentage}
                  onChange={(e) =>
                    updateSkillMutation.mutate({
                      id: skill._id,
                      payload: { preparationPercentage: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* Independent Confidence 1-5 */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">Confidence (Independent)</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        updateSkillMutation.mutate({
                          id: skill._id,
                          payload: { confidenceScore: lvl },
                        })
                      }
                      className={`h-7 w-7 rounded-md text-xs font-semibold transition-colors ${
                        skill.confidenceScore === lvl
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-[11px]">
                <div>
                  <p className="text-slate-400">Accuracy</p>
                  <p className="font-semibold text-slate-800">{skill.accuracy}%</p>
                </div>
                <div>
                  <p className="text-slate-400">Solved</p>
                  <p className="font-semibold text-slate-800">{skill.problemsSolved}</p>
                </div>
                <div>
                  <p className="text-slate-400">Practiced</p>
                  <p className="font-semibold text-slate-800">
                    {(skill.practiceDurationMinutes / 60).toFixed(1)}h
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Preparation History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Recent Preparation History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!logs.length ? (
            <p className="text-xs text-slate-500">No study sessions logged yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="pb-2 font-medium">Skill</th>
                    <th className="pb-2 font-medium">Duration</th>
                    <th className="pb-2 font-medium">Q&amp;A</th>
                    <th className="pb-2 font-medium">Problems</th>
                    <th className="pb-2 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((l) => (
                    <tr key={l._id}>
                      <td className="py-2.5 font-semibold text-slate-900">{l.skillName}</td>
                      <td className="py-2.5">{l.durationMinutes} min</td>
                      <td className="py-2.5">
                        {l.correctAnswers}/{l.questionsAttempted}
                      </td>
                      <td className="py-2.5">{l.problemsSolved}</td>
                      <td className="py-2.5 text-slate-500">
                        {new Date(l.date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Log Session Modal */}
      <Modal
        open={Boolean(logModalSkill)}
        onClose={() => setLogModalSkill(null)}
        title={logModalSkill ? `Log Practice: ${logModalSkill.name}` : ''}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            logSessionMutation.mutate({
              skillId: logModalSkill._id,
              durationMinutes: Number(logForm.durationMinutes),
              questionsAttempted: Number(logForm.questionsAttempted),
              correctAnswers: Number(logForm.correctAnswers),
              problemsSolved: Number(logForm.problemsSolved),
              preparationPercentageAfter:
                logForm.preparationPercentageAfter !== ''
                  ? Number(logForm.preparationPercentageAfter)
                  : null,
              confidenceScoreAfter:
                logForm.confidenceScoreAfter !== '' ? Number(logForm.confidenceScoreAfter) : null,
              notes: logForm.notes,
            });
          }}
          className="space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Duration (minutes)"
              type="number"
              min="1"
              required
              value={logForm.durationMinutes}
              onChange={(e) => setLogForm({ ...logForm, durationMinutes: e.target.value })}
            />
            <Input
              label="Problems solved"
              type="number"
              min="0"
              value={logForm.problemsSolved}
              onChange={(e) => setLogForm({ ...logForm, problemsSolved: e.target.value })}
            />
            <Input
              label="Questions attempted"
              type="number"
              min="0"
              value={logForm.questionsAttempted}
              onChange={(e) => setLogForm({ ...logForm, questionsAttempted: e.target.value })}
            />
            <Input
              label="Correct answers"
              type="number"
              min="0"
              value={logForm.correctAnswers}
              onChange={(e) => setLogForm({ ...logForm, correctAnswers: e.target.value })}
            />
            <Input
              label="Updated Prep % (0–100)"
              type="number"
              min="0"
              max="100"
              value={logForm.preparationPercentageAfter}
              onChange={(e) =>
                setLogForm({ ...logForm, preparationPercentageAfter: e.target.value })
              }
            />
            <Select
              label="Updated Confidence (1–5)"
              value={logForm.confidenceScoreAfter}
              onChange={(e) => setLogForm({ ...logForm, confidenceScoreAfter: e.target.value })}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </Select>
          </div>
          <Textarea
            label="Session notes"
            rows={2}
            value={logForm.notes}
            onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setLogModalSkill(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={logSessionMutation.isPending}>
              Save Session
            </Button>
          </div>
        </form>
      </Modal>

      {/* Custom Skill Modal */}
      <Modal
        open={customModal}
        onClose={() => setCustomModal(false)}
        title="Add Custom Skill"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addSkillMutation.mutate(customForm);
          }}
          className="space-y-3"
        >
          <Input
            label="Skill name"
            required
            placeholder="e.g. Redis, GraphQL, System Design"
            value={customForm.name}
            onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })}
          />
          <Select
            label="Category"
            value={customForm.category}
            onChange={(e) => setCustomForm({ ...customForm, category: e.target.value })}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.replace(/_/g, ' ')}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCustomModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={addSkillMutation.isPending}>
              Add Skill
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
