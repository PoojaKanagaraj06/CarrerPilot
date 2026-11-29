import { useQuery } from '@tanstack/react-query';
import { ShieldAlert, Sparkles } from 'lucide-react';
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
import Badge from '../../components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Feedback';

export default function OfficerSkillGapPage() {
  const gapQuery = useQuery({
    queryKey: ['officerSkillGaps'],
    queryFn: async () => (await api.get('/officer/skill-gaps')).data.data,
  });

  if (gapQuery.isLoading) {
    return <Skeleton className="h-80 w-full" />;
  }

  const data = gapQuery.data || {};

  if (!data.allowed) {
    return (
      <Card className="border-amber-200 bg-amber-50/40">
        <CardContent className="flex items-center gap-3 p-6 text-xs text-amber-900">
          <ShieldAlert className="h-5 w-5 text-amber-600" />
          <span>{data.message}</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Institution Skill-Gap Analysis
        </h1>
        <p className="text-xs text-slate-500">
          Aggregated across {data.consentingStudentsCount} consenting student(s) in your institution.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Lowest Average Preparation Topics</CardTitle>
            <CardDescription>Topics with lowest preparation percentages across cohorts</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.commonGaps || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="skillName" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} unit="%" />
                <Tooltip />
                <Bar dataKey="avgPreparation" name="Avg Prep %" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Recommended Training Topics
            </CardTitle>
            <CardDescription>Suggested workshops based on student skill data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recommendedTrainingTopics?.length ? (
              data.recommendedTrainingTopics.map((rec) => (
                <div
                  key={rec.topic}
                  className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <p className="font-semibold text-slate-900">{rec.topic}</p>
                  <p className="mt-0.5 text-slate-600">{rec.reason}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">No training gaps identified yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Department-wise Skill Gaps (&lt; 60% Avg Prep)</CardTitle>
        </CardHeader>
        <CardContent>
          {data.departmentGaps?.length ? (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {data.departmentGaps.map((g, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{g.skillName}</p>
                    <p className="text-[11px] text-slate-500">{g.department}</p>
                  </div>
                  <Badge tone="amber">{g.avgPreparation}%</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No department-level gaps under 60% recorded.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
