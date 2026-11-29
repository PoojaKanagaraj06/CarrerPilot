import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, X } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input, Textarea } from '../../components/ui/Input';
import { Skeleton } from '../../components/ui/Feedback';

export default function InstitutionSettingsPage() {
  const { refreshMe } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['currentInstitution'],
    queryFn: async () => {
      const res = await api.get('/institutions/current');
      return res.data.data.institution;
    },
  });

  const [form, setForm] = useState({
    name: '',
    location: '',
    website: '',
    domain: '',
    description: '',
    departments: [],
    graduationBatches: [],
    allowOfficerSkillView: true,
    requireStudentConsentForFeedback: true,
    allowStudentSelfJoin: true,
  });

  const [newDept, setNewDept] = useState('');
  const [newBatch, setNewBatch] = useState('');

  useEffect(() => {
    if (!data) return;
    setForm({
      name: data.name || '',
      location: data.location || '',
      website: data.website || '',
      domain: data.domain || '',
      description: data.description || '',
      departments: data.departments || [],
      graduationBatches: data.graduationBatches || [],
      allowOfficerSkillView: data.permissions?.allowOfficerSkillView ?? true,
      requireStudentConsentForFeedback: data.permissions?.requireStudentConsentForFeedback ?? true,
      allowStudentSelfJoin: data.permissions?.allowStudentSelfJoin ?? true,
    });
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.patch('/admin/institution', payload);
      return res.data.data.institution;
    },
    onSuccess: async () => {
      toast.success('Settings saved', 'Institution profile & governance permissions updated.');
      await refreshMe();
      queryClient.invalidateQueries({ queryKey: ['currentInstitution'] });
      queryClient.invalidateQueries({ queryKey: ['adminOverview'] });
    },
    onError: (err) => {
      toast.error('Save failed', err.message);
    },
  });

  const addDepartment = () => {
    const val = newDept.trim();
    if (!val || form.departments.includes(val)) return;
    setForm({ ...form, departments: [...form.departments, val] });
    setNewDept('');
  };

  const removeDepartment = (dept) => {
    if (form.departments.length <= 1) {
      toast.warning('Minimum required', 'Keep at least one department.');
      return;
    }
    setForm({ ...form, departments: form.departments.filter((d) => d !== dept) });
  };

  const addBatch = () => {
    const year = Number(newBatch);
    if (!year || year < 2000 || year > 2040 || form.graduationBatches.includes(year)) return;
    setForm({ ...form, graduationBatches: [...form.graduationBatches, year].sort() });
    setNewBatch('');
  };

  const removeBatch = (year) => {
    if (form.graduationBatches.length <= 1) {
      toast.warning('Minimum required', 'Keep at least one graduation batch.');
      return;
    }
    setForm({ ...form, graduationBatches: form.graduationBatches.filter((y) => y !== year) });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate({
      name: form.name,
      location: form.location,
      website: form.website,
      domain: form.domain,
      description: form.description,
      departments: form.departments,
      graduationBatches: form.graduationBatches,
      permissions: {
        allowOfficerSkillView: form.allowOfficerSkillView,
        requireStudentConsentForFeedback: form.requireStudentConsentForFeedback,
        allowStudentSelfJoin: form.allowStudentSelfJoin,
      },
    });
  };

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Institution Settings</h1>
        <p className="text-xs text-slate-500">
          Configure institution identity, academic departments, graduation batches, and privacy permissions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Institution Profile</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Institution name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
          <Input
            label="Website"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
          />
          <Input
            label="Email domain"
            placeholder="techvista.edu"
            value={form.domain}
            onChange={(e) => setForm({ ...form, domain: e.target.value })}
          />
          <div className="sm:col-span-2">
            <Textarea
              label="Description"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Departments</CardTitle>
            <CardDescription>Available streams for student onboarding &amp; filtering</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  placeholder="Add department, e.g. Mechanical Engineering"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                />
              </div>
              <Button type="button" variant="secondary" onClick={addDepartment}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.departments.map((dept) => (
                <Badge key={dept} tone="slate" className="pr-1.5">
                  {dept}
                  <button
                    type="button"
                    onClick={() => removeDepartment(dept)}
                    className="ml-1 rounded-full p-0.5 hover:bg-slate-200"
                    aria-label={`Remove ${dept}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Graduation Batches</CardTitle>
            <CardDescription>Active cohorts tracked by your placement office</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  type="number"
                  placeholder="2030"
                  value={newBatch}
                  onChange={(e) => setNewBatch(e.target.value)}
                />
              </div>
              <Button type="button" variant="secondary" onClick={addBatch}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.graduationBatches.map((year) => (
                <Badge key={year} tone="indigo" className="pr-1.5">
                  Batch {year}
                  <button
                    type="button"
                    onClick={() => removeBatch(year)}
                    className="ml-1 rounded-full p-0.5 hover:bg-indigo-200"
                    aria-label={`Remove ${year}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Access &amp; Privacy Governance</CardTitle>
          <CardDescription>Control officer visibility and student self-registration</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            [
              'allowStudentSelfJoin',
              'Allow students to join via invitation code',
              'Disable to pause new self-service student enrollments.',
            ],
            [
              'allowOfficerSkillView',
              'Allow placement officers to view aggregated skill analytics',
              'Individual student consent still applies.',
            ],
            [
              'requireStudentConsentForFeedback',
              'Require explicit student consent for interview reflections',
              'Recommended to preserve student privacy during placement preparation.',
            ],
          ].map(([key, title, desc]) => (
            <label
              key={key}
              className="flex items-start gap-3 rounded-lg border border-slate-200/80 p-3 cursor-pointer hover:bg-slate-50"
            >
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
                checked={Boolean(form[key])}
                onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
              />
              <div>
                <p className="text-xs font-semibold text-slate-900">{title}</p>
                <p className="text-[11px] text-slate-500">{desc}</p>
              </div>
            </label>
          ))}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" loading={saveMutation.isPending} size="lg">
          <Save className="h-4 w-4" />
          Save institution settings
        </Button>
      </div>
    </form>
  );
}
