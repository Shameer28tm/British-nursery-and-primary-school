import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ClassesPage } from './pages/public/ClassesPage';
import { AdmissionsPage } from './pages/public/AdmissionsPage';
import { FacilitiesPage } from './pages/public/FacilitiesPage';
import { ContactPage } from './pages/public/ContactPage';
import { AssistantPage } from './pages/public/AssistantPage';
import { VisitPage } from './pages/public/VisitPage';
import { PrivacyPage } from './pages/public/PrivacyPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { DashboardPage } from './pages/admin/DashboardPage';
import { LeadsPage } from './pages/admin/LeadsPage';
import { LeadDetailPage } from './pages/admin/LeadDetailPage';
import { PipelinePage } from './pages/admin/PipelinePage';
import { ConversationsPage } from './pages/admin/ConversationsPage';
import { FollowupsPage } from './pages/admin/FollowupsPage';
import { CampusVisitsPage } from './pages/admin/CampusVisitsPage';
import { KnowledgeBasePage } from './pages/admin/KnowledgeBasePage';
import { AnalyticsPage } from './pages/admin/AnalyticsPage';
import { SchoolProfilePage } from './pages/admin/SchoolProfilePage';
import { IntegrationsPage } from './pages/admin/IntegrationsPage';
import { SettingsPage } from './pages/admin/SettingsPage';
import { LoadingState } from './components/ui/primitives';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
});

function ProtectedAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Verifying staff session..." />;
  if (!user) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/classes" element={<ClassesPage />} />
        <Route path="/admissions" element={<AdmissionsPage />} />
        <Route path="/facilities" element={<FacilitiesPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/visit" element={<VisitPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
      </Route>

      <Route path="/admin/login" element={<AdminLoginPage />} />

      <Route
        path="/admin"
        element={
          <ProtectedAdmin>
            <AdminLayout />
          </ProtectedAdmin>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="leads/:id" element={<LeadDetailPage />} />
        <Route path="pipeline" element={<PipelinePage />} />
        <Route path="conversations" element={<ConversationsPage />} />
        <Route path="follow-ups" element={<FollowupsPage />} />
        <Route path="campus-visits" element={<CampusVisitsPage />} />
        <Route path="knowledge-base" element={<KnowledgeBasePage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="school-profile" element={<SchoolProfilePage />} />
        <Route path="integrations" element={<IntegrationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
