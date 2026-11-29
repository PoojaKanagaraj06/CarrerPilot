import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Users } from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

export default function OfficersPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [createOpen, setCreateOpen] = useState(false);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['adminOfficers'],
    queryFn: async () => {
      const res = await api.get('/admin/officers');
      return res.data.data.officers;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/admin/officers', payload);
      return res.data.data.officer;
    },
    onSuccess: (officer) => {
      toast.success('Officer created', `${officer.name} can now log in.`);
      setCreateOpen(false);
      setForm({ name: '', email: '', password: '' });
      queryClient.invalidateQueries({ queryKey: ['adminOfficers'] });
      queryClient.invalidateQueries({ queryKey: ['adminOverview'] });
    },
    onError: (err) => {
      toast.error('Failed to create officer', err.message);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }) => {
      const res = await api.patch(`/admin/officers/${id}`, { isActive });
      return res.data.data.officer;
    },
    onSuccess: (officer) => {
      toast.success(
        officer.isActive ? 'Officer activated' : 'Officer deactivated',
        `${officer.name} status updated.`
      );
      setToggleTarget(null);
      queryClient.invalidateQueries({ queryKey: ['adminOfficers'] });
      queryClient.invalidateQueries({ queryKey: ['adminOverview'] });
    },
    onError: (err) => {
      toast.error('Update failed', err.message);
    },
  });

  const handleCreate = (e) => {
    e.preventDefault();
    createMutation.mutate(form);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Placement Officers</h1>
          <p className="text-xs text-slate-500">
            Create and manage placement officer accounts scoped exclusively to your institution.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Add Placement Officer
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Officer Directory</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : !data?.length ? (
            <EmptyState
              icon={Users}
              title="No placement officers yet"
              description="Add a placement officer to delegate student tracking and campus drive management."
              action={
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  Add first officer
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Email</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Created</th>
                    <th className="pb-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((officer) => (
                    <tr key={officer.id} className="hover:bg-slate-50/60">
                      <td className="py-3 font-semibold text-slate-900">{officer.name}</td>
                      <td className="py-3 text-slate-600">{officer.email}</td>
                      <td className="py-3">
                        <Badge tone={officer.isActive ? 'green' : 'red'}>
                          {officer.isActive ? 'Active' : 'Deactivated'}
                        </Badge>
                      </td>
                      <td className="py-3 text-slate-500">
                        {new Date(officer.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setToggleTarget(officer)}
                        >
                          {officer.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Placement Officer"
        description="Provision an officer account linked to your institution tenant."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Full name"
            required
            placeholder="Rohan Kulkarni"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Official email"
            type="email"
            required
            placeholder="officer@institution.edu"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label="Temporary password"
            type="password"
            required
            hint="Minimum 8 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create officer
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() =>
          toggleMutation.mutate({ id: toggleTarget.id, isActive: !toggleTarget.isActive })
        }
        loading={toggleMutation.isPending}
        confirmVariant={toggleTarget?.isActive ? 'danger' : 'primary'}
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
        title={toggleTarget?.isActive ? 'Deactivate placement officer?' : 'Activate placement officer?'}
        message={
          toggleTarget?.isActive
            ? `${toggleTarget?.name} will immediately lose access to institution records.`
            : `${toggleTarget?.name} will regain access to your institution's officer workspace.`
        }
      />
    </div>
  );
}
