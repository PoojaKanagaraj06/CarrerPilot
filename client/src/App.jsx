import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/layout/AppShell';
import { ProtectedRoute, getHomeRouteForRole } from './components/layout/ProtectedRoute';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';

import StudentWorkspacePage from './pages/student/StudentWorkspacePage';
import StudentProfilePage from './pages/student/StudentProfilePage';
import JobDiscoveryPage from './pages/student/JobDiscoveryPage';
import ApplicationsTrackerPage from './pages/student/ApplicationsTrackerPage';
import PreparationTrackerPage from './pages/student/PreparationTrackerPage';
import InterviewJournalPage from './pages/student/InterviewJournalPage';
import AiIntelligencePage from './pages/student/AiIntelligencePage';
import StudentDrivesPage from './pages/student/StudentDrivesPage';

import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import OfficersPage from './pages/admin/OfficersPage';
import InstitutionSettingsPage from './pages/admin/InstitutionSettingsPage';
import AuditLogsPage from './pages/admin/AuditLogsPage';

import OfficerWorkspacePage from './pages/officer/OfficerWorkspacePage';
import OfficerStudentsPage from './pages/officer/OfficerStudentsPage';
import OfficerDrivesPage from './pages/officer/OfficerDrivesPage';
import OfficerSkillGapPage from './pages/officer/OfficerSkillGapPage';

import AccountSettingsPage from './pages/shared/AccountSettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RootRedirect() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomeRouteForRole(user.role)} replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Student Portal */}
              <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
                <Route element={<AppShell />}>
                  <Route path="/student" element={<StudentWorkspacePage />} />
                  <Route path="/student/jobs" element={<JobDiscoveryPage />} />
                  <Route path="/student/applications" element={<ApplicationsTrackerPage />} />
                  <Route path="/student/preparation" element={<PreparationTrackerPage />} />
                  <Route path="/student/interviews" element={<InterviewJournalPage />} />
                  <Route path="/student/intelligence" element={<AiIntelligencePage />} />
                  <Route path="/student/drives" element={<StudentDrivesPage />} />
                  <Route path="/student/profile" element={<StudentProfilePage />} />
                </Route>
              </Route>

              {/* Placement Officer Portal */}
              <Route element={<ProtectedRoute allowedRoles={['PLACEMENT_OFFICER']} />}>
                <Route element={<AppShell />}>
                  <Route path="/officer" element={<OfficerWorkspacePage />} />
                  <Route path="/officer/students" element={<OfficerStudentsPage />} />
                  <Route path="/officer/drives" element={<OfficerDrivesPage />} />
                  <Route path="/officer/skill-gaps" element={<OfficerSkillGapPage />} />
                  <Route path="/officer/settings" element={<AccountSettingsPage />} />
                </Route>
              </Route>

              {/* Institution Admin Portal */}
              <Route element={<ProtectedRoute allowedRoles={['INSTITUTION_ADMIN']} />}>
                <Route element={<AppShell />}>
                  <Route path="/admin" element={<AdminOverviewPage />} />
                  <Route path="/admin/officers" element={<OfficersPage />} />
                  <Route path="/admin/settings" element={<InstitutionSettingsPage />} />
                  <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
                  <Route path="/admin/account" element={<AccountSettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
