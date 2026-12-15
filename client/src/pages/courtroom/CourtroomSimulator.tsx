import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Download,
  FileText,
  Gavel,
  Pause,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { CourtroomSessionItem } from '../../types';
import { EmptyState, ErrorAlert, LoadingSpinner, StatusBadge } from '../../components/UiComponents';
import { useLanguage } from '../../context/LanguageContext';
import { LANGUAGE_OPTIONS, SupportedLanguage } from '../../i18n/translations';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';

type ViewMode = 'dashboard' | 'create' | 'chamber' | 'report';

export const CourtroomSimulator: React.FC = () => {
  const { language: appLanguage } = useLanguage();
  const [view, setView] = useState<ViewMode>('dashboard');
  const [sessions, setSessions] = useState<CourtroomSessionItem[]>([]);
  const [activeSession, setActiveSession] = useState<CourtroomSessionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Create form state
  const [scenarioTitle, setScenarioTitle] = useState('');
  const [caseType, setCaseType] = useState('Criminal / Procedural');
  const [caseDescription, setCaseDescription] = useState('');
  const [incidentFacts, setIncidentFacts] = useState('');
  const [witnessFacts, setWitnessFacts] = useState('');
  const [evidenceInput, setEvidenceInput] = useState('');
  const [language, setLanguage] = useState<SupportedLanguage>(appLanguage);
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [totalRounds, setTotalRounds] = useState(1);
  const [enableWitness, setEnableWitness] = useState(false);

  // Chamber turn input
  const [userInput, setUserInput] = useState('');

  const loadSessions = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/courtroom/sessions');
      setSessions(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load courtroom simulations.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const openSession = async (id: string, targetView: ViewMode = 'chamber') => {
    setBusy(true);
    setError('');
    try {
      const res = await api.get(`/courtroom/sessions/${id}`);
      setActiveSession(res.data.data);
      setView(targetView);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const evidenceNotes = evidenceInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.post('/courtroom/sessions', {
        scenarioTitle,
        caseType,
        caseDescription,
        incidentFacts,
        witnessFacts: enableWitness ? witnessFacts : undefined,
        language,
        difficulty,
        totalRounds,
        enabledRoles: {
          judge: true,
          prosecutor: true,
          defense: true,
          witness: enableWitness,
        },
        evidenceNotes,
      });

      setActiveSession(res.data.data);
      setView('chamber');
      loadSessions();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create simulation.'));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAndStart = async () => {
    if (!activeSession) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/courtroom/sessions/${activeSession._id}/start`);
      setActiveSession(res.data.data);
      loadSessions();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleNextTurn = async () => {
    if (!activeSession) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/courtroom/sessions/${activeSession._id}/turn`, {
        userInput: userInput.trim() || undefined,
      });
      setActiveSession(res.data.data);
      setUserInput('');
      loadSessions();
    } catch (err) {
      setError(extractErrorMessage(err, 'AI turn failed. You can retry without losing session state.'));
    } finally {
      setBusy(false);
    }
  };

  const handlePauseResume = async () => {
    if (!activeSession) return;
    setBusy(true);
    setError('');
    try {
      const endpoint = activeSession.status === 'active' ? 'pause' : 'resume';
      const res = await api.post(`/courtroom/sessions/${activeSession._id}/${endpoint}`);
      setActiveSession(res.data.data);
      loadSessions();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteAndReport = async () => {
    if (!activeSession) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/courtroom/sessions/${activeSession._id}/complete`);
      setActiveSession(res.data.data);
      setView('report');
      loadSessions();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate simulation report.'));
    } finally {
      setBusy(false);
    }
  };

  const handleViewReport = async (session: CourtroomSessionItem) => {
    setBusy(true);
    setError('');
    try {
      const res = await api.get(`/courtroom/sessions/${session._id}/report`);
      setActiveSession(res.data.data.session);
      setView('report');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const downloadReportText = () => {
    if (!activeSession?.report) return;
    const r = activeSession.report;
    const lines = [
      `VERITAX AI — COURTROOM SIMULATION REPORT`,
      `========================================`,
      `DISCLAIMER: ${r.disclaimer}`,
      ``,
      `Title: ${r.simulationTitle}`,
      `Date: ${new Date(r.generatedAt).toLocaleString()}`,
      `Roles Involved: ${r.rolesInvolved.join(', ')}`,
      ``,
      `SCENARIO SUMMARY`,
      r.scenarioSummary,
      ``,
      `PROSECUTION ARGUMENTS`,
      ...r.prosecutionArguments.map((x) => `- ${x}`),
      ``,
      `DEFENSE ARGUMENTS`,
      ...r.defenseArguments.map((x) => `- ${x}`),
      ``,
      `IMPORTANT QUESTIONS RAISED`,
      ...r.importantQuestionsRaised.map((x) => `- ${x}`),
      ``,
      `STRENGTHS IDENTIFIED`,
      ...r.strengthsIdentified.map((x) => `- ${x}`),
      ``,
      `WEAKNESSES IDENTIFIED`,
      ...r.weaknessesIdentified.map((x) => `- ${x}`),
      ``,
      `UNSUPPORTED ASSERTIONS`,
      ...r.unsupportedAssertions.map((x) => `- ${x}`),
      ``,
      `MISSING INFORMATION`,
      ...r.missingInformation.map((x) => `- ${x}`),
      ``,
      `LEARNING RECOMMENDATIONS`,
      ...r.learningRecommendations.map((x) => `- ${x}`),
      ``,
      `FULL TRANSCRIPT`,
      ...activeSession.turns.map((t) => `[Turn ${t.turnNumber} | ${t.phase}] ${t.speakerLabel}: ${t.content}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${r.simulationTitle.replace(/[^a-z0-9]/gi, '_')}_Report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- DASHBOARD VIEW ---
  if (view === 'dashboard') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-surface-border bg-white p-5">
          <div>
            <div className="flex items-center gap-2 font-bold text-base">
              <Gavel className="w-5 h-5 text-gold-engraved" />
              <span className="gold-engraved">AI Courtroom Simulator</span>
            </div>
            <p className="text-sm text-ink-secondary mt-1">
              Structured advocacy practice with simulated AI Judge, Prosecutor, Defense Lawyer, and optional Witness.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setError('');
              setView('create');
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-secondary shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Simulation</span>
          </button>
        </div>

        {error && <ErrorAlert message={error} onRetry={loadSessions} />}

        {loading ? (
          <LoadingSpinner label="Loading courtroom simulations..." />
        ) : sessions.length === 0 ? (
          <EmptyState
            title="No courtroom simulations yet"
            description="Create a new practice scenario to run a structured multi-turn courtroom session."
          />
        ) : (
          <div className="rounded-xl border border-surface-border bg-white overflow-hidden">
            <div className="border-b border-surface-border px-5 py-3.5 font-semibold text-sm text-navy-primary">
              Previous Simulations
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-page text-xs text-ink-secondary uppercase">
                  <tr>
                    <th className="px-5 py-3 font-medium">Scenario Title</th>
                    <th className="px-5 py-3 font-medium">Case Type</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Turns</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {sessions.map((s) => (
                    <tr key={s._id} className="hover:bg-surface-page/60">
                      <td className="px-5 py-3.5 font-medium text-ink-main">{s.scenarioTitle}</td>
                      <td className="px-5 py-3.5 text-ink-secondary">{s.caseType}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-5 py-3.5 text-ink-secondary">
                        {s.turns.length} / {s.phaseSequence.length}
                      </td>
                      <td className="px-5 py-3.5 text-ink-secondary">
                        {new Date(s.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openSession(s._id, 'chamber')}
                          className="rounded-md border border-navy-primary/30 bg-navy-light px-3 py-1 text-xs font-medium text-navy-primary hover:bg-navy-primary hover:text-white"
                        >
                          {s.status === 'completed' ? 'View Transcript' : 'Continue'}
                        </button>
                        {s.turns.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleViewReport(s)}
                            className="rounded-md border border-surface-border bg-white px-3 py-1 text-xs font-medium text-ink-main hover:bg-surface-page"
                          >
                            View Report
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- CREATE SIMULATION VIEW ---
  if (view === 'create') {
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <button
          type="button"
          onClick={() => setView('dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-secondary hover:text-navy-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Simulations</span>
        </button>

        <div className="rounded-xl border border-surface-border bg-white p-6">
          <h2 className="text-lg font-semibold text-navy-primary">Create Courtroom Simulation</h2>
          <p className="text-xs text-ink-secondary mt-1">
            All entered facts and evidence are unverified practice materials. This simulation is for educational purposes
            and does not represent an actual court proceeding.
          </p>

          {error && (
            <div className="mt-4">
              <ErrorAlert message={error} />
            </div>
          )}

          <form onSubmit={handleCreateSession} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-ink-main mb-1">Scenario Title</label>
                <input
                  type="text"
                  value={scenarioTitle}
                  onChange={(e) => setScenarioTitle(e.target.value)}
                  placeholder="e.g., State v. Kumar — Breach of Trust"
                  required
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-ink-main mb-1">Case Type</label>
                <select
                  value={caseType}
                  onChange={(e) => setCaseType(e.target.value)}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white focus:border-navy-primary focus:outline-none"
                >
                  <option>Criminal / Procedural</option>
                  <option>Civil / Contract Dispute</option>
                  <option>Cyber & Financial Fraud</option>
                  <option>Bail Hearing Practice</option>
                  <option>Consumer / Property Dispute</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink-main mb-1">Case Description</label>
              <textarea
                rows={2}
                value={caseDescription}
                onChange={(e) => setCaseDescription(e.target.value)}
                required
                placeholder="Brief overview of the legal dispute..."
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-ink-main mb-1">Incident Facts (For Review & Confirmation)</label>
              <textarea
                rows={4}
                value={incidentFacts}
                onChange={(e) => setIncidentFacts(e.target.value)}
                required
                placeholder="List the chronological facts of the scenario..."
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-ink-main mb-1">
                Optional Evidence Notes (one per line)
              </label>
              <textarea
                rows={2}
                value={evidenceInput}
                onChange={(e) => setEvidenceInput(e.target.value)}
                placeholder="e.g., Signed receipt dated 12 Jan 2026&#10;CCTV log from Gate B"
                className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-ink-main mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-ink-main mb-1">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-ink-main mb-1">Examination Rounds</label>
                <select
                  value={totalRounds}
                  onChange={(e) => setTotalRounds(Number(e.target.value))}
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm bg-white"
                >
                  <option value={1}>1 Round</option>
                  <option value={2}>2 Rounds</option>
                  <option value={3}>3 Rounds</option>
                </select>
              </div>
            </div>

            <div className="rounded-lg border border-surface-border bg-surface-page p-4">
              <div className="text-xs font-semibold text-navy-primary mb-2">Simulated AI Participants</div>
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="inline-flex items-center gap-1.5 text-ink-main">
                  <CheckCircle className="w-4 h-4 text-status-success" /> AI Judge (Required)
                </span>
                <span className="inline-flex items-center gap-1.5 text-ink-main">
                  <CheckCircle className="w-4 h-4 text-status-success" /> AI Prosecutor (Required)
                </span>
                <span className="inline-flex items-center gap-1.5 text-ink-main">
                  <CheckCircle className="w-4 h-4 text-status-success" /> AI Defense Lawyer (Required)
                </span>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableWitness}
                    onChange={(e) => setEnableWitness(e.target.checked)}
                    className="rounded border-surface-border text-navy-primary"
                  />
                  <span>Include AI Witness</span>
                </label>
              </div>
              {enableWitness && (
                <div className="mt-3">
                  <label className="block text-xs font-medium text-ink-main mb-1">Witness Facts</label>
                  <textarea
                    rows={2}
                    value={witnessFacts}
                    onChange={(e) => setWitnessFacts(e.target.value)}
                    placeholder="Specify what the witness directly observed vs. what is unknown..."
                    className="w-full rounded-lg border border-surface-border bg-white px-3 py-2 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setView('dashboard')}
                className="rounded-lg border border-surface-border px-4 py-2 text-sm font-medium text-ink-main"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-navy-primary px-5 py-2 text-sm font-semibold text-white hover:bg-navy-secondary disabled:opacity-60"
              >
                {busy ? 'Creating...' : 'Create & Review Facts'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // --- REPORT VIEW ---
  if (view === 'report' && activeSession?.report) {
    const r = activeSession.report;
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-secondary hover:text-navy-primary"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Simulations</span>
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-3.5 py-2 text-sm font-medium text-ink-main hover:bg-surface-page"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={downloadReportText}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-primary px-3.5 py-2 text-sm font-medium text-white hover:bg-navy-secondary"
            >
              <Download className="w-4 h-4" />
              <span>Download Report</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{r.disclaimer}</span>
        </div>

        <div className="rounded-xl border border-surface-border bg-white p-6 space-y-6">
          <div className="border-b border-surface-border pb-4">
            <h2 className="text-xl font-bold gold-engraved">{r.simulationTitle}</h2>
            <p className="text-xs text-ink-secondary mt-1">
              Generated {new Date(r.generatedAt).toLocaleString()} • Roles: {r.rolesInvolved.join(', ')}
            </p>
            <p className="text-sm text-ink-main mt-3">{r.scenarioSummary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <ReportList title="Prosecution Arguments" items={r.prosecutionArguments} />
            <ReportList title="Defense Arguments" items={r.defenseArguments} />
            <ReportList title="Important Questions Raised" items={r.importantQuestionsRaised} />
            <ReportList title="Strengths Identified" items={r.strengthsIdentified} />
            <ReportList title="Weaknesses Identified" items={r.weaknessesIdentified} />
            <ReportList title="Unsupported Assertions" items={r.unsupportedAssertions} />
            <ReportList title="Missing Information" items={r.missingInformation} />
            <ReportList title="Learning Recommendations" items={r.learningRecommendations} />
          </div>
        </div>
      </div>
    );
  }

  // --- LIVE COURTROOM CHAMBER VIEW ---
  if (!activeSession) return null;
  const currentPhase = activeSession.currentPhase;
  const progressPct = activeSession.phaseSequence.length
    ? Math.round((activeSession.currentPhaseIndex / activeSession.phaseSequence.length) * 100)
    : 0;

  return (
    <div className="rounded-2xl bg-navy-deep p-4 sm:p-5 text-white space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="rounded-lg border border-white/20 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <Gavel className="w-4 h-4 text-gold-accent" />
              <h2 className="text-base font-bold gold-engraved-dark">{activeSession.scenarioTitle}</h2>
              <StatusBadge status={activeSession.status} />
            </div>
            <p className="text-xs text-white/70">
              {activeSession.caseType} • Difficulty: {activeSession.difficulty} • Language: {activeSession.language.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSession.status === 'setup' && (
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmAndStart}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold-accent px-4 py-2 text-xs font-semibold text-navy-deep hover:opacity-90 disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Confirm Facts & Start Simulation</span>
            </button>
          )}
          {(activeSession.status === 'active' || activeSession.status === 'paused') && (
            <button
              type="button"
              disabled={busy}
              onClick={handlePauseResume}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
            >
              {activeSession.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{activeSession.status === 'active' ? 'Pause' : 'Resume'}</span>
            </button>
          )}
          {activeSession.turns.length > 0 && activeSession.status !== 'completed' && (
            <button
              type="button"
              disabled={busy}
              onClick={handleCompleteAndReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white text-navy-primary px-3 py-1.5 text-xs font-semibold hover:bg-navy-light"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>End & Generate Report</span>
            </button>
          )}
          {activeSession.status === 'completed' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleViewReport(activeSession)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold-accent px-3.5 py-1.5 text-xs font-semibold text-navy-deep"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View Report</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <ErrorAlert
          message={error}
          onRetry={activeSession.status === 'active' ? handleNextTurn : undefined}
        />
      )}

      {/* 3-Panel Courtroom Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT PANEL: Case Facts & Evidence */}
        <div className="lg:col-span-3 rounded-xl bg-white text-ink-main p-4 space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-primary">Case Information</h3>
            <p className="text-xs text-ink-secondary mt-1">{activeSession.caseDescription}</p>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-primary">Scenario Facts</h3>
            <p className="text-xs text-ink-main whitespace-pre-line mt-1 bg-surface-page p-2.5 rounded-lg border border-surface-border">
              {activeSession.incidentFacts}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-primary">
              Practice Evidence Notes
            </h3>
            {activeSession.evidenceNotes.length === 0 ? (
              <p className="text-xs text-ink-secondary mt-1">No evidence notes attached.</p>
            ) : (
              <ul className="mt-1 space-y-1 text-xs text-ink-main list-disc pl-4">
                {activeSession.evidenceNotes.map((ev, i) => (
                  <li key={i}>{ev}</li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-status-warning mt-2">
              Unverified practice material — not admitted official evidence.
            </p>
          </div>
        </div>

        {/* CENTER PANEL: Transcript & Turn Controls */}
        <div className="lg:col-span-6 rounded-xl bg-white text-ink-main p-4 flex flex-col min-h-[480px]">
          <div className="flex items-center justify-between border-b border-surface-border pb-3">
            <div>
              <div className="text-xs font-semibold text-navy-secondary uppercase">Current Phase</div>
              <div className="text-sm font-bold text-navy-primary">
                {activeSession.status === 'setup'
                  ? 'Fact Confirmation Required'
                  : activeSession.status === 'completed'
                  ? 'Simulation Completed'
                  : currentPhase?.label || 'Proceeding'}
              </div>
            </div>
            {currentPhase && activeSession.status === 'active' && (
              <span className="rounded-md bg-navy-light px-2.5 py-1 text-xs font-semibold text-navy-primary">
                Speaker: {currentPhase.speakerLabel}
              </span>
            )}
          </div>

          {/* Transcript Feed */}
          <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[420px]">
            {activeSession.turns.length === 0 ? (
              <div className="text-center py-12 text-sm text-ink-secondary">
                {activeSession.status === 'setup'
                  ? 'Review the scenario facts on the left, then click "Confirm Facts & Start Simulation" above.'
                  : 'Click "Next Turn" below to begin the AI Judge opening statement.'}
              </div>
            ) : (
              activeSession.turns.map((turn) => (
                <div
                  key={turn.turnNumber}
                  className="rounded-lg border border-surface-border bg-surface-page p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-navy-primary">
                      #{turn.turnNumber} • {turn.speakerLabel}
                    </span>
                    <span className="text-ink-secondary">{turn.phase.replace(/_/g, ' ')}</span>
                  </div>
                  {turn.userInput && (
                    <div className="rounded bg-navy-light/70 px-2.5 py-1.5 text-xs text-navy-primary">
                      <span className="font-semibold">Your Input:</span> {turn.userInput}
                    </div>
                  )}
                  <MarkdownRenderer content={turn.content} />
                </div>
              ))
            )}
          </div>

          {/* Turn Input & Next Turn */}
          {activeSession.status === 'active' && currentPhase && (
            <div className="border-t border-surface-border pt-3 space-y-2.5">
              {currentPhase.allowsUserPrompt && (
                <textarea
                  rows={2}
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="Optional: Enter your argument, question, or response for this turn..."
                  className="w-full rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-navy-primary focus:outline-none"
                />
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-secondary">
                  Turn order is enforced by the backend state machine.
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleNextTurn}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-primary px-4 py-2 text-sm font-semibold text-white hover:bg-navy-secondary disabled:opacity-60"
                >
                  {busy ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  <span>{busy ? 'Generating AI Turn...' : 'Next Turn'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL: Simulated Roles & Progress */}
        <div className="lg:col-span-3 rounded-xl bg-white text-ink-main p-4 space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-navy-primary">
              <span>Session Progress</span>
              <span>{progressPct}%</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-navy-light overflow-hidden">
              <div className="h-full bg-navy-primary transition-all" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="text-xs text-ink-secondary mt-1">
              Phase {Math.min(activeSession.currentPhaseIndex + 1, activeSession.phaseSequence.length)} of{' '}
              {activeSession.phaseSequence.length}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-primary">
              Simulated AI Roles
            </h3>
            <RoleCard
              name="AI Judge"
              subtitle="Simulated Presiding Officer"
              icon={<Gavel className="w-4 h-4" />}
              active={currentPhase?.speakerRole === 'judge' && activeSession.status === 'active'}
              enabled={activeSession.enabledRoles.judge}
            />
            <RoleCard
              name="AI Prosecutor"
              subtitle="Simulated Prosecution"
              icon={<Shield className="w-4 h-4" />}
              active={currentPhase?.speakerRole === 'prosecutor' && activeSession.status === 'active'}
              enabled={activeSession.enabledRoles.prosecutor}
            />
            <RoleCard
              name="AI Defense Lawyer"
              subtitle="Simulated Defense Counsel"
              icon={<Users className="w-4 h-4" />}
              active={currentPhase?.speakerRole === 'defense' && activeSession.status === 'active'}
              enabled={activeSession.enabledRoles.defense}
            />
            {activeSession.enabledRoles.witness && (
              <RoleCard
                name="AI Witness"
                subtitle="Simulated Witness"
                icon={<UserCheck className="w-4 h-4" />}
                active={currentPhase?.speakerRole === 'witness' && activeSession.status === 'active'}
                enabled={activeSession.enabledRoles.witness}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const RoleCard: React.FC<{
  name: string;
  subtitle: string;
  icon: React.ReactNode;
  active: boolean;
  enabled: boolean;
}> = ({ name, subtitle, icon, active, enabled }) => (
  <div
    className={`rounded-lg border p-3 flex items-center justify-between ${
      active
        ? 'border-navy-primary bg-navy-light'
        : 'border-surface-border bg-surface-page'
    } ${!enabled ? 'opacity-50' : ''}`}
  >
    <div className="flex items-center gap-2.5">
      <div className="rounded-md bg-white p-1.5 text-navy-primary border border-surface-border">{icon}</div>
      <div>
        <div className="text-xs font-semibold text-navy-primary">{name}</div>
        <div className="text-[11px] text-ink-secondary">{subtitle}</div>
      </div>
    </div>
    {active && <span className="text-[10px] font-bold uppercase text-navy-primary">Speaking</span>}
  </div>
);

const ReportList: React.FC<{ title: string; items: string[] }> = ({ title, items }) => (
  <div className="rounded-lg border border-surface-border bg-surface-page p-4">
    <h3 className="text-xs font-bold uppercase tracking-wider text-navy-primary mb-2">{title}</h3>
    {items.length === 0 ? (
      <p className="text-xs text-ink-secondary">None recorded.</p>
    ) : (
      <ul className="space-y-1.5 text-sm text-ink-main list-disc pl-4">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    )}
  </div>
);
