import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MailCheck } from 'lucide-react';
import api from '../../api/client';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [devToken, setDevToken] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSubmitted(true);
      if (res.data.data?.devResetToken) {
        setDevToken(res.data.data.devResetToken);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-5">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>

        <Card>
          <CardContent className="space-y-4 pt-6">
            <div>
              <h1 className="text-lg font-bold text-slate-900">Reset your password</h1>
              <p className="mt-1 text-xs text-slate-500">
                Enter the email associated with your CareerPilot account.
              </p>
            </div>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            ) : null}

            {submitted ? (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <div className="flex items-center gap-2 font-semibold">
                  <MailCheck className="h-4 w-4 text-emerald-600" />
                  Reset instructions generated
                </div>
                <p>If an account exists for {email}, you can proceed with password reset.</p>
                {devToken ? (
                  <div className="rounded-lg border border-emerald-200 bg-white p-2.5">
                    <p className="font-semibold text-slate-700">Development Reset Token:</p>
                    <code className="mt-1 block break-all text-[11px] text-indigo-700">{devToken}</code>
                    <Link
                      to={`/reset-password?token=${encodeURIComponent(devToken)}`}
                      className="mt-2 inline-block font-semibold text-indigo-600 hover:underline"
                    >
                      Continue to reset password &rarr;
                    </Link>
                  </div>
                ) : null}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="Email address"
                  type="email"
                  required
                  placeholder="you@institution.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Button type="submit" loading={submitting} className="w-full">
                  Send reset instructions
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
