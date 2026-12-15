import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ICustodyEvent {
  actorId: Types.ObjectId;
  actorName: string;
  action: string;
  notes?: string;
  timestamp: Date;
}

export interface IEvidence extends Document {
  uploadedBy: Types.ObjectId;
  caseId?: Types.ObjectId;
  title: string;
  description: string;
  category: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  sha256Hash: string;
  custodyEvents: ICustodyEvent[];
  createdAt: Date;
  updatedAt: Date;
}

const custodyEventSchema = new Schema<ICustodyEvent>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actorName: { type: String, required: true },
    action: { type: String, required: true },
    notes: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const evidenceSchema = new Schema<IEvidence>(
  {
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    caseId: { type: Schema.Types.ObjectId, ref: 'Case' },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, required: true, trim: true },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    storagePath: { type: String, required: true },
    sha256Hash: { type: String, required: true },
    custodyEvents: [custodyEventSchema],
  },
  { timestamps: true }
);

export const Evidence = mongoose.model<IEvidence>('Evidence', evidenceSchema);
