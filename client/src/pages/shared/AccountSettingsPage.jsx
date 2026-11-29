import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, Save } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';

export default function AccountSettingsPage() {
  const { user, refreshMe } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const nameMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.patch('/auth/profile', payload);
      return res.data.data;
    },
    onSuccess: async () => {
      toast.success('Account updated', 'Display name updated successfully.');
      await refreshMe();
    },
    onError: (err) => toast.error('Update failed', err.message),
  });

  const passwordMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.patch('/auth/profile', payload);
      return res.data.data;
    },
    onSuccess: () => {
      toast.success('Password updated', 'Your login password has been changed.');
      setPasswords({ currentPassword: '', newPassword: '' });
    },
    onError: (err) => toast.error('Password change failed', err.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Account Settings</h1>
        <p className="text-xs text-slate-500">Manage your display name and login security.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Details</CardTitle>
          <CardDescription>Signed in as {user?.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              nameMutation.mutate({ name });
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <Input
                label="Full name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <Button type="submit" loading={nameMutation.isPending}>
              <Save className="h-4 w-4" />
              Save name
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-slate-600" />
            Change Password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              passwordMutation.mutate(passwords);
            }}
            className="grid gap-4 sm:grid-cols-3 sm:items-end"
          >
            <Input
              label="Current password"
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
            <Input
              label="New password"
              type="password"
              required
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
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
