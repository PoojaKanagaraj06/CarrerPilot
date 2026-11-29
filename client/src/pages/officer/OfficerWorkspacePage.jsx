import { useQuery } from '@tanstack/react-query';
import { Building2, CheckCircle2, GraduationCap, ShieldCheck, Users } from 'lucide-react';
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
import { LinkButton } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Feedback';

export default function OfficerWorkspacePage() {
  const summaryQuery = useQuery({
    queryKey: ['officerSummary'],
    queryFn: async () => (await api.get('/officer/summary')).data.data,
  });

  const analyticsQuery = useQuery({
    queryKey: ['officerAnalytics'],
    queryFn: async () => (await api.get('/officer/analytics')).data.data,
  });

  if (summaryQuery.isLoading || analyticsQuery.isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  const { institution } = summaryQuery.data;
  const { summary, departmentStats, companyStats } = analyticsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="indigo">{institution.code}</Badge>
            <Badge tone="green">
              <ShieldCheck className="h-3 w-3" />
              Tenant Isolated
            </Badge>
          </div>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
            Placement Officer Portal — {institution.name}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Manage recruitment drives, student eligibility, and department placement analytics.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LinkButton to="/officer/students" variant="secondary" size="sm">
            Student Directory
          </LinkButton>
          <LinkButton to="/officer/drives" size="sm">
            Manage Drives
          </LinkButton>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Total Students', value: summary.totalStudents, icon: GraduationCap },
          { label: 'Eligible (6+ CGPA)', value: summary.eligibleStudents, icon: CheckCircle2 },
          { label: 'Drive Registered', value: summary.registeredStudents, icon: Users },
          { label: 'Placed Students', value: summary.placedStudents, icon: Building2 },
          { label: 'Seeking Opportunities', value: summary.seekingStudents, icon: Users },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">{k.label}</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{k.value}</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <Icon className="h-4 w-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Department-wise Placement Overview</CardTitle>
            <CardDescription>Total vs placed students across configured departments</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="students" name="Total Students" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="placed" name="Placed" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recruitment Drive &amp; Company Stats</CardTitle>
            <CardDescription>
              Full-Time Drives: {summary.fullTimeDrives} &bull; Internship Drives: {summary.internshipDrives}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {companyStats?.length ? (
              <div className="space-y-2.5 text-xs">
                {companyStats.map((c) => (
                  <div
                    key={c.company}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                  >
                    <span className="font-semibold text-slate-900">{c.company}</span>
                    <div className="flex gap-2">
                      <Badge tone="indigo">{c.registrations} registered</Badge>
                      <Badge tone="green">{c.selected} selected</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No recruitment drives created yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
