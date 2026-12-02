import { MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import { LoadingState } from './components/common/States';
import AppLayout from './components/layout/AppLayout';

const Landing = lazy(() => import('./pages/Landing'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CentresPage = lazy(() => import('./pages/CentresPage'));
const CentreDetailPage = lazy(() => import('./pages/CentreDetailPage'));
const UploadPage = lazy(() => import('./pages/UploadPage'));
const AlertsPage = lazy(() => import('./pages/AlertsPage'));

function PageFallback() {
  return (
    <div className="bg-paper text-ink flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-md">
        <LoadingState label="Loading view…" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/centres" element={<CentresPage />} />
                <Route path="/centres/:id" element={<CentreDetailPage />} />
                <Route path="/upload" element={<UploadPage />} />
                <Route path="/alerts" element={<AlertsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </MotionConfig>
  );
}
