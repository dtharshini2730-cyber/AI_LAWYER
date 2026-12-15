import React from 'react';
import { Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS, SupportedLanguage } from '../i18n/translations';
import { useLanguage } from '../context/LanguageContext';

export const LanguageSelector: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <Globe className="w-4 h-4 text-ink-secondary shrink-0" />
      <select
        aria-label="Language"
        value={language}
        onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
        className="rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-xs font-medium text-ink-main focus:border-navy-primary focus:outline-none"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.nativeLabel}
          </option>
        ))}
      </select>
    </div>
  );
};
