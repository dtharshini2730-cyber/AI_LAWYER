import mongoose, { Schema, Document as MongooseDocument, Types } from 'mongoose';

export interface IDocumentRecord extends MongooseDocument {
  ownerId: Types.ObjectId;
  ownerRole: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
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
    analyzedAt: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IDocumentRecord>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerRole: { type: String, required: true },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storagePath: { type: String, required: true },
    documentType: { type: String, default: 'General Legal Document' },
    sha256Hash: { type: String, required: true },
    contentPreview: { type: String },
    isDraft: { type: Boolean, default: false },
    draftCategory: { type: String },
    analysisResult: {
      summary: String,
      importantDates: [String],
      partiesInvolved: [String],
      importantClauses: [String],
      keyPoints: [String],
      potentialIssues: [String],
      analyzedAt: Date,
    },
  },
  { timestamps: true }
);

export const DocumentRecord = mongoose.model<IDocumentRecord>('Document', documentSchema);
