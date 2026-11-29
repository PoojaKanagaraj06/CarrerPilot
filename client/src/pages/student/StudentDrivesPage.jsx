import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CheckCircle2, XCircle } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button, { LinkButton } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

export default function StudentDrivesPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const drivesQuery = useQuery({
    queryKey: ['studentDrives'],
    queryFn: async () => (await api.get('/drives')).data.data,
  });

  const registerMutation = useMutation({
    mutationFn: async (driveId) => (await api.post('/registrations', { driveId })).data,
    onSuccess: (res) => {
      toast.success('Registered', res.message);
      queryClient.invalidateQueries({ queryKey: ['studentDrives'] });
    },
    onError: (err) => toast.error('Registration blocked', err.message),
  });

  if (drivesQuery.isLoading) {
    return <Skeleton className="h-72 w-full" />;
  }

  const { drives = [], requiresInstitution } = drivesQuery.data || {};

  if (requiresInstitution) {
    return (
      <EmptyState
        icon={Building2}
        title="Campus Drives Require an Institution Link"
        description="You are currently using CareerPilot as an independent student. Join your college using an invitation code on your Dashboard to view campus recruitment drives."
        action={
          <LinkButton to="/student" size="sm">
            Go to Dashboard
          </LinkButton>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Campus Recruitment Drives</h1>
        <p className="text-xs text-slate-500">
          View eligibility criteria automatically validated against your CGPA, backlogs, department, and batch.
        </p>
      </div>

      {!drives.length ? (
        <EmptyState
          icon={Building2}
          title="No recruitment drives posted yet"
          description="Your college placement officer has not published any active drives yet."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {drives.map((drive) => {
            const eligible = drive.eligibility?.eligible;
            const reg = drive.myRegistration;
            return (
              <Card key={drive._id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge tone="indigo">{drive.jobType.replace(/_/g, ' ')}</Badge>
                        <Badge tone={drive.status === 'OPEN' ? 'green' : 'slate'}>
                          {drive.status}
                        </Badge>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">
                        {drive.companyName} — {drive.jobRole}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {drive.packageDetails} &bull; {drive.location}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600">{drive.companyDescription || drive.eligibilityCriteria}</p>

                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
                    <div>Min CGPA: <strong>{drive.minCgpa}</strong></div>
                    <div>Max Backlogs: <strong>{drive.maxBacklogsAllowed}</strong></div>
                    <div>
                      Deadline: <strong>{new Date(drive.registrationDeadline).toLocaleDateString()}</strong>
                    </div>
                    <div>
                      Drive Date: <strong>{new Date(drive.driveDate).toLocaleDateString()}</strong>
                    </div>
                  </div>

                  <div
                    className={`rounded-lg border p-3 text-xs ${
                      eligible
                        ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                        : 'border-red-200 bg-red-50/60 text-red-900'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {eligible ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                      {eligible ? 'You are eligible for this drive' : 'Not eligible'}
                    </div>
                    <ul className="mt-1 list-disc pl-5 text-[11px]">
                      {(drive.eligibility?.reasons || []).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-500">
                      {drive.registrationCount} registered
                    </span>
                    {reg ? (
                      <Badge tone="green">Registered ({reg.status})</Badge>
                    ) : (
                      <Button
                        size="sm"
                        disabled={!eligible}
                        loading={registerMutation.isPending}
                        onClick={() => registerMutation.mutate(drive._id)}
                      >
                        Register for Drive
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
