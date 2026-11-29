import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  BookOpen,
  Brain,
  Briefcase,
  Building2,
  CheckCheck,
  Compass,
  FileText,
  GraduationCap,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Badge from '../ui/Badge';

const NAV_BY_ROLE = {
  STUDENT: [
    { label: 'Dashboard', to: '/student', icon: LayoutDashboard, end: true },
    { label: 'Job Discovery', to: '/student/jobs', icon: Briefcase },
    { label: 'Applications', to: '/student/applications', icon: Kanban },
    { label: 'Skill Preparation', to: '/student/preparation', icon: BookOpen },
    { label: 'Interview Journal', to: '/student/interviews', icon: MessageSquareText },
    { label: 'AI & Readiness', to: '/student/intelligence', icon: Brain },
    { label: 'Campus Drives', to: '/student/drives', icon: Building2 },
    { label: 'Profile & Settings', to: '/student/profile', icon: UserCircle2 },
  ],
  PLACEMENT_OFFICER: [
    { label: 'Placement Analytics', to: '/officer', icon: LayoutDashboard, end: true },
    { label: 'Student Directory', to: '/officer/students', icon: GraduationCap },
    { label: 'Recruitment Drives', to: '/officer/drives', icon: Building2 },
    { label: 'Skill-Gap Reports', to: '/officer/skill-gaps', icon: Sparkles },
    { label: 'Account Settings', to: '/officer/settings', icon: Settings },
  ],
  INSTITUTION_ADMIN: [
    { label: 'Institution Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Placement Officers', to: '/admin/officers', icon: Users },
    { label: 'Institution Settings', to: '/admin/settings', icon: Building2 },
    { label: 'Audit Logs', to: '/admin/audit-logs', icon: FileText },
    { label: 'Account Settings', to: '/admin/account', icon: Settings },
  ],
};

const ROLE_LABELS = {
  STUDENT: 'Student',
  PLACEMENT_OFFICER: 'Placement Officer',
  INSTITUTION_ADMIN: 'Institution Admin',
};

export default function AppShell() {
  const { user, institution, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || [];

  const notifQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
    refetchInterval: 60000,
  });

  const readOneMutation = useMutation({
    mutationFn: async (id) => (await api.patch(`/notifications/${id}/read`)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const readAllMutation = useMutation({
    mutationFn: async () => (await api.post('/notifications/read-all')).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out', 'Your session has been ended safely.');
    navigate('/login');
  };

  const notifications = notifQuery.data?.notifications || [];
  const unreadCount = notifQuery.data?.unreadCount || 0;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-900 text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-white">CareerPilot</p>
            <p className="text-[11px] text-slate-400">Placement Intelligence</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b border-slate-800/80 px-4 py-3">
        <div className="rounded-lg bg-slate-800/70 px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            {institution ? 'Institution Tenant' : 'Workspace Mode'}
          </p>
          <p className="mt-0.5 truncate text-xs font-semibold text-white">
            {institution ? institution.name : 'Independent Student'}
          </p>
          {institution?.code ? (
            <p className="mt-0.5 text-[11px] text-indigo-300">Code: {institution.code}</p>
          ) : null}
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-300">
            {user?.name?.slice(0, 2).toUpperCase() || 'CP'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
              Prepare Smarter. Apply Strategically. Improve Continuously.
            </span>
          </div>

          <div className="relative flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              ) : null}
            </button>

            <Badge tone="indigo">
              <ShieldCheck className="h-3 w-3" />
              {ROLE_LABELS[user?.role] || user?.role}
            </Badge>
            {institution ? (
              <Badge tone="slate" className="hidden sm:inline-flex">
                {institution.code}
              </Badge>
            ) : null}

            {notifOpen ? (
              <div className="absolute right-0 top-11 z-50 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-3 shadow-elevated">
                <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-semibold text-slate-900">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => readAllMutation.mutate()}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                    >
                      <CheckCheck className="h-3 w-3" />
                      Mark all read
                    </button>
                  ) : null}
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {!notifications.length ? (
                    <p className="py-6 text-center text-xs text-slate-500">All caught up!</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        onClick={() => {
                          if (!n.isRead) readOneMutation.mutate(n._id);
                          setNotifOpen(false);
                          if (n.linkUrl) navigate(n.linkUrl);
                        }}
                        className={`cursor-pointer rounded-lg border p-2.5 text-xs transition-colors ${
                          n.isRead
                            ? 'border-slate-100 bg-white text-slate-500'
                            : 'border-indigo-100 bg-indigo-50/50 text-slate-900'
                        }`}
                      >
                        <p className="font-semibold">{n.title}</p>
                        <p className="mt-0.5 text-[11px] opacity-80">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
