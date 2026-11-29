import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, Compass, GraduationCap } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';

export default function RegisterPage() {
  const { registerStudent, registerInstitution } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('student'); // 'student' | 'institution'
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Student fields
  const [studentForm, setStudentForm] = useState({
    name: '',
    email: '',
    password: '',
    inviteCode: '',
    department: '',
    graduationYear: '2027',
  });
  const [verifiedInst, setVerifiedInst] = useState(null);
  const [verifyingCode, setVerifyingCode] = useState(false);

  // Institution fields
  const [instForm, setInstForm] = useState({
    adminName: '',
    adminEmail: '',
    password: '',
    institutionName: '',
    institutionCode: '',
    location: '',
    website: '',
  });

  const handleVerifyInvite = async () => {
    const code = studentForm.inviteCode.trim();
    if (!code) {
      setVerifiedInst(null);
      return;
    }
    setVerifyingCode(true);
    setError('');
    try {
      const res = await api.get(`/institutions/verify-invite/${encodeURIComponent(code)}`);
      setVerifiedInst(res.data.data.institution);
      toast.success('Invitation code verified', res.data.data.institution.name);
    } catch (err) {
      setVerifiedInst(null);
      toast.error('Invalid invitation code', err.message);
    } finally {
      setVerifyingCode(false);
    }
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await registerStudent({
        ...studentForm,
        graduationYear: studentForm.graduationYear ? Number(studentForm.graduationYear) : null,
      });
      toast.success('Account created', 'Welcome to CareerPilot!');
      navigate('/student', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstitutionSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await registerInstitution(instForm);
      toast.success(
        'Institution registered',
        `Invite code ${data.institution.inviteCode} generated for students.`
      );
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-lg space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm">
            <Compass className="h-5 w-5 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create your CareerPilot account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Join independently, connect with your college, or onboard an institution.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => {
              setMode('student');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'student'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="h-4 w-4" />
            Student
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('institution');
              setError('');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === 'institution'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Institution Admin
          </button>
        </div>

        <Card>
          <CardContent className="space-y-4 pt-6">
            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            ) : null}

            {mode === 'student' ? (
              <form onSubmit={handleStudentSubmit} className="space-y-4">
                <Input
                  label="Full name"
                  required
                  placeholder="Ananya Sharma"
                  value={studentForm.name}
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                />
                <Input
                  label="Email address"
                  type="email"
                  required
                  placeholder="ananya@example.com"
                  value={studentForm.email}
                  onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                />
                <Input
                  label="Password"
                  type="password"
                  required
                  hint="Minimum 8 characters"
                  placeholder="Create a strong password"
                  value={studentForm.password}
                  onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })}
                />

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Input
                        label="Institution invite code (optional)"
                        placeholder="e.g. TVIT-DEMO26"
                        value={studentForm.inviteCode}
                        onChange={(e) => {
                          setStudentForm({ ...studentForm, inviteCode: e.target.value });
                          setVerifiedInst(null);
                        }}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleVerifyInvite}
                      loading={verifyingCode}
                      disabled={!studentForm.inviteCode.trim()}
                    >
                      Verify
                    </Button>
                  </div>
                  {verifiedInst ? (
                    <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        {verifiedInst.name}
                      </span>
                      <Badge tone="green">{verifiedInst.code}</Badge>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      Leave blank to register as an independent student. You can join an institution anytime later.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {verifiedInst?.departments?.length ? (
                    <Select
                      label="Department"
                      value={studentForm.department}
                      onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })}
                    >
                      <option value="">Select department</option>
                      {verifiedInst.departments.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      label="Department / Stream"
                      placeholder="Computer Science"
                      value={studentForm.department}
                      onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })}
                    />
                  )}
                  <Input
                    label="Graduation year"
                    type="number"
                    min="2000"
                    max="2040"
                    value={studentForm.graduationYear}
                    onChange={(e) =>
                      setStudentForm({ ...studentForm, graduationYear: e.target.value })
                    }
                  />
                </div>

                <Button type="submit" loading={submitting} className="w-full" size="lg">
                  Create student account
                </Button>
              </form>
            ) : (
              <form onSubmit={handleInstitutionSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Institution name"
                    required
                    placeholder="Apex Engineering College"
                    value={instForm.institutionName}
                    onChange={(e) =>
                      setInstForm({ ...instForm, institutionName: e.target.value })
                    }
                  />
                  <Input
                    label="Institution code"
                    required
                    placeholder="APEX"
                    hint="Short unique identifier"
                    value={instForm.institutionCode}
                    onChange={(e) =>
                      setInstForm({
                        ...instForm,
                        institutionCode: e.target.value.toUpperCase(),
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Location"
                    placeholder="Hyderabad, India"
                    value={instForm.location}
                    onChange={(e) => setInstForm({ ...instForm, location: e.target.value })}
                  />
                  <Input
                    label="Website"
                    placeholder="https://apex.edu"
                    value={instForm.website}
                    onChange={(e) => setInstForm({ ...instForm, website: e.target.value })}
                  />
                </div>
                <Input
                  label="Administrator full name"
                  required
                  placeholder="Dr. Suresh Menon"
                  value={instForm.adminName}
                  onChange={(e) => setInstForm({ ...instForm, adminName: e.target.value })}
                />
                <Input
                  label="Administrator email"
                  type="email"
                  required
                  placeholder="admin@apex.edu"
                  value={instForm.adminEmail}
                  onChange={(e) => setInstForm({ ...instForm, adminEmail: e.target.value })}
                />
                <Input
                  label="Password"
                  type="password"
                  required
                  hint="Minimum 8 characters"
                  value={instForm.password}
                  onChange={(e) => setInstForm({ ...instForm, password: e.target.value })}
                />
                <Button type="submit" loading={submitting} className="w-full" size="lg">
                  Register institution &amp; admin
                </Button>
              </form>
            )}

            <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
