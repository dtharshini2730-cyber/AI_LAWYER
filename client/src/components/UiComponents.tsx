import React from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex items-center justify-center gap-2.5 py-10 text-ink-secondary text-sm">
    <Loader2 className="w-5 h-5 animate-spin text-navy-primary" />
    <span>{label}</span>
  </div>
);

export const ErrorAlert: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-lg border border-status-error/30 bg-red-50 px-4 py-3 text-sm text-status-error flex items-start justify-between gap-3">
    <div className="flex items-start gap-2.5">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded border border-status-error/40 bg-white px-2.5 py-1 text-xs font-medium text-status-error hover:bg-red-100"
      >
        Retry
      </button>
    )}
  </div>
);

export const SuccessAlert: React.FC<{ message: string }> = ({ message }) => (
  <div className="rounded-lg border border-status-success/30 bg-emerald-50 px-4 py-3 text-sm text-status-success flex items-center gap-2.5">
    <CheckCircle2 className="w-4 h-4 shrink-0" />
    <span>{message}</span>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="rounded-lg border border-dashed border-surface-border bg-white p-8 text-center">
    <Info className="w-6 h-6 text-navy-secondary mx-auto mb-2" />
    <h3 className="text-sm font-semibold text-ink-main">{title}</h3>
    <p className="text-sm text-ink-secondary mt-1 max-w-md mx-auto">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const normalized = status.toLowerCase();
  let cls = 'bg-navy-light text-navy-primary border-navy-primary/20';

  if (['approved', 'active', 'completed', 'success', 'closed', 'reviewed'].includes(normalized)) {
    cls = 'bg-emerald-50 text-status-success border-status-success/25';
  } else if (['pending', 'draft', 'paused', 'under_review', 'pending_hearing', 'setup'].includes(normalized)) {
    cls = 'bg-amber-50 text-status-warning border-status-warning/25';
  } else if (['rejected', 'inactive', 'failure', 'denied'].includes(normalized)) {
    cls = 'bg-red-50 text-status-error border-status-error/25';
  }

  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
};

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-surface-border bg-white p-6 shadow-lg">
        <h3 className="text-base font-semibold text-navy-primary">{title}</h3>
        <p className="mt-2 text-sm text-ink-secondary">{message}</p>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-surface-border bg-white px-4 py-2 text-sm font-medium text-ink-main hover:bg-surface-page"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-status-error px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
