import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Save, Shield, UserCircle2 } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Skeleton } from '../../components/ui/Feedback';

export default function StudentProfilePage() {
  const { institution, refreshMe } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['studentProfile'],
    queryFn: async () => {
      const res = await api.get('/students/me/profile');
      return res.data.data;
    },
  });

  const [form, setForm] = useState({
    name: '',
    headline: '',
    bio: '',
    department: '',
    graduationYear: '',
    rollNumber: '',
    cgpa: '',
    activeBacklogs: '0',
    phone: '',
    location: '',
    targetRolesText: '',
    preferredLocationsText: '',
    github: '',
    linkedin: '',
    portfolio: '',
    leetcode: '',
    resumeFileName: '',
    resumeFileUrl: '',
    resumeVersion: 'v1.0',
    shareSkillAnalyticsWithOfficer: true,
    shareInterviewFeedbackWithOfficer: false,
    followUpReminders: true,
    interviewAlerts: true,
    assessmentDeadlines: true,
    driveDeadlines: true,
    preparationReminders: true,
    jobDeadlineAlerts: true,
    emailNotifications: false,
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
  });

  useEffect(() => {
    if (!data?.profile) return;
    const { user, profile } = data;
    setForm({
      name: user?.name || '',
      headline: profile.headline || '',
      bio: profile.bio || '',
      department: profile.department || '',
      graduationYear: profile.graduationYear ? String(profile.graduationYear) : '',
      rollNumber: profile.rollNumber || '',
      cgpa: profile.cgpa !== null && profile.cgpa !== undefined ? String(profile.cgpa) : '',
      activeBacklogs: String(profile.activeBacklogs ?? 0),
      phone: profile.phone || '',
      location: profile.location || '',
      targetRolesText: (profile.targetRoles || []).join(', '),
      preferredLocationsText: (profile.preferredLocations || []).join(', '),
      github: profile.links?.github || '',
      linkedin: profile.links?.linkedin || '',
      portfolio: profile.links?.portfolio || '',
      leetcode: profile.links?.leetcode || '',
      resumeFileName: profile.resume?.fileName || '',
      resumeFileUrl: profile.resume?.fileUrl || '',
      resumeVersion: profile.resume?.versionLabel || 'v1.0',
      shareSkillAnalyticsWithOfficer: profile.consent?.shareSkillAnalyticsWithOfficer ?? true,
      shareInterviewFeedbackWithOfficer: profile.consent?.shareInterviewFeedbackWithOfficer ?? false,
      followUpReminders: profile.notificationPreferences?.followUpReminders ?? true,
      interviewAlerts: profile.notificationPreferences?.interviewAlerts ?? true,
      assessmentDeadlines: profile.notificationPreferences?.assessmentDeadlines ?? true,
      driveDeadlines: profile.notificationPreferences?.driveDeadlines ?? true,
      preparationReminders: profile.notificationPreferences?.preparationReminders ?? true,
      jobDeadlineAlerts: profile.notificationPreferences?.jobDeadlineAlerts ?? true,
      emailNotifications: profile.notificationPreferences?.emailNotifications ?? false,
    });
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.put('/students/me/profile', payload);
      return res.data.data;
    },
    onSuccess: async () => {
      toast.success('Profile saved', 'Your academic, resume, and preference settings are updated.');
      await refreshMe();
      queryClient.invalidateQueries({ queryKey: ['studentProfile'] });
    },
    onError: (err) => {
      toast.error('Failed to update profile', err.message);
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.patch('/auth/profile', payload);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Password changed', 'Your account password has been updated.');
      setPasswordForm({ currentPassword: '', newPassword: '' });
    },
    onError: (err) => {
      toast.error('Password change failed', err.message);
    },
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const parseList = (str) =>
      str
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    updateMutation.mutate({
      name: form.name,
      headline: form.headline,
      bio: form.bio,
      department: form.department,
      graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
      rollNumber: form.rollNumber,
      cgpa: form.cgpa !== '' ? Number(form.cgpa) : null,
      activeBacklogs: Number(form.activeBacklogs) || 0,
      phone: form.phone,
      location: form.location,
      targetRoles: parseList(form.targetRolesText),
      preferredLocations: parseList(form.preferredLocationsText),
      links: {
        github: form.github,
        linkedin: form.linkedin,
        portfolio: form.portfolio,
        leetcode: form.leetcode,
      },
      resume: {
        fileName: form.resumeFileName,
        fileUrl: form.resumeFileUrl,
        versionLabel: form.resumeVersion,
      },
      consent: {
        shareSkillAnalyticsWithOfficer: form.shareSkillAnalyticsWithOfficer,
        shareInterviewFeedbackWithOfficer: form.shareInterviewFeedbackWithOfficer,
      },
      notificationPreferences: {
        followUpReminders: form.followUpReminders,
        interviewAlerts: form.interviewAlerts,
        assessmentDeadlines: form.assessmentDeadlines,
        driveDeadlines: form.driveDeadlines,
        preparationReminders: form.preparationReminders,
        jobDeadlineAlerts: form.jobDeadlineAlerts,
        emailNotifications: form.emailNotifications,
      },
    });
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    passwordMutation.mutate(passwordForm);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const completeness = data?.completeness;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Profile &amp; Preferences</h1>
          <p className="text-xs text-slate-500">
            Manage academic credentials, career targets, officer privacy consent, and alert preferences.
          </p>
        </div>
        {completeness ? (
          <Badge tone="indigo">Completeness: {completeness.percentage}%</Badge>
        ) : null}
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCircle2 className="h-4 w-4 text-indigo-600" />
              Identity &amp; Academic Record
            </CardTitle>
            <CardDescription>
              Accurate CGPA and backlog details determine recruitment drive eligibility.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              label="Headline"
              placeholder="Final-year CSE student targeting Backend & Cloud roles"
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
            />
            <div className="sm:col-span-2">
              <Textarea
                label="Short bio"
                rows={2}
                placeholder="Summarize your technical focus, projects, and placement goals..."
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
              />
            </div>

            {institution?.departments?.length ? (
              <Select
                label="Department"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              >
                <option value="">Select department</option>
                {institution.departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                label="Department / Stream"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            )}

            <Input
              label="Graduation year"
              type="number"
              min="2000"
              max="2040"
              value={form.graduationYear}
              onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
            />
            <Input
              label="Roll number / Student ID"
              value={form.rollNumber}
              onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="CGPA (0 - 10)"
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
              />
              <Input
                label="Active backlogs"
                type="number"
                min="0"
                max="50"
                value={form.activeBacklogs}
                onChange={(e) => setForm({ ...form, activeBacklogs: e.target.value })}
              />
            </div>
            <Input
              label="Phone"
              placeholder="+91 98XXXXXXXX"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              label="Current location"
              placeholder="Bengaluru, India"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Career Targets, Links &amp; Resume</CardTitle>
            <CardDescription>
              Comma-separated targets and external portfolio / resume references.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Target roles"
              hint="Comma-separated, e.g. Software Developer, Full Stack Developer"
              value={form.targetRolesText}
              onChange={(e) => setForm({ ...form, targetRolesText: e.target.value })}
            />
            <Input
              label="Preferred locations"
              hint="Comma-separated, e.g. Bengaluru, Hyderabad, Remote"
              value={form.preferredLocationsText}
              onChange={(e) => setForm({ ...form, preferredLocationsText: e.target.value })}
            />
            <Input
              label="GitHub URL"
              placeholder="https://github.com/username"
              value={form.github}
              onChange={(e) => setForm({ ...form, github: e.target.value })}
            />
            <Input
              label="LinkedIn URL"
              placeholder="https://linkedin.com/in/username"
              value={form.linkedin}
              onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
            />
            <Input
              label="Portfolio URL"
              placeholder="https://yourportfolio.dev"
              value={form.portfolio}
              onChange={(e) => setForm({ ...form, portfolio: e.target.value })}
            />
            <Input
              label="LeetCode / Coding Profile URL"
              placeholder="https://leetcode.com/u/username"
              value={form.leetcode}
              onChange={(e) => setForm({ ...form, leetcode: e.target.value })}
            />
            <Input
              label="Resume file name"
              placeholder="Ananya_Sharma_SDE_v2.pdf"
              value={form.resumeFileName}
              onChange={(e) => setForm({ ...form, resumeFileName: e.target.value })}
            />
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <Input
                  label="Resume URL"
                  placeholder="https://..."
                  value={form.resumeFileUrl}
                  onChange={(e) => setForm({ ...form, resumeFileUrl: e.target.value })}
                />
              </div>
              <Input
                label="Version"
                value={form.resumeVersion}
                onChange={(e) => setForm({ ...form, resumeVersion: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-indigo-600" />
                Placement Officer Consent
              </CardTitle>
              <CardDescription>
                Control what your institution&apos;s placement officers can view.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <label className="flex items-start gap-3 rounded-lg border border-slate-200/80 p-3 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
                  checked={form.shareSkillAnalyticsWithOfficer}
                  onChange={(e) =>
                    setForm({ ...form, shareSkillAnalyticsWithOfficer: e.target.checked })
                  }
                />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Share skill readiness analytics</p>
                  <p className="text-[11px] text-slate-500">
                    Allows officers to include your skill proficiency in training gap reports.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 rounded-lg border border-slate-200/80 p-3 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
                  checked={form.shareInterviewFeedbackWithOfficer}
                  onChange={(e) =>
                    setForm({ ...form, shareInterviewFeedbackWithOfficer: e.target.checked })
                  }
                />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Share personal interview reflections</p>
                  <p className="text-[11px] text-slate-500">
                    Keep disabled if you want your interview journal notes strictly private.
                  </p>
                </div>
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Choose which placement reminders you want to receive.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                ['followUpReminders', 'Application follow-ups'],
                ['interviewAlerts', 'Upcoming interviews'],
                ['assessmentDeadlines', 'Assessment deadlines'],
                ['driveDeadlines', 'Campus drive deadlines'],
                ['preparationReminders', 'Daily prep reminders'],
                ['jobDeadlineAlerts', 'Job closing alerts'],
                ['emailNotifications', 'Email digest alerts'],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    checked={Boolean(form[key])}
                    onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={updateMutation.isPending} size="lg">
            <Save className="h-4 w-4" />
            Save profile changes
          </Button>
        </div>
      </form>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-slate-600" />
            Account Password
          </CardTitle>
          <CardDescription>Update your CareerPilot login password.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSubmit} className="grid gap-4 sm:grid-cols-3 sm:items-end">
            <Input
              label="Current password"
              type="password"
              required
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
              }
            />
            <Input
              label="New password"
              type="password"
              required
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, newPassword: e.target.value })
              }
            />
            <Button type="submit" variant="secondary" loading={passwordMutation.isPending}>
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
