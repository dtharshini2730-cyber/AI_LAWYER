import React, { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  ClipboardList,
  FileCheck,
  FolderUp,
  LayoutDashboard,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/Layout';
import { ProfileSection } from '../../components/ProfileSection';
import { EmptyState, ErrorAlert, LoadingSpinner, StatusBadge, SuccessAlert } from '../../components/UiComponents';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { api, extractErrorMessage } from '../../services/api';
import { CaseRecord, ComplaintRecord, DocumentItem, EvidenceItem } from '../../types';

export const PolicePortal: React.FC = () => {
  const { t } = useLanguage();
  const navItems: NavItem[] = [
    { label: t('nav.overview'), path: '/police', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: t('nav.complaintRecords'), path: '/police/complaints', icon: <ClipboardList className="w-4 h-4" /> },
    { label: t('nav.firDrafts'), path: '/police/fir-drafts', icon: <FileCheck className="w-4 h-4" /> },
    { label: t('nav.caseRecords'), path: '/police/cases', icon: <Briefcase className="w-4 h-4" /> },
    { label: t('nav.evidence'), path: '/police/evidence', icon: <Shield className="w-4 h-4" /> },
    { label: t('nav.docUpload'), path: '/police/documents', icon: <FolderUp className="w-4 h-4" /> },
    { label: t('nav.activity'), path: '/police/activity', icon: <Activity className="w-4 h-4" /> },
    { label: t('nav.profile'), path: '/police/profile', icon: <UserIcon className="w-4 h-4" /> },
  ];

  return (
    <DashboardLayout
      title={t('portal.policeTitle')}
      subtitle={t('portal.policeSub')}
      navItems={navItems}
    >
      <Routes>
        <Route index element={<PoliceOverview />} />
        <Route path="complaints" element={<PoliceComplaints />} />
        <Route path="fir-drafts" element={<PoliceFirDrafts />} />
        <Route path="cases" element={<PoliceCases />} />
        <Route path="evidence" element={<PoliceEvidence />} />
        <Route path="documents" element={<PoliceDocuments />} />
        <Route path="activity" element={<PoliceActivity />} />
        <Route path="profile" element={<ProfileSection />} />
      </Routes>
    </DashboardLayout>
  );
};

const PoliceOverview: React.FC = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/complaints'), api.get('/cases'), api.get('/evidence')])
      .then(([co, ca, ev]) => {
        setComplaints(co.data.data);
        setCases(ca.data.data);
        setEvidence(ev.data.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-surface-border bg-white p-6">
        <h2 className="text-lg font-bold gold-engraved">Welcome, {user?.fullName}</h2>
        <p className="text-sm text-ink-secondary mt-1">
          {user?.organization || 'Police Precinct'} • Service ID: {user?.credentialId || 'Verified'}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-surface-border bg-white p-4">
          <div className="text-xs text-ink-secondary">Submitted Complaints</div>
          <div className="text-2xl font-bold text-navy-primary mt-1">{complaints.length}</div>
        </div>
        <div className="rounded-xl border border-surface-border bg-white p-4">
          <div className="text-xs text-ink-secondary">Active Police Cases</div>
          <div className="text-2xl font-bold text-navy-primary mt-1">{cases.length}</div>
        </div>
        <div className="rounded-xl border border-surface-border bg-white p-4">
          <div className="text-xs text-ink-secondary">Evidence Records</div>
          <div className="text-2xl font-bold text-navy-primary mt-1">{evidence.length}</div>
        </div>
      </div>
    </div>
  );
};

const PoliceComplaints: React.FC = () => {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [selected, setSelected] = useState<ComplaintRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [officialNotes, setOfficialNotes] = useState('');
  const [newStatus, setNewStatus] = useState('under_review');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints', {
        params: {
          ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      setComplaints(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleUpdate = async () => {
    if (!selected) return;
    await api.patch(`/complaints/${selected._id}`, {
      status: newStatus,
      officialNotes,
      reviewStatus: 'reviewed',
    });
    setMsg('Complaint record updated.');
    setSelected(null);
    load();
  };

  return (
    <div className="space-y-5">
      {msg && <SuccessAlert message={msg} />}

      <div className="rounded-xl border border-surface-border bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search complaints..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-1.5 text-sm"
          />
          <button type="button" onClick={load} className="rounded-lg bg-navy-primary px-3 py-1.5 text-xs text-white">
            Search
          </button>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-surface-border px-3 py-1.5 text-sm bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="under_review">Under Review</option>
          <option value="fir_drafted">FIR Drafted</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : complaints.length === 0 ? (
        <EmptyState title="No submitted complaints" description="Submitted citizen complaints appear here for review." />
      ) : (
        <div className="rounded-xl border border-surface-border bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
              <tr>
                <th className="px-5 py-3">Complainant</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {complaints.map((c) => (
                <tr key={c._id}>
                  <td className="px-5 py-3 font-medium">{c.complainantName}</td>
                  <td className="px-5 py-3">{c.incidentCategory}</td>
                  <td className="px-5 py-3 text-ink-secondary">{c.incidentLocation}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(c);
                        setOfficialNotes(c.officialNotes || '');
                        setNewStatus(c.status);
                      }}
                      className="rounded border border-navy-primary/30 bg-navy-light px-3 py-1 text-xs font-medium text-navy-primary"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
          <h3 className="font-semibold text-navy-primary">Review Complaint: {selected.incidentCategory}</h3>
          <p className="text-sm text-ink-main bg-surface-page p-3 rounded-lg">{selected.incidentDescription}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Update Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
              >
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="fir_drafted">FIR Drafted</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Official Internal Notes</label>
              <input
                type="text"
                value={officialNotes}
                onChange={(e) => setOfficialNotes(e.target.value)}
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleUpdate}
              className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white"
            >
              Save Review
            </button>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-lg border border-surface-border px-4 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const PoliceFirDrafts: React.FC = () => {
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [selected, setSelected] = useState<ComplaintRecord | null>(null);
  const [firText, setFirText] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const res = await api.get('/complaints');
    setComplaints(res.data.data);
  };

  useEffect(() => {
    load();
  }, []);

  const saveFirDraft = async () => {
    if (!selected) return;
    await api.patch(`/complaints/${selected._id}`, {
      firDraftText: firText,
      status: 'fir_drafted',
      reviewStatus: 'reviewed',
    });
    setMsg('FIR draft saved (marked as draft requiring official registration).');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        Note: AI-assisted or preliminary FIR drafts here are working drafts only and are separate from officially
        registered FIR numbers.
      </div>
      {msg && <SuccessAlert message={msg} />}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl border border-surface-border bg-white p-4 space-y-2">
          <h3 className="text-sm font-semibold text-navy-primary">Complaints Available for FIR Drafting</h3>
          {complaints.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => {
                setSelected(c);
                setFirText(c.firDraftText || c.aiDraftText || c.incidentDescription);
              }}
              className={`w-full text-left rounded-lg border p-3 text-xs ${
                selected?._id === c._id ? 'border-navy-primary bg-navy-light' : 'border-surface-border'
              }`}
            >
              <div className="font-semibold text-navy-primary">{c.complainantName}</div>
              <div className="text-ink-secondary">{c.incidentCategory} • {c.incidentLocation}</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-surface-border bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-navy-primary">FIR Draft Editor</h3>
          {selected ? (
            <>
              <textarea
                rows={12}
                value={firText}
                onChange={(e) => setFirText(e.target.value)}
                className="w-full rounded-lg border border-surface-border p-3 text-sm font-mono"
              />
              <button
                type="button"
                onClick={saveFirDraft}
                className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white"
              >
                Save FIR Draft
              </button>
            </>
          ) : (
            <p className="text-sm text-ink-secondary">Select a complaint on the left to review or edit its FIR draft.</p>
          )}
        </div>
      </div>
    </div>
  );
};

const PoliceCases: React.FC = () => {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [title, setTitle] = useState('');
  const [caseNumber, setCaseNumber] = useState('');
  const [category, setCategory] = useState('Investigation');
  const [description, setDescription] = useState('');

  const load = async () => {
    const res = await api.get('/cases');
    setCases(res.data.data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/cases', { title, caseNumber, category, description });
    setTitle('');
    setCaseNumber('');
    setDescription('');
    load();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleCreate} className="rounded-xl border border-surface-border bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-navy-primary">Create Police Case Record</h3>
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
            placeholder="Station Case Ref"
            value={caseNumber}
            onChange={(e) => setCaseNumber(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={2}
          placeholder="Case summary..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white">
          Create Record
        </button>
      </form>

      <div className="rounded-xl border border-surface-border bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
            <tr>
              <th className="px-5 py-3">Case Ref</th>
              <th className="px-5 py-3">Title</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {cases.map((c) => (
              <tr key={c._id}>
                <td className="px-5 py-3 font-mono text-xs">{c.caseNumber}</td>
                <td className="px-5 py-3 font-medium">{c.title}</td>
                <td className="px-5 py-3 text-ink-secondary">{c.category}</td>
                <td className="px-5 py-3">
                  <select
                    value={c.status}
                    onChange={async (e) => {
                      await api.patch(`/cases/${c._id}`, { status: e.target.value });
                      load();
                    }}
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
    </div>
  );
};

const PoliceEvidence: React.FC = () => {
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Digital Media / Logs');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const res = await api.get('/evidence');
    setItems(res.data.data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select an evidence file.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('category', category);
      formData.append('description', description);
      await api.post('/evidence', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setTitle('');
      setDescription('');
      setFile(null);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-navy-primary/20 bg-navy-light px-4 py-3 text-xs text-navy-primary">
        Integrity Note: SHA-256 hashes verify file integrity at upload; a hash alone does not establish legal
        admissibility or authenticity without formal chain-of-custody verification.
      </div>

      {error && <ErrorAlert message={error} />}

      <form onSubmit={handleUpload} className="rounded-xl border border-surface-border bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-navy-primary">Log New Evidence File</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Evidence Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
          >
            <option>Digital Media / Logs</option>
            <option>Document Scan</option>
            <option>Photograph</option>
            <option>Forensic Report</option>
          </select>
        </div>
        <textarea
          rows={2}
          placeholder="Evidence description and collection context..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
          className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
        />
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} required className="text-sm" />
          <button
            type="submit"
            disabled={uploading}
            className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white"
          >
            {uploading ? 'Hashing & Storing...' : 'Upload Evidence'}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item._id} className="rounded-xl border border-surface-border bg-white p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm text-navy-primary">{item.title}</div>
              <span className="text-xs text-ink-secondary">{new Date(item.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-xs text-ink-secondary">{item.description}</p>
            <div className="text-[11px] font-mono bg-surface-page p-2 rounded border border-surface-border break-all">
              SHA-256: {item.sha256Hash}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const PoliceDocuments: React.FC = () => {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const load = async () => {
    const res = await api.get('/documents');
    setDocs(res.data.data);
  };
  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', 'Police Department Record');
    await api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-surface-border bg-white p-5">
        <label className="inline-flex items-center gap-2 rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white cursor-pointer">
          <FolderUp className="w-4 h-4" />
          <span>Upload Police Document</span>
          <input type="file" className="hidden" onChange={handleUpload} />
        </label>
      </div>
      <div className="rounded-xl border border-surface-border bg-white p-5">
        {docs.length === 0 ? (
          <p className="text-sm text-ink-secondary">No documents uploaded.</p>
        ) : (
          <ul className="divide-y divide-surface-border text-sm">
            {docs.map((d) => (
              <li key={d._id} className="py-2.5 flex justify-between">
                <span>{d.originalName}</span>
                <span className="text-xs text-ink-secondary">{new Date(d.createdAt).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const PoliceActivity: React.FC = () => {
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  useEffect(() => {
    api.get('/evidence').then((res) => setEvidence(res.data.data));
  }, []);

  const events = evidence.flatMap((e) =>
    e.custodyEvents.map((ev) => ({ ...ev, evidenceTitle: e.title }))
  );

  return (
    <div className="rounded-xl border border-surface-border bg-white p-5 space-y-3">
      <h3 className="text-sm font-semibold text-navy-primary">Evidence Custody & Activity History</h3>
      {events.length === 0 ? (
        <p className="text-sm text-ink-secondary">No recorded evidence custody events yet.</p>
      ) : (
        <ul className="divide-y divide-surface-border text-sm">
          {events.map((ev, idx) => (
            <li key={idx} className="py-2.5 flex justify-between">
              <div>
                <span className="font-medium">{ev.action}</span> — {ev.evidenceTitle} ({ev.actorName})
              </div>
              <span className="text-xs text-ink-secondary">{new Date(ev.timestamp).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
