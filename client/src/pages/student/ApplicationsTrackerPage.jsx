import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Briefcase,
  Calendar,
  ExternalLink,
  Kanban,
  Plus,
  Trash2,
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
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

const STATUSES = [
  'SAVED',
  'APPLIED',
  'SHORTLISTED',
  'ASSESSMENT',
  'ASSESSMENT_COMPLETED',
  'INTERVIEW',
  'OFFER_RECEIVED',
  'ON_HOLD',
  'REJECTED',
  'WITHDRAWN',
];

const STATUS_TONE = {
  SAVED: 'slate',
  APPLIED: 'blue',
  SHORTLISTED: 'indigo',
  ASSESSMENT: 'amber',
  ASSESSMENT_COMPLETED: 'indigo',
  INTERVIEW: 'indigo',
  OFFER_RECEIVED: 'green',
  ON_HOLD: 'amber',
  REJECTED: 'red',
  WITHDRAWN: 'slate',
};

const APPLICATION_SOURCES = [
  { value: 'PLACEMENT_BASED', label: 'Placement / campus drive' },
  { value: 'MANUAL', label: 'Manual application' },
  { value: 'EXTERNAL_JOB_LINK', label: 'External job link' },
];

const APPLICATION_SOURCE_LABELS = Object.fromEntries(
  APPLICATION_SOURCES.map(({ value, label }) => [value, label])
);

export default function ApplicationsTrackerPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [view, setView] = useState('kanban'); // 'kanban' | 'analytics'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [addModal, setAddModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [draggedId, setDraggedId] = useState(null);

  const [newForm, setNewForm] = useState({
    company: '',
    role: '',
    originalJobUrl: '',
    sourceType: 'MANUAL',
    status: 'APPLIED',
    salaryPackage: '',
    resumeVersion: 'v1.0',
    nextFollowUpDate: '',
    notes: '',
  });

  const [roundForm, setRoundForm] = useState({
    roundName: '',
    scheduledAt: '',
    notes: '',
  });

  const appsQuery = useQuery({
    queryKey: ['applications', search, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/applications?${params.toString()}`);
      return res.data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/applications', payload)).data,
    onSuccess: () => {
      toast.success('Application added');
      setAddModal(false);
      setNewForm({
        company: '',
        role: '',
        originalJobUrl: '',
        sourceType: 'MANUAL',
        status: 'APPLIED',
        salaryPackage: '',
        resumeVersion: 'v1.0',
        nextFollowUpDate: '',
        notes: '',
      });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
    },
    onError: (err) => toast.error('Could not add application', err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => (await api.patch(`/applications/${id}`, payload)).data,
    onSuccess: (res) => {
      toast.success('Application updated');
      if (selectedApp) {
        setSelectedApp(res.data.application);
      }
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
    },
    onError: (err) => toast.error('Update failed', err.message),
  });

  const roundMutation = useMutation({
    mutationFn: async ({ id, payload }) => (await api.post(`/applications/${id}/rounds`, payload)).data,
    onSuccess: (res) => {
      toast.success('Interview round added');
      setSelectedApp(res.data.application);
      setRoundForm({ roundName: '', scheduledAt: '', notes: '' });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (err) => toast.error('Failed to add round', err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => (await api.delete(`/applications/${id}`)).data,
    onSuccess: () => {
      toast.info('Application deleted');
      setDeleteTarget(null);
      setSelectedApp(null);
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (err) => toast.error('Delete failed', err.message),
  });

  const handleDropOnColumn = (targetStatus) => {
    if (!draggedId) return;
    updateMutation.mutate({ id: draggedId, payload: { status: targetStatus } });
    setDraggedId(null);
  };

  const applications = appsQuery.data?.applications || [];
  const analytics = appsQuery.data?.analytics || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Application Tracker</h1>
          <p className="text-xs text-slate-500">
            Drag and drop applications across lifecycle stages, log rounds, and track conversion rates.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={view === 'kanban' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setView('kanban')}
          >
            <Kanban className="h-3.5 w-3.5" />
            Kanban
          </Button>
          <Button
            variant={view === 'analytics' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setView('analytics')}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Analytics
          </Button>
          <Button size="sm" onClick={() => setAddModal(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Application
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          placeholder="Search company, role, source..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </Select>
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
          <span>
            Interview Conv: <strong>{analytics.interviewConversionRate ?? 0}%</strong>
          </span>
          <span className="text-slate-300">|</span>
          <span>
            Offer Rate: <strong className="text-emerald-600">{analytics.offerRate ?? 0}%</strong>
          </span>
        </div>
      </div>

      {appsQuery.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : view === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUSES.map((status) => {
            const colItems = applications.filter((a) => a.status === status);
            return (
              <div
                key={status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnColumn(status)}
                className="flex w-72 shrink-0 flex-col rounded-xl border border-slate-200/80 bg-slate-100/70 p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <Badge tone={STATUS_TONE[status]}>{status.replace(/_/g, ' ')}</Badge>
                  <span className="text-xs font-semibold text-slate-500">{colItems.length}</span>
                </div>

                <div className="flex-1 space-y-2.5 min-h-[120px]">
                  {colItems.map((app) => (
                    <div
                      key={app._id}
                      draggable
                      onDragStart={() => setDraggedId(app._id)}
                      onClick={() => setSelectedApp(app)}
                      className="cursor-pointer rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-card transition-shadow hover:shadow-elevated"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">{app.company}</p>
                        {app.originalJobUrl ? (
                          <a
                            href={app.originalJobUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-slate-400 hover:text-indigo-600"
                            title="Open job posting"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{app.role}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span>{APPLICATION_SOURCE_LABELS[app.sourceType] || 'Manual application'}</span>
                        {app.nextFollowUpDate ? (
                          <Badge tone="amber">
                            <Calendar className="h-3 w-3" />
                            {new Date(app.nextFollowUpDate).toLocaleDateString()}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            {[
              { label: 'Total Tracked', value: analytics.totalApplications ?? 0 },
              { label: 'Applied', value: analytics.appliedCount ?? 0 },
              { label: 'Interview Rate', value: `${analytics.interviewConversionRate ?? 0}%` },
              { label: 'Offer / Rejection Rate', value: `${analytics.offerRate ?? 0}% / ${analytics.rejectionRate ?? 0}%` },
            ].map((k) => (
              <Card key={k.label}>
                <CardContent className="p-4">
                  <p className="text-xs text-slate-500">{k.label}</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{k.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Status Distribution</CardTitle>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.statusDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="status" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={60} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Source &amp; Company Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div>
                  <p className="mb-2 font-semibold text-slate-700">By Source</p>
                  <div className="flex flex-wrap gap-2">
                    {(analytics.sourceBreakdown || []).map((source) => (
                      <Badge key={source.sourceType} tone="indigo">
                        {APPLICATION_SOURCE_LABELS[source.sourceType] || source.sourceType}: {source.count}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 font-semibold text-slate-700">Top Companies</p>
                  <div className="space-y-1.5">
                    {(analytics.companyBreakdown || []).map((c) => (
                      <div key={c.company} className="flex justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                        <span className="font-medium text-slate-800">{c.company}</span>
                        <span className="text-slate-500">{c.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Add Application Modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add Application">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate({
              ...newForm,
              nextFollowUpDate: newForm.nextFollowUpDate || null,
            });
          }}
          className="space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Company"
              required
              value={newForm.company}
              onChange={(e) => setNewForm({ ...newForm, company: e.target.value })}
            />
            <Input
              label="Role"
              required
              value={newForm.role}
              onChange={(e) => setNewForm({ ...newForm, role: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Status"
              value={newForm.status}
              onChange={(e) => setNewForm({ ...newForm, status: e.target.value })}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              ))}
            </Select>
            <Select
              label="Application source"
              value={newForm.sourceType}
              onChange={(e) => setNewForm({ ...newForm, sourceType: e.target.value })}
            >
              {APPLICATION_SOURCES.map((source) => (
                <option key={source.value} value={source.value}>
                  {source.label}
                </option>
              ))}
            </Select>
          </div>
          {newForm.sourceType === 'EXTERNAL_JOB_LINK' ? (
            <Input
              label="External job URL"
              type="url"
              required
              placeholder="https://..."
              value={newForm.originalJobUrl}
              onChange={(e) => setNewForm({ ...newForm, originalJobUrl: e.target.value })}
            />
          ) : null}
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Salary / Package"
              value={newForm.salaryPackage}
              onChange={(e) => setNewForm({ ...newForm, salaryPackage: e.target.value })}
            />
            <Input
              label="Resume version"
              value={newForm.resumeVersion}
              onChange={(e) => setNewForm({ ...newForm, resumeVersion: e.target.value })}
            />
            <Input
              label="Follow-up date"
              type="date"
              value={newForm.nextFollowUpDate}
              onChange={(e) => setNewForm({ ...newForm, nextFollowUpDate: e.target.value })}
            />
          </div>
          <Textarea
            label="Notes"
            rows={2}
            value={newForm.notes}
            onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Save Application
            </Button>
          </div>
        </form>
      </Modal>

      {/* Application Detail & Rounds Modal */}
      <Modal
        open={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={selectedApp ? `${selectedApp.company} — ${selectedApp.role}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedApp ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                label="Current status"
                value={selectedApp.status}
                onChange={(e) =>
                  updateMutation.mutate({
                    id: selectedApp._id,
                    payload: { status: e.target.value },
                  })
                }
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, ' ')}
                  </option>
                ))}
              </Select>
              <Input
                label="Follow-up reminder"
                type="date"
                value={
                  selectedApp.nextFollowUpDate
                    ? new Date(selectedApp.nextFollowUpDate).toISOString().slice(0, 10)
                    : ''
                }
                onChange={(e) =>
                  updateMutation.mutate({
                    id: selectedApp._id,
                    payload: { nextFollowUpDate: e.target.value || null },
                  })
                }
              />
              <Input
                label="Salary / Package"
                defaultValue={selectedApp.salaryPackage || ''}
                onBlur={(e) => {
                  if (e.target.value !== (selectedApp.salaryPackage || '')) {
                    updateMutation.mutate({
                      id: selectedApp._id,
                      payload: { salaryPackage: e.target.value },
                    });
                  }
                }}
              />
            </div>

            {selectedApp.status === 'REJECTED' ? (
              <Input
                label="Rejection reason / takeaway"
                defaultValue={selectedApp.rejectionReason || ''}
                placeholder="e.g. Missed dynamic programming optimization in Round 2"
                onBlur={(e) =>
                  updateMutation.mutate({
                    id: selectedApp._id,
                    payload: { rejectionReason: e.target.value },
                  })
                }
              />
            ) : null}

            {selectedApp.status === 'OFFER_RECEIVED' ? (
              <div className="grid gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 sm:grid-cols-2">
                <Input
                  label="Offer CTC"
                  defaultValue={selectedApp.offerDetails?.ctc || ''}
                  onBlur={(e) =>
                    updateMutation.mutate({
                      id: selectedApp._id,
                      payload: { offerDetails: { ctc: e.target.value } },
                    })
                  }
                />
                <Input
                  label="Offer Location"
                  defaultValue={selectedApp.offerDetails?.location || ''}
                  onBlur={(e) =>
                    updateMutation.mutate({
                      id: selectedApp._id,
                      payload: { offerDetails: { location: e.target.value } },
                    })
                  }
                />
              </div>
            ) : null}

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-800">Interview Rounds</p>
              {selectedApp.interviewRounds?.length ? (
                <div className="space-y-2">
                  {selectedApp.interviewRounds.map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{r.roundName}</p>
                        {r.notes ? <p className="text-[11px] text-slate-500">{r.notes}</p> : null}
                      </div>
                      <Badge tone="indigo">
                        {r.scheduledAt ? new Date(r.scheduledAt).toLocaleDateString() : r.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No interview rounds scheduled yet.</p>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  roundMutation.mutate({ id: selectedApp._id, payload: roundForm });
                }}
                className="grid gap-2 pt-2 sm:grid-cols-3 sm:items-end"
              >
                <Input
                  label="Add round"
                  required
                  placeholder="Technical Round 1"
                  value={roundForm.roundName}
                  onChange={(e) => setRoundForm({ ...roundForm, roundName: e.target.value })}
                />
                <Input
                  label="Scheduled date"
                  type="datetime-local"
                  value={roundForm.scheduledAt}
                  onChange={(e) => setRoundForm({ ...roundForm, scheduledAt: e.target.value })}
                />
                <Button type="submit" size="sm" loading={roundMutation.isPending}>
                  Add Round
                </Button>
              </form>
            </div>

            <div className="flex justify-between border-t border-slate-100 pt-3">
              <Button variant="danger" size="sm" onClick={() => setDeleteTarget(selectedApp)}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSelectedApp(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        loading={deleteMutation.isPending}
        title="Delete application?"
        message={`Remove ${deleteTarget?.company} (${deleteTarget?.role}) from your application tracker?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
