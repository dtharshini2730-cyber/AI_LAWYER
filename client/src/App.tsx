import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ProtectedRoute, getRoleHomePath } from './components/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { CitizenPortal } from './pages/citizen/CitizenPortal';
import { LawyerPortal } from './pages/lawyer/LawyerPortal';
import { PolicePortal } from './pages/police/PolicePortal';
import { AdminPortal } from './pages/admin/AdminPortal';
import { LoadingSpinner } from './components/UiComponents';

const HomeRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-page">
        <LoadingSpinner label="Loading VERITAX AI..." />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHomePath(user.role)} replace />;
};

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/citizen/*"
            element={
              <ProtectedRoute allowedRoles={['citizen']}>
                <CitizenPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lawyer/*"
            element={
              <ProtectedRoute allowedRoles={['lawyer']}>
                <LawyerPortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/police/*"
            element={
              <ProtectedRoute allowedRoles={['police']}>
                <PolicePortal />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPortal />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
