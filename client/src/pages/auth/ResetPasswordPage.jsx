import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      toast.success('Password updated', 'You can now sign in with your new password.');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div>
              <h1 className="text-lg font-bold text-slate-900">Set a new password</h1>
              <p className="mt-1 text-xs text-slate-500">
                Paste your reset token and choose a new password.
              </p>
            </div>
            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            ) : null}
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Reset token"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <Input
                label="New password"
                type="password"
                required
                hint="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Button type="submit" loading={submitting} className="w-full">
                Reset password
              </Button>
            </form>
            <div className="text-center text-xs">
              <Link to="/login" className="font-medium text-indigo-600 hover:underline">
                Return to sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
