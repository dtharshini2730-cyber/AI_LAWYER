import React, { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  Activity,
  BadgeCheck,
  LayoutDashboard,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/Layout';
import { ErrorAlert, LoadingSpinner, StatusBadge, SuccessAlert } from '../../components/UiComponents';
import { useLanguage } from '../../context/LanguageContext';
import { api, extractErrorMessage } from '../../services/api';
import { AuditLogItem, User } from '../../types';

export const AdminPortal: React.FC = () => {
  const { t } = useLanguage();
  const navItems: NavItem[] = [
    { label: t('nav.overview'), path: '/admin', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: t('nav.users'), path: '/admin/users', icon: <Users className="w-4 h-4" /> },
    { label: t('nav.roles'), path: '/admin/roles', icon: <Shield className="w-4 h-4" /> },
    { label: t('nav.verifyLawyers'), path: '/admin/verify-lawyers', icon: <BadgeCheck className="w-4 h-4" /> },
    { label: t('nav.verifyPolice'), path: '/admin/verify-police', icon: <BadgeCheck className="w-4 h-4" /> },
    { label: t('nav.auditLogs'), path: '/admin/audit-logs', icon: <Activity className="w-4 h-4" /> },
    { label: t('nav.settings'), path: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <DashboardLayout
      title={t('portal.adminTitle')}
      subtitle={t('portal.adminSub')}
      navItems={navItems}
    >
      <Routes>
        <Route index element={<AdminOverview />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="roles" element={<AdminRoles />} />
        <Route path="verify-lawyers" element={<AdminVerification role="lawyer" />} />
        <Route path="verify-police" element={<AdminVerification role="police" />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
        <Route path="settings" element={<AdminSettings />} />
      </Routes>
    </DashboardLayout>
  );
};

const AdminOverview: React.FC = () => {
  const [metrics, setMetrics] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/usage')
      .then((res) => setMetrics(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!metrics) return null;

  const cards = [
    { label: 'Registered Users', value: metrics.users },
    { label: 'Pending Verifications', value: metrics.pendingVerifications },
    { label: 'Courtroom Simulations', value: metrics.simulations },
    { label: 'Complaints', value: metrics.complaints },
    { label: 'Cases', value: metrics.cases },
    { label: 'Documents', value: metrics.documents },
    { label: 'Evidence Files', value: metrics.evidence },
    { label: 'AI Conversations', value: metrics.conversations },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-surface-border bg-white p-5">
        <h2 className="text-base font-bold gold-engraved">Live Database Usage Metrics</h2>
        <p className="text-xs text-ink-secondary mt-0.5">
          All counts below are queried directly from MongoDB collections.
        </p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-surface-border bg-white p-4">
            <div className="text-xs text-ink-secondary">{c.label}</div>
            <div className="text-2xl font-bold text-navy-primary mt-1">{c.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const AdminUsers: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/users', {
        params: {
          ...(roleFilter ? { role: roleFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setUsers(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [roleFilter]);

  const toggleStatus = async (u: User) => {
    try {
      const next = u.status === 'active' ? 'inactive' : 'active';
      await api.patch(`/users/${u._id || u.id}/status`, { status: next });
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="rounded-xl border border-surface-border bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-1.5 text-sm"
          />
          <button type="button" onClick={load} className="rounded-lg bg-navy-primary px-3 py-1.5 text-xs text-white">
            Search
          </button>
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-surface-border px-3 py-1.5 text-sm bg-white"
        >
          <option value="">All Roles</option>
          <option value="citizen">Citizen</option>
          <option value="lawyer">Lawyer</option>
          <option value="police">Police</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="rounded-xl border border-surface-border bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Verification</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {users.map((u) => (
                <tr key={u._id || u.id}>
                  <td className="px-5 py-3">
                    <div className="font-medium">{u.fullName}</div>
                    <div className="text-xs text-ink-secondary">{u.email}</div>
                  </td>
                  <td className="px-5 py-3 capitalize">{u.role}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={u.verificationStatus} />
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleStatus(u)}
                      className="rounded border border-surface-border px-3 py-1 text-xs font-medium hover:bg-surface-page"
                    >
                      {u.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const AdminRoles: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await api.get('/users');
    setUsers(res.data.data);
  };

  useEffect(() => {
    load();
  }, []);

  const changeRole = async (id: string, role: string) => {
    await api.patch(`/users/${id}/role`, { role });
    setMsg('User role updated.');
    load();
  };

  return (
    <div className="space-y-4">
      {msg && <SuccessAlert message={msg} />}
      <div className="rounded-xl border border-surface-border bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
            <tr>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Current Role</th>
              <th className="px-5 py-3">Assign Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {users.map((u) => (
              <tr key={u._id || u.id}>
                <td className="px-5 py-3">
                  <div className="font-medium">{u.fullName}</div>
                  <div className="text-xs text-ink-secondary">{u.email}</div>
                </td>
                <td className="px-5 py-3 capitalize">{u.role}</td>
                <td className="px-5 py-3">
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(String(u._id || u.id), e.target.value)}
                    className="rounded border border-surface-border px-2.5 py-1 text-xs bg-white"
                  >
                    <option value="citizen">Citizen</option>
                    <option value="lawyer">Lawyer</option>
                    <option value="police">Police</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const AdminVerification: React.FC<{ role: 'lawyer' | 'police' }> = ({ role }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await api.get('/users', { params: { role } });
    setUsers(res.data.data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [role]);

  const setStatus = async (id: string, verificationStatus: 'approved' | 'rejected' | 'pending') => {
    await api.patch(`/users/${id}/verification`, { verificationStatus });
    load();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="rounded-xl border border-surface-border bg-white overflow-x-auto">
      <div className="border-b border-surface-border px-5 py-3 font-semibold text-sm text-navy-primary capitalize">
        {role} Credential Verification
      </div>
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
          <tr>
            <th className="px-5 py-3">Applicant</th>
            <th className="px-5 py-3">Credential ID</th>
            <th className="px-5 py-3">Organization</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3 text-right">Decision</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-border">
          {users.map((u) => (
            <tr key={u._id || u.id}>
              <td className="px-5 py-3">
                <div className="font-medium">{u.fullName}</div>
                <div className="text-xs text-ink-secondary">{u.email}</div>
              </td>
              <td className="px-5 py-3 font-mono text-xs">{u.credentialId || '—'}</td>
              <td className="px-5 py-3 text-ink-secondary">{u.organization || '—'}</td>
              <td className="px-5 py-3">
                <StatusBadge status={u.verificationStatus} />
              </td>
              <td className="px-5 py-3 text-right space-x-2">
                <button
                  type="button"
                  onClick={() => setStatus(String(u._id || u.id), 'approved')}
                  className="rounded bg-status-success px-2.5 py-1 text-xs font-medium text-white"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => setStatus(String(u._id || u.id), 'rejected')}
                  className="rounded border border-status-error/40 px-2.5 py-1 text-xs font-medium text-status-error"
                >
                  Reject
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const AdminAuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/audit-logs')
      .then((res) => setLogs(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="rounded-xl border border-surface-border bg-white overflow-x-auto">
      <div className="border-b border-surface-border px-5 py-3 font-semibold text-sm text-navy-primary">
        System Audit Logs (Read-Only)
      </div>
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
          <tr>
            <th className="px-5 py-3">Timestamp</th>
            <th className="px-5 py-3">Actor</th>
            <th className="px-5 py-3">Action</th>
            <th className="px-5 py-3">Target</th>
            <th className="px-5 py-3">Result</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-border">
          {logs.map((l) => (
            <tr key={l._id}>
              <td className="px-5 py-2.5 text-xs text-ink-secondary">
                {new Date(l.timestamp).toLocaleString()}
              </td>
              <td className="px-5 py-2.5">
                <div className="text-xs font-medium">{l.actorEmail}</div>
                <div className="text-[11px] text-ink-secondary capitalize">{l.actorRole}</div>
              </td>
              <td className="px-5 py-2.5 font-mono text-xs">{l.action}</td>
              <td className="px-5 py-2.5 text-xs text-ink-secondary">{l.targetType}</td>
              <td className="px-5 py-2.5">
                <StatusBadge status={l.result} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const AdminSettings: React.FC = () => {
  const [settings, setSettings] = useState<any>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.get('/admin/settings').then((res) => setSettings(res.data.data));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.patch('/admin/settings', {
      allowLawyerRegistration: settings.allowLawyerRegistration,
      allowPoliceRegistration: settings.allowPoliceRegistration,
      defaultAiLanguage: settings.defaultAiLanguage,
    });
    setSettings(res.data.data);
    setMsg('Platform settings saved.');
  };

  if (!settings) return <LoadingSpinner />;

  return (
    <form onSubmit={save} className="max-w-xl rounded-xl border border-surface-border bg-white p-6 space-y-4">
      <h3 className="text-base font-semibold text-navy-primary">Platform Governance Settings</h3>
      {msg && <SuccessAlert message={msg} />}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={settings.allowLawyerRegistration}
          onChange={(e) => setSettings({ ...settings, allowLawyerRegistration: e.target.checked })}
        />
        <span>Allow public Lawyer registration (requires admin verification)</span>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={settings.allowPoliceRegistration}
          onChange={(e) => setSettings({ ...settings, allowPoliceRegistration: e.target.checked })}
        />
        <span>Allow public Police registration (requires admin verification)</span>
      </label>
      <div>
        <label className="block text-sm font-medium mb-1">Default AI Language</label>
        <select
          value={settings.defaultAiLanguage}
          onChange={(e) => setSettings({ ...settings, defaultAiLanguage: e.target.value })}
          className="rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
        >
          <option value="en">English</option>
          <option value="ta">தமிழ் (Tamil)</option>
          <option value="te">తెలుగు (Telugu)</option>
          <option value="hi">हिन्दी (Hindi)</option>
        </select>
      </div>
      <button type="submit" className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white">
        Save Settings
      </button>
    </form>
  );
};
