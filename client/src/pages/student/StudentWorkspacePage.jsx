import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileWarning,
  Link2,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button, { LinkButton } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function StudentWorkspacePage() {
  const { user, institution, refreshMe } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [inviteCode, setInviteCode] = useState('');
  const [rollNumber, setRollNumber] = useState('');

  const profileQuery = useQuery({
    queryKey: ['studentProfile'],
    queryFn: async () => {
      const res = await api.get('/students/me/profile');
      return res.data.data;
    },
  });

  const dashboardQuery = useQuery({
    queryKey: ['studentDashboard'],
    queryFn: async () => {
      const res = await api.get('/analytics/student-dashboard');
      return res.data.data;
    },
  });

  const joinMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/students/me/join-institution', payload);
      return res.data.data;
    },
    onSuccess: async (resData) => {
      toast.success('Institution linked', `Joined ${resData.institution.name}`);
      setInviteCode('');
      setRollNumber('');
      await refreshMe();
      queryClient.invalidateQueries({ queryKey: ['studentProfile'] });
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
    },
    onError: (err) => toast.error('Unable to join institution', err.message),
  });

  const handleJoin = (e) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    joinMutation.mutate({ inviteCode: inviteCode.trim(), rollNumber: rollNumber.trim() });
  };

  if (profileQuery.isLoading || dashboardQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {[...Array(6)].map((_, idx) => (
            <Skeleton key={idx} className="h-24" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  const profile = profileQuery.data?.profile;
  const completeness = profileQuery.data?.completeness || { percentage: 0, missingFields: [] };
  const dash = dashboardQuery.data || {};
  const widgets = dash.widgets || {};
  const dailyRec = dash.dailyRecommendation;
  const firstName = user?.name?.split(' ')[0] || 'Student';

  const statCards = [
    {
      label: 'Readiness Score',
      value: widgets.readinessSufficientData ? `${widgets.readinessScore}%` : 'Needs Data',
      icon: Target,
      tone: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Total Applications',
      value: widgets.totalApplications ?? 0,
      icon: Briefcase,
      tone: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Active Applications',
      value: widgets.activeApplications ?? 0,
      icon: TrendingUp,
      tone: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Upcoming Interviews',
      value: widgets.upcomingInterviewsCount ?? 0,
      icon: CalendarClock,
      tone: 'text-violet-600 bg-violet-50',
    },
    {
      label: 'Assessments Pending',
      value: widgets.assessmentsPending ?? 0,
      icon: FileWarning,
      tone: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Prep Hours Logged',
      value: `${widgets.totalPreparationHours ?? 0}h`,
      icon: Clock,
      tone: 'text-slate-700 bg-slate-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={institution ? 'indigo' : 'slate'}>
              {institution ? `${institution.name} (${institution.code})` : 'Independent Student'}
            </Badge>
            {profile?.graduationYear ? <Badge tone="blue">Batch {profile.graduationYear}</Badge> : null}
            <Badge tone={completeness.percentage === 100 ? 'green' : 'amber'}>
              Profile {completeness.percentage}%
            </Badge>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
            {getGreeting()}, {firstName}! Let&apos;s make today count.
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overall avg prep: {widgets.overallPreparationAvg ?? 0}% &bull; Confidence:{' '}
            {widgets.overallConfidenceAvg ?? 0}/5
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <LinkButton to="/student/jobs" variant="secondary" size="sm">
            Discover Jobs
          </LinkButton>
          <LinkButton to="/student/preparation" size="sm">
            Log Practice
            <ArrowRight className="h-4 w-4" />
          </LinkButton>
        </div>
      </div>

      {/* Daily Recommendation Card */}
      {dailyRec ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  Daily Recommendation
                </p>
                <Badge tone="indigo">{dailyRec.focusTopic}</Badge>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900">{dailyRec.headline}</p>
              <p className="mt-0.5 text-xs text-slate-600">{dailyRec.actionText}</p>
            </div>
          </div>
          <LinkButton to="/student/intelligence" variant="secondary" size="sm" className="shrink-0">
            Open AI Intelligence
          </LinkButton>
        </div>
      ) : null}

      {/* KPI Widgets */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-500">{item.label}</p>
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.tone}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-2 text-xl font-bold text-slate-900">{item.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts & AI Tasks */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Weekly Preparation Hours</CardTitle>
            <CardDescription>Study time logged across the past 7 days</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dash.weeklyPreparationChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} unit="h" />
                <Tooltip />
                <Bar dataKey="hours" name="Hours" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>AI-Recommended Tasks</CardTitle>
              <CardDescription>Prioritized from gaps &amp; plan</CardDescription>
            </div>
            <Link to="/student/intelligence" className="text-xs font-semibold text-indigo-600 hover:underline">
              All
            </Link>
          </CardHeader>
          <CardContent>
            {dash.aiRecommendedTasks?.length ? (
              <div className="space-y-2.5">
                {dash.aiRecommendedTasks.map((t, idx) => (
                  <div
                    key={`${t.topic}-${idx}`}
                    className="rounded-xl border border-slate-100 bg-slate-50/80 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <Badge tone="indigo">{t.topic}</Badge>
                      <span className="text-[11px] text-slate-500">{t.durationMinutes || 30}m</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-700">{t.task}</p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No tasks yet"
                description="Generate a study plan in AI Intelligence."
              />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Skill Categories + Confidence Gaps */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Skill Completion &amp; Confidence</CardTitle>
              <CardDescription>Independent preparation % and confidence level per category</CardDescription>
            </div>
            <Link to="/student/preparation" className="text-xs font-semibold text-indigo-600 hover:underline">
              Manage
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {(dash.skillCategories || []).slice(0, 6).map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{cat.label}</span>
                  <span className="text-slate-500">
                    Prep {cat.avgPreparation}% &bull; Conf {cat.avgConfidence}/5
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${cat.avgPreparation}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Deadlines &amp; Recent Interviews</CardTitle>
            <CardDescription>Follow-ups, drives, and latest feedback ratings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {dash.upcomingDeadlines?.length ? (
              <div className="space-y-2">
                {dash.upcomingDeadlines.slice(0, 3).map((d, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-800">{d.title}</span>
                    <Badge tone="amber">{new Date(d.date).toLocaleDateString()}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No upcoming deadlines scheduled.</p>
            )}

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-semibold text-slate-700">Recent Interview Feedback</p>
              {dash.recentInterviewFeedback?.length ? (
                <div className="space-y-2">
                  {dash.recentInterviewFeedback.slice(0, 3).map((iv) => (
                    <div
                      key={iv.id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {iv.company} — {iv.round}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Confidence {iv.confidenceLevel}/5 &bull; Comm {iv.communicationPerformance}/5
                        </p>
                      </div>
                      <Badge
                        tone={
                          iv.result === 'PASSED'
                            ? 'green'
                            : iv.result === 'FAILED'
                            ? 'red'
                            : 'slate'
                        }
                      >
                        {iv.result}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Record interviews in your{' '}
                  <Link to="/student/interviews" className="text-indigo-600 hover:underline">
                    Interview Journal
                  </Link>
                  .
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Institution / Profile Completeness Row */}
      {!institution ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              Link to Your College / Institution (Optional)
            </CardTitle>
            <CardDescription>
              Join via an invitation code to unlock campus recruitment drives while keeping your personal history.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoin} className="grid gap-3 sm:grid-cols-3 sm:items-end">
              <Input
                label="Invitation code"
                placeholder="e.g. TVIT-DEMO26"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                required
              />
              <Input
                label="Roll number (optional)"
                placeholder="e.g. 23CS042"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
              />
              <Button type="submit" loading={joinMutation.isPending}>
                <Link2 className="h-4 w-4" />
                Join institution
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
