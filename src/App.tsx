import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoadingScreen } from '@/components/common';
import { DashboardLayout } from '@/components/layout';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { PublicOnlyRoute } from '@/routes/PublicOnlyRoute';

const LandingPage = lazy(() => import('@/pages/Landing/LandingPage'));
const LoginPage = lazy(() => import('@/pages/Login/LoginPage'));
const SignupPage = lazy(() => import('@/pages/Signup/SignupPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPassword/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('@/pages/ForgotPassword/ResetPasswordPage'));
const AuthCallbackPage = lazy(() => import('@/pages/AuthCallback/AuthCallbackPage'));
const LegalPage = lazy(() => import('@/pages/Legal/LegalPage'));

const DashboardOverview = lazy(() => import('@/pages/Dashboard/DashboardOverview'));
const PlayGamePage = lazy(() => import('@/pages/Dashboard/PlayGamePage'));
const GameModesPage = lazy(() => import('@/pages/Dashboard/GameModesPage'));
const LeaderboardPage = lazy(() => import('@/pages/Dashboard/LeaderboardPage'));
const AchievementsPage = lazy(() => import('@/pages/Dashboard/AchievementsPage'));
const StatisticsPage = lazy(() => import('@/pages/Dashboard/StatisticsPage'));
const ProfilePage = lazy(() => import('@/pages/Profile/ProfilePage'));
const SettingsPage = lazy(() => import('@/pages/Settings/SettingsPage'));

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<LoadingScreen />}>
          <Routes>
            {/* Public Marketing & Legal */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/terms" element={<LegalPage kind="terms" />} />
            <Route path="/privacy" element={<LegalPage kind="privacy" />} />

            {/* OAuth & Password Reset */}
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Auth Pages (redirect authenticated users to dashboard) */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Protected Standalone Full-Screen Game Route */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard/play" element={<PlayGamePage />} />

              {/* Protected Dashboard */}
              <Route path="/dashboard" element={<DashboardLayout />}>
                <Route index element={<DashboardOverview />} />
                <Route path="modes" element={<GameModesPage />} />
                <Route path="leaderboard" element={<LeaderboardPage />} />
                <Route path="achievements" element={<AchievementsPage />} />
                <Route path="statistics" element={<StatisticsPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
