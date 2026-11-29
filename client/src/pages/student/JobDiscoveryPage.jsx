import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Heart,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

const CATEGORIES = [
  'Software Developer',
  'Full Stack Developer',
  'Java Developer',
  'Data Engineer',
  'Cloud Engineer',
  'DevOps Engineer',
  'Internships',
  'Graduate Trainee',
  'Other technology roles',
];

export default function JobDiscoveryPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState({
    search: '',
    category: '',
    location: '',
    jobType: '',
    skill: '',
    eligibleOnly: false,
    savedOnly: false,
    sort: 'latest',
  });

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [returnConfirmJob, setReturnConfirmJob] = useState(null);
  const [manualForm, setManualForm] = useState({
    company: '',
    title: '',
    description: '',
    skillsText: '',
    location: 'Bengaluru, India',
    salaryOrStipend: '',
    jobType: 'FULL_TIME',
    category: 'Software Developer',
    originalApplicationUrl: '',
  });

  const queryParams = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== '' && v !== false) queryParams.set(k, String(v));
  });

  const jobsQuery = useQuery({
    queryKey: ['jobs', filters],
    queryFn: async () => {
      const res = await api.get(`/jobs?${queryParams.toString()}`);
      return res.data.data.jobs;
    },
  });

  const sourcesQuery = useQuery({
    queryKey: ['jobSources'],
    queryFn: async () => {
      const res = await api.get('/job-sources');
      return res.data.data.sources;
    },
  });

  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/job-sources/sync');
      return res.data;
    },
    onSuccess: (res) => {
      toast.success('Sources synced', res.message);
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['jobSources'] });
    },
    onError: (err) => toast.error('Sync failed', err.message),
  });

  const saveMutation = useMutation({
    mutationFn: async (id) => (await api.post(`/jobs/${id}/save`)).data,
    onSuccess: (res) => {
      toast.info(res.message);
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });

  const interestMutation = useMutation({
    mutationFn: async (id) => (await api.post(`/jobs/${id}/interested`)).data,
    onSuccess: (res) => {
      toast.info(res.message);
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });

  const createApplicationMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/applications', payload)).data,
    onSuccess: (res) => {
      toast.success('Application tracked', res.message);
      setReturnConfirmJob(null);
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['studentDashboard'] });
    },
    onError: (err) => toast.error('Could not record application', err.message),
  });

  const manualJobMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/jobs/manual', payload)).data,
    onSuccess: (res) => {
      toast.success(res.data.deduplicated ? 'Duplicate detected' : 'Job added', res.message);
      setManualModalOpen(false);
      setManualForm({
        company: '',
        title: '',
        description: '',
        skillsText: '',
        location: 'Bengaluru, India',
        salaryOrStipend: '',
        jobType: 'FULL_TIME',
        category: 'Software Developer',
        originalApplicationUrl: '',
      });
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
    onError: (err) => toast.error('Submission failed', err.message),
  });

  const handleApplyExternal = (job) => {
    window.open(job.originalApplicationUrl, '_blank', 'noopener,noreferrer');
    setReturnConfirmJob(job);
  };

  const confirmExternalStatus = (status) => {
    if (!returnConfirmJob) return;
    createApplicationMutation.mutate({
      jobId: returnConfirmJob._id,
      company: returnConfirmJob.company,
      role: returnConfirmJob.title,
      originalJobUrl: returnConfirmJob.originalApplicationUrl,
      sourcePlatform: returnConfirmJob.originalSource,
      salaryPackage: returnConfirmJob.salaryOrStipend,
      status,
      appliedDate: status === 'APPLIED' ? new Date().toISOString() : null,
    });
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    manualJobMutation.mutate({
      ...manualForm,
      skillsRequired: manualForm.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
  };

  const jobs = jobsQuery.data || [];
  const sources = sourcesQuery.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Job &amp; Internship Discovery</h1>
          <p className="text-xs text-slate-500">
            External opportunities with source attribution, deduplication, and safe redirection tracking.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => syncMutation.mutate()} loading={syncMutation.isPending}>
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Sources
          </Button>
          <Button size="sm" onClick={() => setManualModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Submit Job URL
          </Button>
        </div>
      </div>

      {/* Source Attribution Banner */}
      <Card className="border-indigo-100 bg-indigo-50/40">
        <CardContent className="flex flex-wrap items-center justify-between gap-2 py-3 px-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-indigo-950">Configured Sources:</span>
            {sources.map((src) => (
              <Badge key={src.adapterKey} tone={src.type === 'DEMO_CATALOG' ? 'amber' : src.isConfigured ? 'green' : 'slate'}>
                {src.name} {src.type === 'DEMO_CATALOG' ? '(Demo Data)' : src.isConfigured ? '(Active)' : '(API Key Needed)'}
              </Badge>
            ))}
          </div>
          <span className="text-[11px] text-slate-500">
            Apply Now opens the original site in a new tab; nothing is auto-submitted.
          </span>
        </CardContent>
      </Card>

      {/* Search & Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <Input
              placeholder="Search company or role..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            />
          </div>
          <Select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            value={filters.jobType}
            onChange={(e) => setFilters({ ...filters, jobType: e.target.value })}
          >
            <option value="">All job types</option>
            <option value="FULL_TIME">Full-Time</option>
            <option value="INTERNSHIP">Internship</option>
            <option value="GRADUATE_TRAINEE">Graduate Trainee</option>
          </Select>
          <Input
            placeholder="Filter location..."
            value={filters.location}
            onChange={(e) => setFilters({ ...filters, location: e.target.value })}
          />
          <Input
            placeholder="Filter skill (e.g. SQL)"
            value={filters.skill}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
          />
          <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-6">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.eligibleOnly}
                onChange={(e) => setFilters({ ...filters, eligibleOnly: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Eligible for my CGPA/backlogs only
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.savedOnly}
                onChange={(e) => setFilters({ ...filters, savedOnly: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Saved jobs only
            </label>
            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs text-slate-500">Sort:</span>
              <Select
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                className="py-1 text-xs"
              >
                <option value="latest">Latest posted</option>
                <option value="deadline">Earliest deadline</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Job Cards */}
      {jobsQuery.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : !jobs.length ? (
        <EmptyState
          icon={Search}
          title="No matching jobs found"
          description="Try clearing a filter or submit an external job URL manually."
          action={
            <Button size="sm" onClick={() => setManualModalOpen(true)}>
              Submit Job URL
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <Card key={job._id} className="flex flex-col justify-between">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={job.isDemo ? 'amber' : 'green'}>
                        {job.isDemo ? 'Demo Listing' : job.originalSource}
                      </Badge>
                      <Badge tone="indigo">{job.jobType.replace(/_/g, ' ')}</Badge>
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-slate-900">{job.title}</h3>
                    <p className="text-xs font-medium text-slate-600">
                      {job.company} &bull; {job.location}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => saveMutation.mutate(job._id)}
                      className={`rounded-lg p-1.5 transition-colors ${
                        job.isSaved
                          ? 'bg-indigo-50 text-indigo-600'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                      }`}
                      title="Save job"
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => interestMutation.mutate(job._id)}
                      className={`rounded-lg p-1.5 transition-colors ${
                        job.isInterested
                          ? 'bg-rose-50 text-rose-600'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                      }`}
                      title="Mark interested"
                    >
                      <Heart className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-3">{job.description}</p>

                <div className="flex flex-wrap gap-1.5">
                  {(job.skillsRequired || []).map((sk) => (
                    <Badge key={sk} tone="slate">
                      {sk}
                    </Badge>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
                  <div>
                    <span className="text-slate-400">Package/Stipend:</span>{' '}
                    <span className="font-semibold text-slate-800">{job.salaryOrStipend}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Experience:</span>{' '}
                    <span className="font-medium text-slate-800">{job.experienceRequirement}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Eligibility:</span>{' '}
                    <span className="font-medium text-slate-800">{job.eligibilityCriteria}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-500">
                    {job.applicationDeadline
                      ? `Deadline: ${new Date(job.applicationDeadline).toLocaleDateString()}`
                      : `Posted: ${new Date(job.datePosted).toLocaleDateString()}`}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        createApplicationMutation.mutate({
                          jobId: job._id,
                          company: job.company,
                          role: job.title,
                          originalJobUrl: job.originalApplicationUrl,
                          sourcePlatform: job.originalSource,
                          salaryPackage: job.salaryOrStipend,
                          status: 'SAVED',
                        })
                      }
                    >
                      Save to Tracker
                    </Button>
                    <Button size="sm" onClick={() => handleApplyExternal(job)}>
                      Apply Now
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* External Apply Confirmation Modal */}
      <Modal
        open={Boolean(returnConfirmJob)}
        onClose={() => setReturnConfirmJob(null)}
        title="Did you submit your external application?"
        description={
          returnConfirmJob
            ? `${returnConfirmJob.company} — ${returnConfirmJob.title}`
            : ''
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            We opened the original posting in a new tab. Confirm whether you completed the application so your Kanban tracker stays accurate.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setReturnConfirmJob(null)}>
              Just Browsing
            </Button>
            <Button
              variant="secondary"
              onClick={() => confirmExternalStatus('SAVED')}
              loading={createApplicationMutation.isPending}
            >
              Save for Later
            </Button>
            <Button
              onClick={() => confirmExternalStatus('APPLIED')}
              loading={createApplicationMutation.isPending}
            >
              <CheckCircle2 className="h-4 w-4" />
              Yes, Mark Applied
            </Button>
          </div>
        </div>
      </Modal>

      {/* Manual Job Submission Modal */}
      <Modal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        title="Submit External Job URL"
        description="Fallback for opportunities discovered on company career pages or referrals."
      >
        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Company"
              required
              value={manualForm.company}
              onChange={(e) => setManualForm({ ...manualForm, company: e.target.value })}
            />
            <Input
              label="Job title"
              required
              value={manualForm.title}
              onChange={(e) => setManualForm({ ...manualForm, title: e.target.value })}
            />
          </div>
          <Input
            label="Original application URL"
            type="url"
            required
            placeholder="https://careers.company.com/jobs/123"
            value={manualForm.originalApplicationUrl}
            onChange={(e) =>
              setManualForm({ ...manualForm, originalApplicationUrl: e.target.value })
            }
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              label="Category"
              value={manualForm.category}
              onChange={(e) => setManualForm({ ...manualForm, category: e.target.value })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select
              label="Type"
              value={manualForm.jobType}
              onChange={(e) => setManualForm({ ...manualForm, jobType: e.target.value })}
            >
              <option value="FULL_TIME">Full-Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="GRADUATE_TRAINEE">Graduate Trainee</option>
            </Select>
            <Input
              label="Location"
              value={manualForm.location}
              onChange={(e) => setManualForm({ ...manualForm, location: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Salary / Stipend"
              placeholder="e.g. 12 LPA"
              value={manualForm.salaryOrStipend}
              onChange={(e) => setManualForm({ ...manualForm, salaryOrStipend: e.target.value })}
            />
            <Input
              label="Required skills (comma-separated)"
              placeholder="Java, SQL, React"
              value={manualForm.skillsText}
              onChange={(e) => setManualForm({ ...manualForm, skillsText: e.target.value })}
            />
          </div>
          <Textarea
            label="Description"
            required
            rows={3}
            value={manualForm.description}
            onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setManualModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={manualJobMutation.isPending}>
              Add Listing
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
