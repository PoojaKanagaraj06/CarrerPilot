import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Building2, Plus, Users } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

export default function OfficerDrivesPage() {
  const { institution } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [createOpen, setCreateOpen] = useState(false);
  const [regsDriveId, setRegsDriveId] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);

  const [form, setForm] = useState({
    companyName: '',
    jobRole: '',
    jobType: 'FULL_TIME',
    packageDetails: '',
    location: 'Bengaluru',
    minCgpa: '7.0',
    maxBacklogsAllowed: '0',
    eligibleDepartments: [],
    eligibleBatches: [],
    registrationDeadline: '',
    driveDate: '',
    companyDescription: '',
  });

  const drivesQuery = useQuery({
    queryKey: ['officerDrives'],
    queryFn: async () => (await api.get('/drives')).data.data.drives,
  });

  const regsQuery = useQuery({
    queryKey: ['driveRegistrations', regsDriveId],
    enabled: Boolean(regsDriveId),
    queryFn: async () => (await api.get(`/drives/${regsDriveId}/registrations`)).data.data,
  });

  const createMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/drives', payload)).data,
    onSuccess: () => {
      toast.success('Recruitment drive created');
      setCreateOpen(false);
      queryClient.invalidateQueries({ queryKey: ['officerDrives'] });
      queryClient.invalidateQueries({ queryKey: ['officerAnalytics'] });
    },
    onError: (err) => toast.error('Creation failed', err.message),
  });

  const archiveMutation = useMutation({
    mutationFn: async (id) => (await api.delete(`/drives/${id}`)).data,
    onSuccess: () => {
      toast.info('Drive archived');
      setArchiveTarget(null);
      queryClient.invalidateQueries({ queryKey: ['officerDrives'] });
    },
  });

  const regStatusMutation = useMutation({
    mutationFn: async ({ id, status }) =>
      (await api.patch(`/registrations/${id}/status`, { status })).data,
    onSuccess: () => {
      toast.success('Student status updated');
      queryClient.invalidateQueries({ queryKey: ['driveRegistrations', regsDriveId] });
      queryClient.invalidateQueries({ queryKey: ['officerAnalytics'] });
    },
  });

  const toggleDept = (dept) => {
    setForm((prev) => ({
      ...prev,
      eligibleDepartments: prev.eligibleDepartments.includes(dept)
        ? prev.eligibleDepartments.filter((d) => d !== dept)
        : [...prev.eligibleDepartments, dept],
    }));
  };

  const toggleBatch = (year) => {
    setForm((prev) => ({
      ...prev,
      eligibleBatches: prev.eligibleBatches.includes(year)
        ? prev.eligibleBatches.filter((y) => y !== year)
        : [...prev.eligibleBatches, year],
    }));
  };

  const drives = drivesQuery.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Recruitment Drives</h1>
          <p className="text-xs text-slate-500">
            Publish campus drives with automated CGPA, backlog, department, and batch eligibility rules.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Create Drive
        </Button>
      </div>

      {drivesQuery.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !drives.length ? (
        <EmptyState
          icon={Building2}
          title="No recruitment drives yet"
          description="Create your first campus placement drive for students to check eligibility and register."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              Create Drive
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {drives.map((d) => (
            <Card key={d._id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="indigo">{d.jobType.replace(/_/g, ' ')}</Badge>
                      <Badge tone="green">{d.status}</Badge>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-slate-900">
                      {d.companyName} — {d.jobRole}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {d.packageDetails} &bull; {d.location}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setArchiveTarget(d)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Archive drive"
                  >
                    <Archive className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
                  <div>Min CGPA: <strong>{d.minCgpa}</strong></div>
                  <div>Max Backlogs: <strong>{d.maxBacklogsAllowed}</strong></div>
                  <div>Reg Deadline: <strong>{new Date(d.registrationDeadline).toLocaleDateString()}</strong></div>
                  <div>Drive Date: <strong>{new Date(d.driveDate).toLocaleDateString()}</strong></div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-medium text-slate-600">
                    {d.registrationCount} registration(s)
                  </span>
                  <Button variant="secondary" size="sm" onClick={() => setRegsDriveId(d._id)}>
                    <Users className="h-3.5 w-3.5" />
                    View Registrations
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Drive Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Recruitment Drive"
        maxWidth="max-w-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate({
              ...form,
              minCgpa: Number(form.minCgpa),
              maxBacklogsAllowed: Number(form.maxBacklogsAllowed),
            });
          }}
          className="space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Company name"
              required
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
            <Input
              label="Job role"
              required
              value={form.jobRole}
              onChange={(e) => setForm({ ...form, jobRole: e.target.value })}
            />
            <Select
              label="Job type"
              value={form.jobType}
              onChange={(e) => setForm({ ...form, jobType: e.target.value })}
            >
              <option value="FULL_TIME">Full-Time</option>
              <option value="INTERNSHIP">Internship</option>
            </Select>
            <Input
              label="Package / Stipend"
              required
              placeholder="10 LPA"
              value={form.packageDetails}
              onChange={(e) => setForm({ ...form, packageDetails: e.target.value })}
            />
            <Input
              label="Min CGPA"
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={form.minCgpa}
              onChange={(e) => setForm({ ...form, minCgpa: e.target.value })}
            />
            <Input
              label="Max active backlogs"
              type="number"
              min="0"
              value={form.maxBacklogsAllowed}
              onChange={(e) => setForm({ ...form, maxBacklogsAllowed: e.target.value })}
            />
            <Input
              label="Registration deadline"
              type="date"
              required
              value={form.registrationDeadline}
              onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
            />
            <Input
              label="Drive date"
              type="date"
              required
              value={form.driveDate}
              onChange={(e) => setForm({ ...form, driveDate: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-700">
              Eligible departments (leave unchecked for all)
            </p>
            <div className="flex flex-wrap gap-2">
              {(institution?.departments || []).map((dept) => (
                <label
                  key={dept}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.eligibleDepartments.includes(dept)}
                    onChange={() => toggleDept(dept)}
                  />
                  {dept}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-700">
              Eligible graduation batches (leave unchecked for all)
            </p>
            <div className="flex flex-wrap gap-2">
              {(institution?.graduationBatches || []).map((year) => (
                <label
                  key={year}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={form.eligibleBatches.includes(year)}
                    onChange={() => toggleBatch(year)}
                  />
                  {year}
                </label>
              ))}
            </div>
          </div>

          <Textarea
            label="Drive details & notes"
            rows={2}
            value={form.companyDescription}
            onChange={(e) => setForm({ ...form, companyDescription: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Publish Drive
            </Button>
          </div>
        </form>
      </Modal>

      {/* Drive Registrations Modal */}
      <Modal
        open={Boolean(regsDriveId)}
        onClose={() => setRegsDriveId(null)}
        title={
          regsQuery.data?.drive
            ? `Registrations — ${regsQuery.data.drive.companyName}`
            : 'Drive Registrations'
        }
        maxWidth="max-w-2xl"
      >
        {regsQuery.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : !regsQuery.data?.registrations?.length ? (
          <p className="text-xs text-slate-500">No students have registered for this drive yet.</p>
        ) : (
          <div className="space-y-2.5">
            {regsQuery.data.registrations.map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{r.studentId?.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {r.studentId?.email} &bull; CGPA {r.eligibilitySnapshot?.cgpaAtRegistration ?? '—'}
                  </p>
                </div>
                <Select
                  value={r.status}
                  onChange={(e) =>
                    regStatusMutation.mutate({ id: r._id, status: e.target.value })
                  }
                  className="w-36 py-1 text-xs"
                >
                  <option value="REGISTERED">REGISTERED</option>
                  <option value="SHORTLISTED">SHORTLISTED</option>
                  <option value="SELECTED">SELECTED</option>
                  <option value="REJECTED">REJECTED</option>
                </Select>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => archiveMutation.mutate(archiveTarget._id)}
        loading={archiveMutation.isPending}
        title="Archive recruitment drive?"
        message={`Archive ${archiveTarget?.companyName} (${archiveTarget?.jobRole})?`}
        confirmLabel="Archive"
      />
    </div>
  );
}
