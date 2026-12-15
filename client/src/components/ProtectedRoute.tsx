import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { LoadingSpinner } from './UiComponents';

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case 'citizen':
      return '/citizen';
    case 'police':
      return '/police';
    case 'lawyer':
      return '/lawyer';
    case 'admin':
      return '/admin';
  }
}

export const ProtectedRoute: React.FC<{
  allowedRoles: UserRole[];
  children: React.ReactNode;
}> = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-page">
        <LoadingSpinner label="Verifying session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  if ((user.role === 'police' || user.role === 'lawyer') && user.verificationStatus !== 'approved') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-page p-4">
        <div className="max-w-md w-full rounded-xl border border-surface-border bg-white p-6 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-navy-primary">Account Verification Pending</h2>
          <p className="mt-2 text-sm text-ink-secondary">
            Your <span className="font-medium capitalize">{user.role}</span> account currently has verification status:{' '}
            <span className="font-semibold capitalize">{user.verificationStatus}</span>. An administrator must approve
            your credentials before you can access this portal.
          </p>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('veritax_token');
              localStorage.removeItem('veritax_user');
              window.location.href = '/login';
            }}
            className="mt-5 rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy-secondary"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
