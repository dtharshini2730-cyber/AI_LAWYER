import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Scale } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorMessage } from '../../services/api';
import { getRoleHomePath } from '../../components/ProtectedRoute';
import { ErrorAlert } from '../../components/UiComponents';
import { LanguageSelector } from '../../components/LanguageSelector';

const DEMO_ACCOUNTS = [
  { role: 'Citizen', email: 'citizen@veritax.demo' },
  { role: 'Lawyer', email: 'lawyer@veritax.demo' },
  { role: 'Police', email: 'police@veritax.demo' },
  { role: 'Admin', email: 'admin@veritax.demo' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [forgotNotice, setForgotNotice] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError(t('auth.errEmpty'));
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password, rememberMe);
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-page flex flex-col justify-center items-center p-4 relative">
      <div className="absolute top-4 right-4">
        <LanguageSelector />
      </div>
      <div className="w-full max-w-md rounded-xl border border-surface-border bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-primary text-gold-accent border border-gold-accent/40">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight gold-engraved">VERITAX AI</div>
              <div className="text-xs text-ink-secondary">{t('app.tagline')}</div>
            </div>
          </div>
        </div>

        <h1 className="text-xl font-bold gold-engraved">{t('auth.signInTitle')}</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          {t('auth.signInSubtitle')}
        </p>

        {error && (
          <div className="mt-4">
            <ErrorAlert message={error} />
          </div>
        )}

        {forgotNotice && (
          <div className="mt-4 rounded-lg border border-navy-primary/20 bg-navy-light p-3 text-xs text-navy-primary">
            Password reset requests in this prototype are handled by your system administrator via User Management.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink-main mb-1">{t('auth.email')}</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-ink-secondary absolute left-3 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@organization.com"
                className="w-full rounded-lg border border-surface-border pl-9 pr-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink-main mb-1">{t('auth.password')}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-ink-secondary absolute left-3 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.password')}
                className="w-full rounded-lg border border-surface-border pl-9 pr-10 py-2 text-sm focus:border-navy-primary focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-ink-secondary hover:text-navy-primary"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-surface-border text-navy-primary"
              />
              <span>{t('auth.rememberMe')}</span>
            </label>
            <button
              type="button"
              onClick={() => setForgotNotice(!forgotNotice)}
              className="font-medium text-navy-secondary hover:text-navy-primary"
            >
              {t('auth.forgotPassword')}
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-navy-primary py-2.5 text-sm font-semibold text-white hover:bg-navy-secondary disabled:opacity-60"
          >
            {submitting ? t('auth.signingIn') : t('auth.signInBtn')}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-ink-secondary">
          {t('auth.newUser')}{' '}
          <Link to="/register" className="font-medium text-navy-primary hover:underline">
            {t('auth.createAccountLink')}
          </Link>
        </div>

        {/* Clearly labelled demonstration accounts */}
        <div className="mt-6 border-t border-surface-border pt-4">
          <div className="text-xs font-semibold text-navy-primary mb-2">
            {t('auth.demoTitle')} <code className="bg-navy-light px-1 rounded">Veritax@123</code>)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => setEmail(acc.email)}
                className="rounded-md border border-surface-border bg-surface-page px-2.5 py-1.5 text-left hover:border-navy-primary/40"
              >
                <div className="text-xs font-medium text-navy-primary">{acc.role}</div>
                <div className="text-[11px] text-ink-secondary truncate">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
