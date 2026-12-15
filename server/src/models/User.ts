import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'citizen' | 'police' | 'lawyer' | 'admin';
export type VerificationStatus = 'not_required' | 'pending' | 'approved' | 'rejected';
export type AccountStatus = 'active' | 'inactive';

export interface IUser extends Document {
  fullName: string;
  email: string;
  mobile: string;
  passwordHash: string;
  role: UserRole;
  status: AccountStatus;
  verificationStatus: VerificationStatus;
  credentialId?: string;
  organization?: string;
  isDemo?: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['citizen', 'police', 'lawyer', 'admin'], required: true, default: 'citizen' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    verificationStatus: {
      type: String,
      enum: ['not_required', 'pending', 'approved', 'rejected'],
      default: 'not_required',
    },
    credentialId: { type: String, trim: true },
    organization: { type: String, trim: true },
    isDemo: { type: Boolean, default: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
