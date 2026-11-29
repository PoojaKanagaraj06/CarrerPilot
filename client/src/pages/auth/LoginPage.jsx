import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, KeyRound, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';

const DEMO_ACCOUNTS = [
  { label: 'Campus Student', email: 'ananya.student@techvista.edu', role: 'STUDENT' },
  { label: 'Independent Student', email: 'vikram.indie@example.com', role: 'STUDENT' },
  { label: 'Placement Officer', email: 'officer@techvista.edu', role: 'OFFICER' },
  { label: 'Institution Admin', email: 'admin@techvista.edu', role: 'ADMIN' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await login({ email, password });
      toast.success('Welcome back', `Signed in as ${data.user.name}`);
      const target =
        data.user.role === 'INSTITUTION_ADMIN'
          ? '/admin'
          : data.user.role === 'PLACEMENT_OFFICER'
          ? '/officer'
          : '/student';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('CareerPilot@123');
    setError('');
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm">
            <Compass className="h-5 w-5 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in to CareerPilot</h1>
          <p className="mt-1 text-sm text-slate-500">
            Smart Placement &amp; Internship Intelligence Platform
          </p>
        </div>

        <Card>
          <CardContent className="space-y-5 pt-6">
            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                required
                placeholder="you@institution.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <div className="space-y-1">
                <Input
                  label="Password"
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div className="flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              <Button type="submit" loading={submitting} className="w-full" size="lg">
                <KeyRound className="h-4 w-4" />
                Sign in
              </Button>
            </form>

            <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
              New to CareerPilot?{' '}
              <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
                Create an account
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="border-indigo-100 bg-indigo-50/40">
          <CardContent className="p-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-indigo-950">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              Development Demo Quick-Fill (Password: CareerPilot@123)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="rounded-lg border border-indigo-200/80 bg-white px-2.5 py-2 text-left transition-colors hover:border-indigo-400 hover:bg-indigo-50/50"
                >
                  <p className="text-xs font-semibold text-slate-800">{acc.label}</p>
                  <p className="truncate text-[11px] text-slate-500">{acc.email}</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
