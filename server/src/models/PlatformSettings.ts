import mongoose, { Schema, Document } from 'mongoose';

export interface IPlatformSettings extends Document {
  key: string;
  platformName: string;
  allowLawyerRegistration: boolean;
  allowPoliceRegistration: boolean;
  requireVerificationForPoliceAndLawyer: boolean;
  defaultAiLanguage: 'en' | 'ta' | 'te' | 'hi';
  updatedAt: Date;
}

const platformSettingsSchema = new Schema<IPlatformSettings>(
  {
    key: { type: String, unique: true, default: 'global' },
    platformName: { type: String, default: 'VERITAX AI' },
    allowLawyerRegistration: { type: Boolean, default: true },
    allowPoliceRegistration: { type: Boolean, default: true },
    requireVerificationForPoliceAndLawyer: { type: Boolean, default: true },
    defaultAiLanguage: { type: String, enum: ['en', 'ta', 'te', 'hi'], default: 'en' },
  },
  { timestamps: true }
);

export const PlatformSettings = mongoose.model<IPlatformSettings>('PlatformSettings', platformSettingsSchema);
