import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorMessage } from '../../services/api';
import { getRoleHomePath } from '../../components/ProtectedRoute';
import { ErrorAlert, SuccessAlert } from '../../components/UiComponents';
import { LanguageSelector } from '../../components/LanguageSelector';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [role, setRole] = useState<'citizen' | 'lawyer' | 'police'>('citizen');
  const [credentialId, setCredentialId] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (password.length < 8) {
      setError(t('auth.errPwdLen'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.errPwdMatch'));
      return;
    }
    if (!acceptedTerms) {
      setError(t('auth.errTerms'));
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({
        fullName,
        email,
        mobile,
        role,
        credentialId: role !== 'citizen' ? credentialId : undefined,
        organization: role !== 'citizen' ? organization : undefined,
        password,
        acceptedTerms: true,
      });

      if (result.user.role === 'citizen') {
        navigate(getRoleHomePath(result.user.role), { replace: true });
      } else {
        setSuccessMsg(result.message);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-page flex flex-col justify-center items-center p-4 py-8 relative">
      <div className="absolute top-4 right-4">
        <LanguageSelector />
      </div>
      <div className="w-full max-w-lg rounded-xl border border-surface-border bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-primary text-gold-accent border border-gold-accent/40">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-bold gold-engraved">VERITAX AI</div>
            <div className="text-xs text-ink-secondary">{t('auth.createAccountTitle')}</div>
          </div>
        </div>

        {error && (
          <div className="mb-4">
            <ErrorAlert message={error} />
          </div>
        )}
        {successMsg && (
          <div className="mb-4 space-y-3">
            <SuccessAlert message={successMsg} />
            <Link
              to="/login"
              className="inline-block rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white"
            >
              Proceed to Login
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink-main mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-main mb-1">Mobile Number</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-main mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-main mb-1">Account Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white focus:border-navy-primary focus:outline-none"
            >
              <option value="citizen">Citizen</option>
              <option value="lawyer">Lawyer / Advocate (Requires Admin Verification)</option>
              <option value="police">Police Officer (Requires Admin Verification)</option>
            </select>
            <p className="mt-1 text-xs text-ink-secondary">
              Administrator accounts cannot be self-registered publicly.
            </p>
          </div>

          {role !== 'citizen' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg bg-navy-light/50 p-3 border border-navy-primary/15">
              <div>
                <label className="block text-xs font-medium text-navy-primary mb-1">
                  {role === 'lawyer' ? 'Bar Council ID' : 'Police Badge / Service ID'}
                </label>
                <input
                  type="text"
                  value={credentialId}
                  onChange={(e) => setCredentialId(e.target.value)}
                  required
                  className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-navy-primary mb-1">
                  {role === 'lawyer' ? 'Law Firm / Chambers' : 'Station / Precinct'}
                </label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  required
                  className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink-main mb-1">Password (min 8 chars)</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-main mb-1">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-2 text-xs text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 rounded border-surface-border text-navy-primary"
            />
            <span>
              I agree to the VERITAX AI Terms of Service and acknowledge that AI outputs are informational drafts and do
              not constitute official legal advice or judicial decisions.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-navy-primary py-2.5 text-sm font-semibold text-white hover:bg-navy-secondary disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-ink-secondary">
          {t('auth.alreadyAccount')}{' '}
          <Link to="/login" className="font-medium text-navy-primary hover:underline">
            {t('auth.signInLink')}
          </Link>
        </div>
      </div>
    </div>
  );
};
