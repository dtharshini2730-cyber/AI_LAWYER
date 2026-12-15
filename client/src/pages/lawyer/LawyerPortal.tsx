import React, { useEffect, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  FilePlus,
  FileSearch,
  Gavel,
  LayoutDashboard,
  Scale,
  Search,
  ShieldAlert,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/Layout';
import { ProfileSection } from '../../components/ProfileSection';
import {
  ConfirmModal,
  EmptyState,
  ErrorAlert,
  LoadingSpinner,
  StatusBadge,
  SuccessAlert,
} from '../../components/UiComponents';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { api, extractErrorMessage } from '../../services/api';
import { CaseRecord, ClientRecord } from '../../types';
import { CourtroomSimulator } from '../courtroom/CourtroomSimulator';

export const LawyerPortal: React.FC = () => {
  const { t } = useLanguage();
  const navItems: NavItem[] = [
    { label: t('nav.overview'), path: '/lawyer', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: t('nav.clients'), path: '/lawyer/clients', icon: <Users className="w-4 h-4" /> },
    { label: t('nav.cases'), path: '/lawyer/cases', icon: <Briefcase className="w-4 h-4" /> },
    { label: t('nav.research'), path: '/lawyer/research', icon: <Search className="w-4 h-4" /> },
    { label: t('nav.docAnalysis'), path: '/lawyer/analysis', icon: <FileSearch className="w-4 h-4" /> },
    { label: t('nav.docGenerator'), path: '/lawyer/generator', icon: <FilePlus className="w-4 h-4" /> },
    { label: t('nav.bail'), path: '/lawyer/bail', icon: <ShieldAlert className="w-4 h-4" /> },
    { label: t('nav.courtroom'), path: '/lawyer/courtroom', icon: <Gavel className="w-4 h-4" /> },
    { label: t('nav.profile'), path: '/lawyer/profile', icon: <UserIcon className="w-4 h-4" /> },
  ];

  return (
    <DashboardLayout
      title={t('portal.lawyerTitle')}
      subtitle={t('portal.lawyerSub')}
      navItems={navItems}
    >
      <Routes>
        <Route index element={<LawyerOverview />} />
        <Route path="clients" element={<LawyerClients />} />
        <Route path="cases" element={<LawyerCases />} />
        <Route path="research" element={<LawyerResearch />} />
        <Route path="analysis" element={<LawyerDocAnalysis />} />
        <Route path="generator" element={<LawyerDocGenerator />} />
        <Route path="bail" element={<LawyerBailAssistance />} />
        <Route path="courtroom" element={<CourtroomSimulator />} />
        <Route path="profile" element={<ProfileSection />} />
      </Routes>
    </DashboardLayout>
  );
};

const LawyerOverview: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/clients'), api.get('/cases')])
      .then(([cl, ca]) => {
        setClients(cl.data.data);
        setCases(ca.data.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-surface-border bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold gold-engraved">Welcome, {user?.fullName}</h2>
          <p className="text-sm text-ink-secondary mt-1">
            {user?.organization || 'Legal Practice'} • Bar ID: {user?.credentialId || 'Verified'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('/lawyer/courtroom')}
            className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy-secondary"
          >
            Launch Courtroom Simulator
          </button>
          <button
            type="button"
            onClick={() => navigate('/lawyer/cases')}
            className="rounded-lg border border-navy-primary/30 bg-navy-light px-4 py-2 text-sm font-medium text-navy-primary"
          >
            Manage Cases
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-surface-border bg-white p-4">
          <div className="text-xs text-ink-secondary">Active Clients</div>
          <div className="text-2xl font-bold text-navy-primary mt-1">{clients.length}</div>
        </div>
        <div className="rounded-xl border border-surface-border bg-white p-4">
          <div className="text-xs text-ink-secondary">Total Cases</div>
          <div className="text-2xl font-bold text-navy-primary mt-1">{cases.length}</div>
        </div>
        <div className="rounded-xl border border-surface-border bg-white p-4">
          <div className="text-xs text-ink-secondary">Upcoming Hearings</div>
          <div className="text-2xl font-bold text-navy-primary mt-1">
            {cases.filter((c) => Boolean(c.hearingDate)).length}
          </div>
        </div>
      </div>
    </div>
  );
};

const LawyerClients: React.FC = () => {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientRecord | null>(null);

  const load = async (q = search) => {
    setLoading(true);
    try {
      const res = await api.get('/clients', { params: q ? { search: q } : {} });
      setClients(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load('');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await api.patch(`/clients/${editingId}`, { fullName, email, mobile, address, notes });
      } else {
        await api.post('/clients', { fullName, email, mobile, address, notes });
      }
      setFullName('');
      setEmail('');
      setMobile('');
      setAddress('');
      setNotes('');
      setEditingId(null);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const startEdit = (c: ClientRecord) => {
    setEditingId(c._id);
    setFullName(c.fullName);
    setEmail(c.email);
    setMobile(c.mobile);
    setAddress(c.address || '');
    setNotes(c.notes || '');
  };

  return (
    <div className="space-y-6">
      {error && <ErrorAlert message={error} />}

      <form onSubmit={handleSubmit} className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
        <h3 className="text-base font-semibold text-navy-primary">
          {editingId ? 'Edit Client' : 'Add New Client'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Mobile"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Address (optional)"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white">
            {editingId ? 'Update Client' : 'Add Client'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setFullName('');
                setEmail('');
                setMobile('');
                setAddress('');
                setNotes('');
              }}
              className="rounded-lg border border-surface-border px-4 py-2 text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="rounded-xl border border-surface-border bg-white overflow-hidden">
        <div className="border-b border-surface-border px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-semibold text-sm text-navy-primary">Client Directory</span>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search clients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border border-surface-border px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => load(search)}
              className="rounded-lg bg-navy-light px-3 py-1.5 text-xs font-medium text-navy-primary"
            >
              Search
            </button>
          </div>
        </div>
        {loading ? (
          <LoadingSpinner />
        ) : clients.length === 0 ? (
          <div className="p-6 text-sm text-ink-secondary">No clients found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Mobile</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {clients.map((c) => (
                  <tr key={c._id}>
                    <td className="px-5 py-3 font-medium">{c.fullName}</td>
                    <td className="px-5 py-3 text-ink-secondary">{c.email}</td>
                    <td className="px-5 py-3 text-ink-secondary">{c.mobile}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        className="rounded border border-surface-border px-2.5 py-1 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="rounded border border-status-error/30 px-2.5 py-1 text-xs text-status-error"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Client"
        message={`Delete client record for "${deleteTarget?.fullName}"?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteTarget) {
            await api.delete(`/clients/${deleteTarget._id}`);
            setDeleteTarget(null);
            load();
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

const LawyerCases: React.FC = () => {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [title, setTitle] = useState('');
  const [caseNumber, setCaseNumber] = useState('');
  const [clientId, setClientId] = useState('');
  const [category, setCategory] = useState('Civil Litigation');
  const [courtName, setCourtName] = useState('');
  const [hearingDate, setHearingDate] = useState('');
  const [description, setDescription] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [ca, cl] = await Promise.all([
        api.get('/cases', { params: statusFilter !== 'all' ? { status: statusFilter } : {} }),
        api.get('/clients'),
      ]);
      setCases(ca.data.data);
      setClients(cl.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/cases', {
        title,
        caseNumber,
        clientId: clientId || undefined,
        category,
        courtName,
        hearingDate: hearingDate || undefined,
        description,
      });
      setTitle('');
      setCaseNumber('');
      setCourtName('');
      setHearingDate('');
      setDescription('');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    await api.patch(`/cases/${id}`, { status });
    load();
  };

  return (
    <div className="space-y-6">
      {error && <ErrorAlert message={error} />}

      <form onSubmit={handleCreate} className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
        <h3 className="text-base font-semibold text-navy-primary">Create New Case</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Case Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Case Number / Ref"
            value={caseNumber}
            onChange={(e) => setCaseNumber(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <select
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
          >
            <option value="">Select Client (Optional)</option>
            {clients.map((cl) => (
              <option key={cl._id} value={cl._id}>
                {cl.fullName}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Court Name"
            value={courtName}
            onChange={(e) => setCourtName(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={hearingDate}
            onChange={(e) => setHearingDate(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={2}
          placeholder="Case description & key notes..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white">
          Create Case
        </button>
      </form>

      <div className="rounded-xl border border-surface-border bg-white overflow-hidden">
        <div className="border-b border-surface-border px-5 py-3 flex items-center justify-between">
          <span className="font-semibold text-sm text-navy-primary">Case Docket</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-surface-border px-2.5 py-1 text-xs bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="pending_hearing">Pending Hearing</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        {loading ? (
          <LoadingSpinner />
        ) : cases.length === 0 ? (
          <div className="p-6 text-sm text-ink-secondary">No cases found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
                <tr>
                  <th className="px-5 py-3">Case</th>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Court</th>
                  <th className="px-5 py-3">Hearing Date</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {cases.map((c) => (
                  <tr key={c._id}>
                    <td className="px-5 py-3">
                      <div className="font-medium">{c.title}</div>
                      <div className="text-xs text-ink-secondary">{c.caseNumber} • {c.category}</div>
                    </td>
                    <td className="px-5 py-3 text-ink-secondary">
                      {typeof c.clientId === 'object' && c.clientId ? c.clientId.fullName : '—'}
                    </td>
                    <td className="px-5 py-3 text-ink-secondary">{c.courtName || '—'}</td>
                    <td className="px-5 py-3 text-ink-secondary">
                      {c.hearingDate ? new Date(c.hearingDate).toLocaleDateString() : 'Not set'}
                    </td>
                    <td className="px-5 py-3">
                      <select
                        value={c.status}
                        onChange={(e) => handleStatusChange(c._id, e.target.value)}
                        className="rounded border border-surface-border px-2 py-1 text-xs bg-white"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="pending_hearing">Pending Hearing</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const LawyerResearch: React.FC = () => (
  <div className="rounded-xl border border-surface-border bg-white p-6 space-y-4">
    <div className="flex items-center gap-2 text-navy-primary font-semibold">
      <Scale className="w-5 h-5" />
      <span>Legal Research (Prototype Notice)</span>
    </div>
    <p className="text-sm text-ink-secondary">
      This module is configured as a limited research prototype. An external verified statutory/case-law database API is
      not connected in this local environment, so VERITAX AI does not fabricate citations or case law judgments.
    </p>
    <p className="text-xs text-ink-secondary">
      You can use the AI Courtroom Simulator or Document Analysis tools to examine your own uploaded case materials.
    </p>
  </div>
);

const LawyerDocAnalysis: React.FC = () => {
  const { language } = useLanguage();
  const [documentName, setDocumentName] = useState('');
  const [documentText, setDocumentText] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/document-analysis', { documentName, documentText, language });
      setResult(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={handleAnalyze} className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
        <h3 className="text-base font-semibold text-navy-primary">Legal Document Analysis</h3>
        <input
          type="text"
          placeholder="Document Title (e.g., Service Agreement)"
          value={documentName}
          onChange={(e) => setDocumentName(e.target.value)}
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
        />
        <textarea
          rows={12}
          placeholder="Paste contract, notice, or pleading text..."
          value={documentText}
          onChange={(e) => setDocumentText(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border p-3 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {loading ? 'Analyzing...' : 'Analyze Document'}
        </button>
      </form>

      <div className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
        <h3 className="text-base font-semibold text-navy-primary">Structured Extraction & Review</h3>
        {error && <ErrorAlert message={error} />}
        {!result ? (
          <p className="text-sm text-ink-secondary">Submit document text to extract dates, parties, clauses, and issues.</p>
        ) : (
          <div className="space-y-3 text-sm">
            <div>
              <div className="font-semibold text-navy-primary text-xs uppercase mb-1">Summary</div>
              <MarkdownRenderer content={result.summary} />
            </div>
            <AnalysisList label="Parties Involved (Extracted)" items={result.partiesInvolved} />
            <AnalysisList label="Important Dates (Extracted)" items={result.importantDates} />
            <AnalysisList label="Important Clauses" items={result.importantClauses} />
            <AnalysisList label="Key Points" items={result.keyPoints} />
            <AnalysisList label="Potential Issues (AI Observation)" items={result.potentialIssues} />
          </div>
        )}
      </div>
    </div>
  );
};

const AnalysisList: React.FC<{ label: string; items: string[] }> = ({ label, items }) => (
  <div>
    <div className="font-semibold text-navy-primary text-xs uppercase">{label}</div>
    {items?.length ? (
      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-ink-main">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    ) : (
      <p className="text-xs text-ink-secondary mt-0.5">None identified.</p>
    )}
  </div>
);

const LawyerDocGenerator: React.FC = () => {
  const { language } = useLanguage();
  const [templateType, setTemplateType] = useState('Legal Notice');
  const [title, setTitle] = useState('');
  const [parties, setParties] = useState('');
  const [factsAndInstructions, setFactsAndInstructions] = useState('');
  const [draftText, setDraftText] = useState('');
  const [previewMode, setPreviewMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSavedMsg('');
    try {
      const res = await api.post('/ai/document-generator', {
        templateType,
        title,
        parties,
        factsAndInstructions,
        language,
      });
      setDraftText(res.data.data.draftText);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!draftText) return;
    await api.post('/documents/save-draft', {
      title: title || templateType,
      content: draftText,
      draftCategory: templateType,
    });
    setSavedMsg('Draft saved to your Document Vault.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={handleGenerate} className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
        <h3 className="text-base font-semibold text-navy-primary">Legal Document Generator</h3>
        <select
          value={templateType}
          onChange={(e) => setTemplateType(e.target.value)}
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
        >
          <option>Legal Notice</option>
          <option>Affidavit</option>
          <option>Petition Draft</option>
          <option>Application</option>
          <option>Agreement Draft</option>
          <option>Reply Letter</option>
        </select>
        <input
          type="text"
          placeholder="Document Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Parties Involved"
          value={parties}
          onChange={(e) => setParties(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
        />
        <textarea
          rows={6}
          placeholder="Facts, relief sought, and specific drafting instructions..."
          value={factsAndInstructions}
          onChange={(e) => setFactsAndInstructions(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border p-3 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {loading ? 'Generating Draft...' : 'Generate Draft'}
        </button>
      </form>

      <div className="rounded-xl border border-surface-border bg-white p-5 flex flex-col space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-navy-primary">Draft Output (Requires Review)</h3>
          <div className="flex items-center gap-2">
            {draftText && (
              <>
                <button
                  type="button"
                  onClick={() => setPreviewMode(!previewMode)}
                  className="rounded-lg border border-surface-border px-3 py-1 text-xs font-medium text-ink-main"
                >
                  {previewMode ? 'Edit Raw' : 'Formatted View'}
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="rounded-lg bg-navy-light px-3 py-1 text-xs font-medium text-navy-primary"
                >
                  Save to Vault
                </button>
              </>
            )}
          </div>
        </div>
        {error && <ErrorAlert message={error} />}
        {savedMsg && <SuccessAlert message={savedMsg} />}
        {previewMode && draftText ? (
          <div className="flex-1 rounded-lg border border-surface-border bg-surface-page p-4 max-h-[420px] overflow-y-auto">
            <MarkdownRenderer content={draftText} />
          </div>
        ) : (
          <textarea
            rows={15}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Generated legal draft will appear here..."
            className="flex-1 w-full rounded-lg border border-surface-border p-3 text-sm font-mono"
          />
        )}
      </div>
    </div>
  );
};

const LawyerBailAssistance: React.FC = () => {
  const { language } = useLanguage();
  const [caseTitle, setCaseTitle] = useState('');
  const [offenseCategory, setOffenseCategory] = useState('');
  const [custodyStatus, setCustodyStatus] = useState('Judicial Custody');
  const [keyFacts, setKeyFacts] = useState('');
  const [supportingGrounds, setSupportingGrounds] = useState('');
  const [guidanceText, setGuidanceText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/bail-assistance', {
        caseTitle,
        offenseCategory,
        custodyStatus,
        keyFacts,
        supportingGrounds,
        language,
      });
      setGuidanceText(res.data.data.guidanceText);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={handleSubmit} className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
        <h3 className="text-base font-semibold text-navy-primary">Bail Research & Drafting Assistance</h3>
        <p className="text-xs text-ink-secondary">
          Preliminary preparation tool only. Output does not guarantee bail or represent a judicial decision.
        </p>
        <input
          type="text"
          placeholder="Case Title / Matter"
          value={caseTitle}
          onChange={(e) => setCaseTitle(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Offense Category"
            value={offenseCategory}
            onChange={(e) => setOffenseCategory(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Custody Status"
            value={custodyStatus}
            onChange={(e) => setCustodyStatus(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={4}
          placeholder="Key facts..."
          value={keyFacts}
          onChange={(e) => setKeyFacts(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border p-3 text-sm"
        />
        <textarea
          rows={3}
          placeholder="Supporting grounds (cooperation, medical, roots in community, etc.)..."
          value={supportingGrounds}
          onChange={(e) => setSupportingGrounds(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border p-3 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {loading ? 'Preparing Notes...' : 'Generate Bail Preparation Notes'}
        </button>
      </form>

      <div className="rounded-xl border border-surface-border bg-white p-5">
        <h3 className="text-base font-semibold text-navy-primary mb-3">Preliminary Bail Notes & Checklist</h3>
        {error && <ErrorAlert message={error} />}
        {guidanceText ? (
          <MarkdownRenderer content={guidanceText} />
        ) : (
          <p className="text-sm text-ink-secondary">Enter matter details to generate preliminary bail notes.</p>
        )}
      </div>
    </div>
  );
};
