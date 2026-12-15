export type UserRole = 'citizen' | 'police' | 'lawyer' | 'admin';
export type VerificationStatus = 'not_required' | 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  _id?: string;
  fullName: string;
  email: string;
  mobile: string;
  role: UserRole;
  status: 'active' | 'inactive';
  verificationStatus: VerificationStatus;
  credentialId?: string;
  organization?: string;
  isDemo?: boolean;
  createdAt?: string;
}

export interface ClientRecord {
  _id: string;
  fullName: string;
  email: string;
  mobile: string;
  address?: string;
  notes?: string;
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface CaseRecord {
  _id: string;
  ownerRole: 'lawyer' | 'police';
  clientId?: { _id: string; fullName: string; email: string; mobile: string } | string;
  title: string;
  caseNumber: string;
  category: string;
  courtName?: string;
  description: string;
  status: 'open' | 'in_progress' | 'pending_hearing' | 'closed';
  hearingDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintRecord {
  _id: string;
  citizenId: string;
  complainantName: string;
  contactDetails: string;
  incidentLocation: string;
  incidentDate: string;
  incidentCategory: string;
  incidentDescription: string;
  supportingInfo?: string;
  aiDraftText?: string;
  status: 'draft' | 'submitted' | 'under_review' | 'fir_drafted' | 'closed';
  officialNotes?: string;
  firDraftText?: string;
  reviewStatus: 'pending' | 'reviewed' | 'escalated';
  createdAt: string;
  updatedAt: string;
}

export interface DocumentItem {
  _id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  documentType: string;
  sha256Hash: string;
  contentPreview?: string;
  isDraft?: boolean;
  draftCategory?: string;
  analysisResult?: {
    summary: string;
    importantDates: string[];
    partiesInvolved: string[];
    importantClauses: string[];
    keyPoints: string[];
    potentialIssues: string[];
    analyzedAt: string;
  };
  createdAt: string;
}

export interface EvidenceItem {
  _id: string;
  caseId?: { _id: string; title: string; caseNumber: string } | string;
  title: string;
  description: string;
  category: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256Hash: string;
  custodyEvents: {
    actorName: string;
    action: string;
    notes?: string;
    timestamp: string;
  }[];
  createdAt: string;
}

export interface ConversationItem {
  _id: string;
  title: string;
  language: 'en' | 'ta' | 'te' | 'hi';
  messages: {
    role: 'user' | 'assistant';
    content: string;
    sources: string[];
    timestamp: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface PhaseDefinition {
  phase: string;
  label: string;
  speakerRole: 'judge' | 'prosecutor' | 'defense' | 'witness';
  speakerLabel: string;
  allowsUserPrompt: boolean;
}

export interface SimulationTurn {
  turnNumber: number;
  phase: string;
  speakerRole: 'judge' | 'prosecutor' | 'defense' | 'witness' | 'user';
  speakerLabel: string;
  content: string;
  userInput?: string;
  timestamp: string;
}

export interface SimulationReport {
  simulationTitle: string;
  scenarioSummary: string;
  rolesInvolved: string[];
  prosecutionArguments: string[];
  defenseArguments: string[];
  importantQuestionsRaised: string[];
  strengthsIdentified: string[];
  weaknessesIdentified: string[];
  unsupportedAssertions: string[];
  missingInformation: string[];
  unansweredQuestions: string[];
  learningRecommendations: string[];
  sourcesUsed: string[];
  disclaimer: string;
  generatedAt: string;
}

export interface CourtroomSessionItem {
  _id: string;
  scenarioTitle: string;
  caseType: string;
  caseDescription: string;
  incidentFacts: string;
  witnessFacts?: string;
  factsConfirmed: boolean;
  language: 'en' | 'ta' | 'te' | 'hi';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  totalRounds: number;
  currentPhaseIndex: number;
  status: 'setup' | 'active' | 'paused' | 'completed';
  enabledRoles: {
    judge: boolean;
    prosecutor: boolean;
    defense: boolean;
    witness: boolean;
  };
  evidenceNotes: string[];
  turns: SimulationTurn[];
  report?: SimulationReport;
  phaseSequence: PhaseDefinition[];
  currentPhase: PhaseDefinition | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogItem {
  _id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  result: 'success' | 'failure' | 'denied';
  details?: string;
  timestamp: string;
}
