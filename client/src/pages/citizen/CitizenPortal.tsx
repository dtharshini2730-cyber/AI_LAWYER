import React, { useEffect, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  Upload,
  User as UserIcon,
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
import { LANGUAGE_OPTIONS, SupportedLanguage } from '../../i18n/translations';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { api, extractErrorMessage } from '../../services/api';
import { ComplaintRecord, ConversationItem, DocumentItem } from '../../types';

export const CitizenPortal: React.FC = () => {
  const { t } = useLanguage();
  const navItems: NavItem[] = [
    { label: t('nav.overview'), path: '/citizen', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: t('nav.aiAssistant'), path: '/citizen/assistant', icon: <MessageSquare className="w-4 h-4" /> },
    { label: t('nav.complaints'), path: '/citizen/complaints', icon: <FileText className="w-4 h-4" /> },
    { label: t('nav.myDocuments'), path: '/citizen/documents', icon: <FolderOpen className="w-4 h-4" /> },
    { label: t('nav.docExplain'), path: '/citizen/explain', icon: <BookOpen className="w-4 h-4" /> },
    { label: t('nav.chatHistory'), path: '/citizen/history', icon: <History className="w-4 h-4" /> },
    { label: t('nav.profile'), path: '/citizen/profile', icon: <UserIcon className="w-4 h-4" /> },
  ];

  return (
    <DashboardLayout
      title={t('portal.citizenTitle')}
      subtitle={t('portal.citizenSub')}
      navItems={navItems}
    >
      <Routes>
        <Route index element={<CitizenOverview />} />
        <Route path="assistant" element={<CitizenLegalAssistant />} />
        <Route path="complaints" element={<CitizenComplaints />} />
        <Route path="documents" element={<CitizenDocuments />} />
        <Route path="explain" element={<CitizenDocExplain />} />
        <Route path="history" element={<CitizenChatHistory />} />
        <Route path="profile" element={<ProfileSection />} />
      </Routes>
    </DashboardLayout>
  );
};

const CitizenOverview: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [chats, setChats] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/complaints'),
      api.get('/documents'),
      api.get('/ai/conversations'),
    ])
      .then(([c, d, ch]) => {
        setComplaints(c.data.data);
        setDocs(d.data.data);
        setChats(ch.data.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your portal overview..." />;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-surface-border bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold gold-engraved">Welcome, {user?.fullName}</h2>
          <p className="text-sm text-ink-secondary mt-1">
            Access legal guidance, draft and track structured complaints, and manage your personal documents.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('/citizen/complaints')}
            className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy-secondary"
          >
            Draft Complaint
          </button>
          <button
            type="button"
            onClick={() => navigate('/citizen/assistant')}
            className="rounded-lg border border-navy-primary/30 bg-navy-light px-4 py-2 text-sm font-medium text-navy-primary"
          >
            AI Legal Assistant
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Complaints & Drafts" value={complaints.length} />
        <StatCard label="Uploaded Documents" value={docs.length} />
        <StatCard label="AI Conversations" value={chats.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-surface-border bg-white p-5">
          <h3 className="text-sm font-semibold text-navy-primary mb-3">Recent Complaints</h3>
          {complaints.length === 0 ? (
            <p className="text-xs text-ink-secondary">No complaints created yet.</p>
          ) : (
            <ul className="divide-y divide-surface-border text-sm">
              {complaints.slice(0, 4).map((c) => (
                <li key={c._id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-ink-main">{c.incidentCategory}</div>
                    <div className="text-xs text-ink-secondary">{c.incidentLocation}</div>
                  </div>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-surface-border bg-white p-5">
          <h3 className="text-sm font-semibold text-navy-primary mb-3">Recent Documents</h3>
          {docs.length === 0 ? (
            <p className="text-xs text-ink-secondary">No documents uploaded yet.</p>
          ) : (
            <ul className="divide-y divide-surface-border text-sm">
              {docs.slice(0, 4).map((d) => (
                <li key={d._id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-ink-main">{d.originalName}</div>
                    <div className="text-xs text-ink-secondary">{d.documentType}</div>
                  </div>
                  <span className="text-xs text-ink-secondary">{new Date(d.createdAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="rounded-xl border border-surface-border bg-white p-4">
    <div className="text-xs text-ink-secondary">{label}</div>
    <div className="text-2xl font-bold text-navy-primary mt-1">{value}</div>
  </div>
);

const CitizenLegalAssistant: React.FC = () => {
  const { language, setLanguage } = useLanguage();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConv, setActiveConv] = useState<ConversationItem | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadConversations = async () => {
    try {
      const res = await api.get('/ai/conversations');
      setConversations(res.data.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setError('');
    try {
      const res = await api.post('/ai/legal-assistant', {
        conversationId: activeConv?._id,
        message: message.trim(),
        language,
      });
      setActiveConv(res.data.data);
      setMessage('');
      loadConversations();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to get AI response.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 rounded-xl border border-surface-border bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-navy-primary">Conversations</h3>
          <button
            type="button"
            onClick={() => {
              setActiveConv(null);
              setError('');
            }}
            className="inline-flex items-center gap-1 rounded-md bg-navy-primary px-2.5 py-1 text-xs font-medium text-white"
          >
            <Plus className="w-3.5 h-3.5" /> New
          </button>
        </div>
        <div className="space-y-1.5 max-h-96 overflow-y-auto">
          {conversations.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => setActiveConv(c)}
              className={`w-full text-left rounded-lg px-3 py-2 text-xs border ${
                activeConv?._id === c._id
                  ? 'border-navy-primary bg-navy-light text-navy-primary font-medium'
                  : 'border-surface-border hover:bg-surface-page'
              }`}
            >
              <div className="truncate">{c.title}</div>
              <div className="text-[11px] text-ink-secondary mt-0.5">
                {new Date(c.updatedAt).toLocaleDateString()} • {c.language.toUpperCase()}
              </div>
            </button>
          ))}
          {conversations.length === 0 && (
            <p className="text-xs text-ink-secondary py-4 text-center">No saved conversations yet.</p>
          )}
        </div>
      </div>

      <div className="lg:col-span-8 rounded-xl border border-surface-border bg-white p-5 flex flex-col min-h-[480px]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-3">
          <div>
            <h3 className="text-sm font-semibold text-navy-primary">AI Legal Information Assistant</h3>
            <p className="text-[11px] text-ink-secondary">
              Provides general legal information only — does not replace advice from a qualified lawyer.
            </p>
          </div>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="rounded-lg border border-surface-border px-2.5 py-1 text-xs bg-white"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.nativeLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[380px]">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="text-center py-12 text-sm text-ink-secondary">
              Ask a legal question in plain language to start a conversation.
            </div>
          ) : (
            activeConv.messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-lg p-3.5 text-sm ${
                  m.role === 'user'
                    ? 'bg-navy-primary text-white ml-8 whitespace-pre-line'
                    : 'bg-surface-page border border-surface-border text-ink-main mr-8'
                }`}
              >
                <div className="text-[11px] opacity-75 mb-1 font-medium">
                  {m.role === 'user' ? 'You' : 'VERITAX AI Assistant'}
                </div>
                {m.role === 'user' ? m.content : <MarkdownRenderer content={m.content} />}
              </div>
            ))
          )}
        </div>

        {error && (
          <div className="mb-3">
            <ErrorAlert message={error} />
          </div>
        )}

        <form onSubmit={handleSend} className="border-t border-surface-border pt-3 flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about your rights, complaint procedures, or legal terms..."
            className="flex-1 rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy-secondary disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

const CitizenComplaints: React.FC = () => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [generating, setGenerating] = useState(false);

  const [complainantName, setComplainantName] = useState(user?.fullName || '');
  const [contactDetails, setContactDetails] = useState(user?.mobile || '');
  const [incidentLocation, setIncidentLocation] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [incidentCategory, setIncidentCategory] = useState('Property / Theft');
  const [incidentDescription, setIncidentDescription] = useState('');
  const [supportingInfo, setSupportingInfo] = useState('');
  const [aiDraftText, setAiDraftText] = useState('');
  const [previewDraft, setPreviewDraft] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/complaints');
      setComplaints(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerateDraft = async () => {
    setError('');
    setSuccess('');
    setGenerating(true);
    try {
      const res = await api.post('/ai/complaint-draft', {
        complainantName,
        contactDetails,
        incidentLocation,
        incidentDate,
        incidentCategory,
        incidentDescription,
        supportingInfo,
        language,
      });
      setAiDraftText(res.data.data.draftText);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate AI draft.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveComplaint = async (status: 'draft' | 'submitted') => {
    setError('');
    setSuccess('');
    try {
      await api.post('/complaints', {
        complainantName,
        contactDetails,
        incidentLocation,
        incidentDate,
        incidentCategory,
        incidentDescription,
        supportingInfo,
        aiDraftText,
        status,
      });
      setSuccess(
        status === 'draft'
          ? 'Complaint saved as Draft.'
          : 'Complaint submitted for police review. Note: This is not an officially registered FIR.'
      );
      setIncidentLocation('');
      setIncidentDescription('');
      setSupportingInfo('');
      setAiDraftText('');
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const downloadDraft = (text: string, title: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9]/gi, '_')}_Draft.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        Important Notice: An AI-generated complaint draft is for preparation only and is <strong>not</strong> an
        officially registered FIR.
      </div>

      {error && <ErrorAlert message={error} />}
      {success && <SuccessAlert message={success} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
          <h3 className="text-base font-semibold text-navy-primary">Complaint / FIR Draft Form</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Complainant Name</label>
              <input
                type="text"
                value={complainantName}
                onChange={(e) => setComplainantName(e.target.value)}
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Contact Details</label>
              <input
                type="text"
                value={contactDetails}
                onChange={(e) => setContactDetails(e.target.value)}
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Incident Location</label>
              <input
                type="text"
                value={incidentLocation}
                onChange={(e) => setIncidentLocation(e.target.value)}
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Incident Date</label>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Incident Category</label>
            <select
              value={incidentCategory}
              onChange={(e) => setIncidentCategory(e.target.value)}
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
            >
              <option>Property / Theft</option>
              <option>Cyber Fraud / Online Scam</option>
              <option>Harassment / Threat</option>
              <option>Missing Document / Device</option>
              <option>Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Incident Description</label>
            <textarea
              rows={4}
              value={incidentDescription}
              onChange={(e) => setIncidentDescription(e.target.value)}
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
              placeholder="Describe what happened, when, and who was involved..."
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Supporting Information (Optional)</label>
            <input
              type="text"
              value={supportingInfo}
              onChange={(e) => setSupportingInfo(e.target.value)}
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerateDraft}
              className="rounded-lg bg-navy-secondary px-4 py-2 text-sm font-medium text-white hover:bg-navy-primary disabled:opacity-60"
            >
              {generating ? 'Generating Draft...' : 'Generate AI Draft'}
            </button>
            <button
              type="button"
              onClick={() => handleSaveComplaint('draft')}
              className="rounded-lg border border-navy-primary px-4 py-2 text-sm font-medium text-navy-primary"
            >
              Save as Draft
            </button>
            <button
              type="button"
              onClick={() => handleSaveComplaint('submitted')}
              className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy-secondary"
            >
              Submit Complaint
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-white p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-semibold text-navy-primary">Complaint Draft</h3>
            <div className="flex items-center gap-2">
              {aiDraftText && (
                <>
                  <button
                    type="button"
                    onClick={() => setPreviewDraft(!previewDraft)}
                    className="rounded border border-surface-border px-2.5 py-1 text-xs font-medium text-ink-main"
                  >
                    {previewDraft ? 'Edit Raw' : 'Formatted View'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadDraft(aiDraftText, incidentCategory)}
                    className="text-xs font-medium text-navy-primary hover:underline"
                  >
                    Download .txt
                  </button>
                </>
              )}
            </div>
          </div>
          {previewDraft && aiDraftText ? (
            <div className="flex-1 rounded-lg border border-surface-border bg-surface-page p-4 max-h-[420px] overflow-y-auto">
              <MarkdownRenderer content={aiDraftText} />
            </div>
          ) : (
            <textarea
              rows={16}
              value={aiDraftText}
              onChange={(e) => setAiDraftText(e.target.value)}
              placeholder="Generate an AI draft or type your complaint draft here..."
              className="flex-1 w-full rounded-lg border border-surface-border p-3 text-sm font-mono focus:border-navy-primary focus:outline-none"
            />
          )}
        </div>
      </div>

      <div className="rounded-xl border border-surface-border bg-white overflow-hidden">
        <div className="border-b border-surface-border px-5 py-3.5 font-semibold text-sm text-navy-primary">
          My Saved & Submitted Complaints
        </div>
        {loading ? (
          <LoadingSpinner />
        ) : complaints.length === 0 ? (
          <div className="p-6 text-sm text-ink-secondary">No complaints yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
                <tr>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Incident Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Review Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {complaints.map((c) => (
                  <tr key={c._id}>
                    <td className="px-5 py-3 font-medium">{c.incidentCategory}</td>
                    <td className="px-5 py-3 text-ink-secondary">{c.incidentLocation}</td>
                    <td className="px-5 py-3 text-ink-secondary">
                      {new Date(c.incidentDate).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-3 text-xs text-ink-secondary">
                      {c.officialNotes || '—'}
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

const CitizenDocuments: React.FC = () => {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [docType, setDocType] = useState('Identity / Supporting Record');
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string>('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/documents');
      setDocs(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentType', docType);
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Upload failed.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDownload = async (doc: DocumentItem) => {
    const res = await api.get(`/documents/${doc._id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.originalName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePreview = async (doc: DocumentItem) => {
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl('');
    }
    setPreviewDoc(doc);
    if (doc.mimeType.startsWith('image/') || doc.mimeType === 'application/pdf') {
      try {
        const res = await api.get(`/documents/${doc._id}/download`, { responseType: 'blob' });
        setPreviewBlobUrl(URL.createObjectURL(res.data));
      } catch {
        setPreviewBlobUrl('');
      }
    }
  };

  const closePreview = () => {
    if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    setPreviewBlobUrl('');
    setPreviewDoc(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.delete(`/documents/${deleteTarget._id}`);
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-surface-border bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
          >
            <option>Identity / Supporting Record</option>
            <option>Contract / Agreement</option>
            <option>Notice / Correspondence</option>
            <option>Other Legal Document</option>
          </select>
          <label className="inline-flex items-center gap-2 rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white cursor-pointer hover:bg-navy-secondary">
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Document'}</span>
            <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
          </label>
        </div>
        <span className="text-xs text-ink-secondary">Allowed: PDF, TXT, DOC, DOCX, PNG, JPG (Max 10 MB)</span>
      </div>

      {error && <ErrorAlert message={error} />}

      {loading ? (
        <LoadingSpinner />
      ) : docs.length === 0 ? (
        <EmptyState title="No documents uploaded" description="Upload legal notices, contracts, or supporting records." />
      ) : (
        <div className="rounded-xl border border-surface-border bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
              <tr>
                <th className="px-5 py-3">File Name</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Upload Date</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {docs.map((d) => (
                <tr key={d._id}>
                  <td className="px-5 py-3 font-medium">{d.originalName}</td>
                  <td className="px-5 py-3 text-ink-secondary">{d.documentType}</td>
                  <td className="px-5 py-3 text-ink-secondary">{new Date(d.createdAt).toLocaleDateString()}</td>
                  <td className="px-5 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handlePreview(d)}
                      className="rounded border border-navy-primary/30 bg-navy-light px-2.5 py-1 text-xs font-medium text-navy-primary hover:bg-navy-primary hover:text-white"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(d)}
                      className="rounded border border-surface-border px-2.5 py-1 text-xs font-medium hover:bg-surface-page"
                    >
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(d)}
                      className="rounded border border-status-error/30 px-2.5 py-1 text-xs font-medium text-status-error hover:bg-red-50"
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Document"
        message={`Are you sure you want to permanently delete "${deleteTarget?.originalName}"?`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/50 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-surface-border bg-white p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div>
                <h3 className="text-sm font-semibold text-navy-primary">{previewDoc.originalName}</h3>
                <p className="text-xs text-ink-secondary">
                  {previewDoc.documentType} • {(previewDoc.sizeBytes / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                type="button"
                onClick={closePreview}
                className="rounded-lg border border-surface-border px-3 py-1 text-xs font-medium"
              >
                Close
              </button>
            </div>
            <div className="max-h-96 overflow-auto rounded-lg border border-surface-border bg-surface-page p-3">
              {previewDoc.mimeType.startsWith('image/') && previewBlobUrl ? (
                <img src={previewBlobUrl} alt={previewDoc.originalName} className="max-h-80 mx-auto" />
              ) : previewDoc.mimeType === 'application/pdf' && previewBlobUrl ? (
                <iframe src={previewBlobUrl} title={previewDoc.originalName} className="w-full h-80" />
              ) : previewDoc.contentPreview ? (
                <pre className="text-xs font-mono whitespace-pre-wrap text-ink-main">{previewDoc.contentPreview}</pre>
              ) : (
                <p className="text-xs text-ink-secondary">
                  Inline preview is not supported for this file format ({previewDoc.mimeType}). Use Download to view it.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const CitizenDocExplain: React.FC = () => {
  const { language, setLanguage } = useLanguage();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [documentText, setDocumentText] = useState('');
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/documents')
      .then((res) => setDocs(res.data.data || []))
      .catch(() => {});
  }, []);

  const handleExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/document-explanation', {
        documentId: selectedDocId || undefined,
        documentText: documentText.trim() || undefined,
        language,
      });
      setExplanation(res.data.data.explanation);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={handleExplain} className="rounded-xl border border-surface-border bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-navy-primary">Document Explanation</h3>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="rounded-lg border border-surface-border px-2.5 py-1 text-xs bg-white"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.nativeLabel}
              </option>
            ))}
          </select>
        </div>
        {docs.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1">
              Select Uploaded Document (Optional)
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
            >
              <option value="">-- Or paste document text below --</option>
              {docs.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.originalName} ({d.documentType})
                </option>
              ))}
            </select>
          </div>
        )}
        <textarea
          rows={10}
          value={documentText}
          onChange={(e) => setDocumentText(e.target.value)}
          required={!selectedDocId}
          placeholder="Paste the text of a legal notice, agreement, or letter to receive a plain-language explanation..."
          className="w-full rounded-lg border border-surface-border p-3 text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-navy-primary px-4 py-2 text-sm font-medium text-white hover:bg-navy-secondary disabled:opacity-60"
        >
          {loading ? 'Explaining...' : 'Explain Document'}
        </button>
      </form>

      <div className="rounded-xl border border-surface-border bg-white p-5">
        <h3 className="text-base font-semibold text-navy-primary mb-3">Plain-Language Explanation</h3>
        {error && <ErrorAlert message={error} />}
        {explanation ? (
          <MarkdownRenderer content={explanation} />
        ) : (
          <p className="text-sm text-ink-secondary">Submit document text to view the explanation here.</p>
        )}
      </div>
    </div>
  );
};

const CitizenChatHistory: React.FC = () => {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/ai/conversations');
      setConversations(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: string) => {
    await api.delete(`/ai/conversations/${id}`);
    load();
  };

  if (loading) return <LoadingSpinner />;
  if (conversations.length === 0) {
    return <EmptyState title="No chat history" description="Your AI Legal Assistant conversations will appear here." />;
  }

  return (
    <div className="space-y-3">
      {conversations.map((c) => (
        <div key={c._id} className="rounded-xl border border-surface-border bg-white p-4 flex items-center justify-between">
          <div>
            <div className="font-medium text-sm text-navy-primary">{c.title}</div>
            <div className="text-xs text-ink-secondary mt-0.5">
              {c.messages.length} messages • {new Date(c.updatedAt).toLocaleString()}
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleDelete(c._id)}
            className="rounded-lg border border-status-error/30 p-2 text-status-error hover:bg-red-50"
            title="Delete conversation"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
