/**
 * Main App Component
 * Sets up routing, providers, and protected routes
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import AppShell from './components/layout/AppShell';

// Pages
import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';
import Dashboard from './pages/Dashboard';
import LeadFinder from './pages/LeadFinder';
import LeadFinderDetail from './pages/LeadFinder/LeadFinderDetail';
import Leads from './pages/Leads';
import Pipeline from './pages/Pipeline';
import Campaigns from './pages/Campaigns';
import EmailTemplates from './pages/EmailTemplates';
import AIPromptBuilder from './pages/AIPromptBuilder';
import Analytics from './pages/Analytics';
import CRM from './pages/CRM';
import Tasks from './pages/Tasks';
import Users from './pages/Users';
import Profile from './pages/Profile';
import SMTPSettings from './pages/SMTPSettings';
import OpenAISettings from './pages/OpenAISettings';
import Reports from './pages/Reports';
import CalendarPage from './pages/Calendar';
import LocalSharing from './pages/LocalSharing';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />

      {/* Protected Routes */}
      <Route path="/" element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="lead-finder" element={<LeadFinder />} />
        <Route path="lead-finder/:id" element={<LeadFinderDetail />} />
        <Route path="leads" element={<Leads />} />
        <Route path="leads/:id" element={<CRM />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="campaigns" element={<Campaigns />} />
        <Route path="templates" element={<EmailTemplates />} />
        <Route path="ai-prompt" element={<AIPromptBuilder />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="crm" element={<CRM />} />
        <Route path="reports" element={<Reports />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="users" element={<Users />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings/smtp" element={<SMTPSettings />} />
        <Route path="settings/openai" element={<OpenAISettings />} />
        <Route path="settings/local-sharing" element={<LocalSharing />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
