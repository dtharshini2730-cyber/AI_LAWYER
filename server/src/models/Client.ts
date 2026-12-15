import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IClient extends Document {
  lawyerId: Types.ObjectId;
  fullName: string;
  email: string;
  mobile: string;
  address?: string;
  notes?: string;
  status: 'active' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

const clientSchema = new Schema<IClient>(
  {
    lawyerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    mobile: { type: String, required: true, trim: true },
    address: { type: String, trim: true },
    notes: { type: String, trim: true },
    status: { type: String, enum: ['active', 'archived'], default: 'active' },
  },
  { timestamps: true }
);

export const Client = mongoose.model<IClient>('Client', clientSchema);
