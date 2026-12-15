import mongoose, { Schema, Document, Types } from 'mongoose';

export type CaseStatus = 'open' | 'in_progress' | 'pending_hearing' | 'closed';

export interface ICase extends Document {
  ownerId: Types.ObjectId;
  ownerRole: 'lawyer' | 'police';
  clientId?: Types.ObjectId;
  title: string;
  caseNumber: string;
  category: string;
  courtName?: string;
  description: string;
  status: CaseStatus;
  hearingDate?: Date;
  notes?: string;
  documentIds: Types.ObjectId[];
  relatedComplaintIds: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const caseSchema = new Schema<ICase>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ownerRole: { type: String, enum: ['lawyer', 'police'], required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'Client' },
    title: { type: String, required: true, trim: true },
    caseNumber: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    courtName: { type: String, trim: true },
    description: { type: String, required: true },
    status: { type: String, enum: ['open', 'in_progress', 'pending_hearing', 'closed'], default: 'open' },
    hearingDate: { type: Date },
    notes: { type: String },
    documentIds: [{ type: Schema.Types.ObjectId, ref: 'Document' }],
    relatedComplaintIds: [{ type: Schema.Types.ObjectId, ref: 'Complaint' }],
  },
  { timestamps: true }
);

export const Case = mongoose.model<ICase>('Case', caseSchema);
