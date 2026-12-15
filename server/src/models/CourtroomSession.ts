import mongoose, { Schema, Document, Types } from 'mongoose';

export type CourtroomSpeakerRole = 'judge' | 'prosecutor' | 'defense' | 'witness' | 'user';
export type SimulationDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type SimulationStatus = 'setup' | 'active' | 'paused' | 'completed';

export interface ISimulationTurn {
  turnNumber: number;
  phase: string;
  speakerRole: CourtroomSpeakerRole;
  speakerLabel: string;
  content: string;
  userInput?: string;
  timestamp: Date;
}

export interface ISimulationReport {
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
  generatedAt: Date;
}

export interface ICourtroomSession extends Document {
  userId: Types.ObjectId;
  scenarioTitle: string;
  caseType: string;
  caseDescription: string;
  incidentFacts: string;
  witnessFacts?: string;
  factsConfirmed: boolean;
  language: 'en' | 'ta' | 'te' | 'hi';
  difficulty: SimulationDifficulty;
  totalRounds: number;
  currentPhaseIndex: number;
  status: SimulationStatus;
  enabledRoles: {
    judge: boolean;
    prosecutor: boolean;
    defense: boolean;
    witness: boolean;
  };
  evidenceNotes: string[];
  evidenceDocumentIds: Types.ObjectId[];
  turns: ISimulationTurn[];
  report?: ISimulationReport;
  createdAt: Date;
  updatedAt: Date;
}

const turnSchema = new Schema<ISimulationTurn>(
  {
    turnNumber: { type: Number, required: true },
    phase: { type: String, required: true },
    speakerRole: { type: String, enum: ['judge', 'prosecutor', 'defense', 'witness', 'user'], required: true },
    speakerLabel: { type: String, required: true },
    content: { type: String, required: true },
    userInput: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const reportSchema = new Schema<ISimulationReport>(
  {
    simulationTitle: String,
    scenarioSummary: String,
    rolesInvolved: [String],
    prosecutionArguments: [String],
    defenseArguments: [String],
    importantQuestionsRaised: [String],
    strengthsIdentified: [String],
    weaknessesIdentified: [String],
    unsupportedAssertions: [String],
    missingInformation: [String],
    unansweredQuestions: [String],
    learningRecommendations: [String],
    sourcesUsed: [String],
    disclaimer: String,
    generatedAt: Date,
  },
  { _id: false }
);

const courtroomSessionSchema = new Schema<ICourtroomSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    scenarioTitle: { type: String, required: true, trim: true },
    caseType: { type: String, required: true, trim: true },
    caseDescription: { type: String, required: true },
    incidentFacts: { type: String, required: true },
    witnessFacts: { type: String },
    factsConfirmed: { type: Boolean, default: false },
    language: { type: String, enum: ['en', 'ta', 'te', 'hi'], default: 'en' },
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'intermediate' },
    totalRounds: { type: Number, default: 1, min: 1, max: 3 },
    currentPhaseIndex: { type: Number, default: 0 },
    status: { type: String, enum: ['setup', 'active', 'paused', 'completed'], default: 'setup' },
    enabledRoles: {
      judge: { type: Boolean, default: true },
      prosecutor: { type: Boolean, default: true },
      defense: { type: Boolean, default: true },
      witness: { type: Boolean, default: false },
    },
    evidenceNotes: { type: [String], default: [] },
    evidenceDocumentIds: [{ type: Schema.Types.ObjectId, ref: 'Document' }],
    turns: [turnSchema],
    report: reportSchema,
  },
  { timestamps: true }
);

export const CourtroomSession = mongoose.model<ICourtroomSession>('CourtroomSession', courtroomSessionSchema);
