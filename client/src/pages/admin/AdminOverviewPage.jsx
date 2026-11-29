import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Copy, GraduationCap, RefreshCw, ShieldAlert, Users } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button, { LinkButton } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/Modal';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

export default function AdminOverviewPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirmRegen, setConfirmRegen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['adminOverview'],
    queryFn: async () => {
      const res = await api.get('/admin/overview');
      return res.data.data;
    },
  });

  const regenMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/admin/institution/regenerate-invite');
      return res.data.data;
    },
    onSuccess: (resData) => {
      toast.success('Invite code rotated', `New code: ${resData.inviteCode}`);
      setConfirmRegen(false);
      queryClient.invalidateQueries({ queryKey: ['adminOverview'] });
    },
    onError: (err) => {
      toast.error('Failed to regenerate invite code', err.message);
    },
  });

  const copyInvite = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Copied', `Invite code ${code} copied to clipboard`);
    } catch {
      toast.info('Invite code', code);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200">
        <CardContent className="py-8 text-center text-sm text-red-700">{error.message}</CardContent>
      </Card>
    );
  }

  const { institution, stats, departmentBreakdown, recentLogs } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone="indigo">{institution.code}</Badge>
            <Badge tone="green">Tenant Isolated</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {institution.name}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {institution.location || 'Institution Administration Console'}
            {institution.website ? ` • ${institution.website}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LinkButton to="/admin/officers" variant="secondary" size="sm">
            Manage Officers
          </LinkButton>
          <LinkButton to="/admin/settings" size="sm">
            Configure Institution
          </LinkButton>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Enrolled Students', value: stats.studentsCount, icon: GraduationCap },
          {
            label: 'Placement Officers',
            value: `${stats.activeOfficersCount} / ${stats.officersCount}`,
            icon: Users,
          },
          { label: 'Departments', value: stats.departmentsCount, icon: Building2 },
          { label: 'Graduation Batches', value: stats.batchesCount, icon: ShieldAlert },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">{item.label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{item.value}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Student Invitation Code</CardTitle>
            <CardDescription>
              Share this code with students so they join your institution tenant automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-700">
                  Active Code
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tracking-wider text-navy-900">
                  {institution.inviteCode}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => copyInvite(institution.inviteCode)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setConfirmRegen(true)}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Rotate
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Student Enrollment by Department</p>
              {departmentBreakdown?.length ? (
                <div className="space-y-2">
                  {departmentBreakdown.map((dept) => (
                    <div
                      key={dept.department}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-slate-800">{dept.department}</span>
                      <Badge tone="slate">{dept.count} student(s)</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No students have joined yet.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Administrative Audit Trail</CardTitle>
              <CardDescription>Security and governance actions within your tenant</CardDescription>
            </div>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {recentLogs?.length ? (
              <div className="space-y-2.5">
                {recentLogs.map((log) => (
                  <div
                    key={log._id}
                    className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="indigo">{log.action}</Badge>
                      <span className="text-[11px] text-slate-400">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-slate-800">{log.summary}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      By {log.actorId?.name || 'System'} ({log.actorRole})
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No audit activity yet"
                description="Administrative changes will appear here automatically."
              />
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmRegen}
        onClose={() => setConfirmRegen(false)}
        onConfirm={() => regenMutation.mutate()}
        loading={regenMutation.isPending}
        title="Rotate student invitation code?"
        message="The previous invitation code will stop working immediately. Already-enrolled students will remain linked."
        confirmLabel="Rotate code"
      />
    </div>
  );
}
