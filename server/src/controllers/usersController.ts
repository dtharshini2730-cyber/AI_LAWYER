import { Response } from 'express';
import { z } from 'zod';
import { User } from '../models/User';
import { AuditLog } from '../models/AuditLog';
import { Complaint } from '../models/Complaint';
import { Case } from '../models/Case';
import { DocumentRecord } from '../models/Document';
import { Evidence } from '../models/Evidence';
import { CourtroomSession } from '../models/CourtroomSession';
import { Conversation } from '../models/Conversation';
import { PlatformSettings } from '../models/PlatformSettings';
import { AuthRequest } from '../middleware/auth';
import { recordAuditLog } from '../utils/audit';

export async function listUsers(req: AuthRequest, res: Response): Promise<void> {
  const { role, search, verificationStatus } = req.query;
  const filter: Record<string, any> = {};
  if (role && typeof role === 'string') filter.role = role;
  if (verificationStatus && typeof verificationStatus === 'string') filter.verificationStatus = verificationStatus;
  if (search && typeof search === 'string' && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { organization: regex }];
  }

  const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
  res.json({ success: true, data: users });
}

export async function getUserById(req: AuthRequest, res: Response): Promise<void> {
  const user = await User.findById(req.params.id).select('-passwordHash');
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }
  res.json({ success: true, data: user });
}

const updateUserSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  mobile: z.string().min(7).max(20).optional(),
  organization: z.string().max(150).optional(),
  credentialId: z.string().max(100).optional(),
});

export async function updateUser(req: AuthRequest, res: Response): Promise<void> {
  const parsed = updateUserSchema.parse(req.body);
  const user = await User.findByIdAndUpdate(req.params.id, parsed, { new: true }).select('-passwordHash');
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  await recordAuditLog({
    actorId: req.user?._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'ADMIN_UPDATE_USER',
    targetType: 'User',
    targetId: String(user._id),
    result: 'success',
  });

  res.json({ success: true, data: user });
}

export async function updateUserStatus(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({ status: z.enum(['active', 'inactive']) });
  const { status } = schema.parse(req.body);

  if (String(req.user?._id) === req.params.id && status === 'inactive') {
    res.status(400).json({ success: false, message: 'Administrators cannot deactivate their own account.' });
    return;
  }

  const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true }).select('-passwordHash');
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  await recordAuditLog({
    actorId: req.user?._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: `ADMIN_SET_USER_STATUS_${status.toUpperCase()}`,
    targetType: 'User',
    targetId: String(user._id),
    result: 'success',
  });

  res.json({ success: true, data: user });
}

export async function updateUserRole(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({ role: z.enum(['citizen', 'police', 'lawyer', 'admin']) });
  const { role } = schema.parse(req.body);

  const user = await User.findByIdAndUpdate(
    req.params.id,
    {
      role,
      verificationStatus: role === 'police' || role === 'lawyer' ? 'approved' : 'not_required',
    },
    { new: true }
  ).select('-passwordHash');

  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  await recordAuditLog({
    actorId: req.user?._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: `ADMIN_CHANGE_ROLE_TO_${role.toUpperCase()}`,
    targetType: 'User',
    targetId: String(user._id),
    result: 'success',
  });

  res.json({ success: true, data: user });
}

export async function updateVerificationStatus(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({ verificationStatus: z.enum(['pending', 'approved', 'rejected']) });
  const { verificationStatus } = schema.parse(req.body);

  const user = await User.findByIdAndUpdate(req.params.id, { verificationStatus }, { new: true }).select('-passwordHash');
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  await recordAuditLog({
    actorId: req.user?._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: `ADMIN_VERIFICATION_${verificationStatus.toUpperCase()}`,
    targetType: 'User',
    targetId: String(user._id),
    result: 'success',
  });

  res.json({ success: true, data: user });
}

export async function getAuditLogs(req: AuthRequest, res: Response): Promise<void> {
  const limit = Math.min(parseInt(String(req.query.limit || '100'), 10), 250);
  const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(limit);
  res.json({ success: true, data: logs });
}

export async function getUsageMetrics(_req: AuthRequest, res: Response): Promise<void> {
  const [users, complaints, cases, documents, evidence, simulations, conversations, pendingVerifications] =
    await Promise.all([
      User.countDocuments(),
      Complaint.countDocuments(),
      Case.countDocuments(),
      DocumentRecord.countDocuments(),
      Evidence.countDocuments(),
      CourtroomSession.countDocuments(),
      Conversation.countDocuments(),
      User.countDocuments({ verificationStatus: 'pending' }),
    ]);

  res.json({
    success: true,
    data: {
      users,
      complaints,
      cases,
      documents,
      evidence,
      simulations,
      conversations,
      pendingVerifications,
    },
  });
}

export async function getPlatformSettings(_req: AuthRequest, res: Response): Promise<void> {
  let settings = await PlatformSettings.findOne({ key: 'global' });
  if (!settings) {
    settings = await PlatformSettings.create({ key: 'global' });
  }
  res.json({ success: true, data: settings });
}

export async function updatePlatformSettings(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    platformName: z.string().min(2).max(80).optional(),
    allowLawyerRegistration: z.boolean().optional(),
    allowPoliceRegistration: z.boolean().optional(),
    requireVerificationForPoliceAndLawyer: z.boolean().optional(),
    defaultAiLanguage: z.enum(['en', 'ta', 'te', 'hi']).optional(),
  });
  const parsed = schema.parse(req.body);
  const settings = await PlatformSettings.findOneAndUpdate({ key: 'global' }, parsed, { new: true, upsert: true });

  await recordAuditLog({
    actorId: req.user?._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'ADMIN_UPDATE_SETTINGS',
    targetType: 'PlatformSettings',
    result: 'success',
  });

  res.json({ success: true, data: settings });
}
