import mongoose, { Schema, Document, Types } from 'mongoose';

export type ComplaintStatus = 'draft' | 'submitted' | 'under_review' | 'fir_drafted' | 'closed';

export interface IComplaint extends Document {
  citizenId: Types.ObjectId;
  complainantName: string;
  contactDetails: string;
  incidentLocation: string;
  incidentDate: Date;
  incidentCategory: string;
  incidentDescription: string;
  supportingInfo?: string;
  attachmentDocumentId?: Types.ObjectId;
  aiDraftText?: string;
  status: ComplaintStatus;
  officialNotes?: string;
  firDraftText?: string;
  reviewStatus: 'pending' | 'reviewed' | 'escalated';
  assignedPoliceId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const complaintSchema = new Schema<IComplaint>(
  {
    citizenId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    complainantName: { type: String, required: true, trim: true },
    contactDetails: { type: String, required: true, trim: true },
    incidentLocation: { type: String, required: true, trim: true },
    incidentDate: { type: Date, required: true },
    incidentCategory: { type: String, required: true, trim: true },
    incidentDescription: { type: String, required: true },
    supportingInfo: { type: String },
    attachmentDocumentId: { type: Schema.Types.ObjectId, ref: 'Document' },
    aiDraftText: { type: String },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_review', 'fir_drafted', 'closed'],
      default: 'draft',
    },
    officialNotes: { type: String },
    firDraftText: { type: String },
    reviewStatus: { type: String, enum: ['pending', 'reviewed', 'escalated'], default: 'pending' },
    assignedPoliceId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const Complaint = mongoose.model<IComplaint>('Complaint', complaintSchema);
