import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { LanguageSelector } from './LanguageSelector';
import { StatusBadge } from './UiComponents';

export const ProfileSection: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  if (!user) return null;

  return (
    <div className="max-w-2xl rounded-xl border border-surface-border bg-white p-6 space-y-4">
      <h2 className="text-base font-semibold text-navy-primary border-b border-surface-border pb-3">
        {t('profile.title')}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div>
          <div className="text-xs text-ink-secondary">Full Name</div>
          <div className="font-medium text-ink-main mt-0.5">{user.fullName}</div>
        </div>
        <div>
          <div className="text-xs text-ink-secondary">Email Address</div>
          <div className="font-medium text-ink-main mt-0.5">{user.email}</div>
        </div>
        <div>
          <div className="text-xs text-ink-secondary">Mobile Number</div>
          <div className="font-medium text-ink-main mt-0.5">{user.mobile}</div>
        </div>
        <div>
          <div className="text-xs text-ink-secondary">Assigned Role</div>
          <div className="mt-1">
            <StatusBadge status={user.role} />
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-secondary">Account Status</div>
          <div className="mt-1">
            <StatusBadge status={user.status} />
          </div>
        </div>
        <div>
          <div className="text-xs text-ink-secondary">Verification Status</div>
          <div className="mt-1">
            <StatusBadge status={user.verificationStatus} />
          </div>
        </div>
        {user.credentialId && (
          <div>
            <div className="text-xs text-ink-secondary">Credential / Bar / Badge ID</div>
            <div className="font-medium text-ink-main mt-0.5">{user.credentialId}</div>
          </div>
        )}
        {user.organization && (
          <div>
            <div className="text-xs text-ink-secondary">Organization / Precinct</div>
            <div className="font-medium text-ink-main mt-0.5">{user.organization}</div>
          </div>
        )}
      </div>

      <div className="border-t border-surface-border pt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-navy-primary">{t('profile.languagePref')}</div>
          <div className="text-xs text-ink-secondary">English, தமிழ், తెలుగు, हिन्दी</div>
        </div>
        <LanguageSelector />
      </div>
    </div>
  );
};
