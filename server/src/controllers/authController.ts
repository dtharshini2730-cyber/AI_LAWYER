import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User';
import { PlatformSettings } from '../models/PlatformSettings';
import { env } from '../config/env';
import { AuthRequest } from '../middleware/auth';
import { recordAuditLog } from '../utils/audit';

const registerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  mobile: z.string().min(7).max(20),
  password: z.string().min(8).max(100),
  role: z.enum(['citizen', 'police', 'lawyer']).default('citizen'),
  credentialId: z.string().optional(),
  organization: z.string().optional(),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms and conditions.' }),
  }),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function signToken(userId: string, role: string): string {
  return jwt.sign({ userId, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn as any });
}

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.parse(req.body);
  const existing = await User.findOne({ email: parsed.email.toLowerCase() });
  if (existing) {
    res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    return;
  }

  const settings = await PlatformSettings.findOne({ key: 'global' });
  if (parsed.role === 'lawyer' && settings && !settings.allowLawyerRegistration) {
    res.status(403).json({ success: false, message: 'Lawyer registration is currently disabled by administrator.' });
    return;
  }
  if (parsed.role === 'police' && settings && !settings.allowPoliceRegistration) {
    res.status(403).json({ success: false, message: 'Police registration is currently disabled by administrator.' });
    return;
  }

  const needsVerification = parsed.role === 'police' || parsed.role === 'lawyer';
  const passwordHash = await bcrypt.hash(parsed.password, 10);

  const user = await User.create({
    fullName: parsed.fullName,
    email: parsed.email.toLowerCase(),
    mobile: parsed.mobile,
    passwordHash,
    role: parsed.role,
    status: 'active',
    verificationStatus: needsVerification ? 'pending' : 'not_required',
    credentialId: parsed.credentialId,
    organization: parsed.organization,
  });

  await recordAuditLog({
    actorId: user._id as any,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    targetType: 'User',
    targetId: String(user._id),
    result: 'success',
    details: `Registered as ${user.role} (verification: ${user.verificationStatus})`,
  });

  const token = signToken(String(user._id), user.role);

  res.status(201).json({
    success: true,
    message: needsVerification
      ? 'Registration successful. Your account is pending administrator verification.'
      : 'Registration successful.',
    data: {
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
        verificationStatus: user.verificationStatus,
        credentialId: user.credentialId,
        organization: user.organization,
      },
    },
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.parse(req.body);
  const user = await User.findOne({ email: parsed.email.toLowerCase() });

  if (!user) {
    res.status(401).json({ success: false, message: 'Invalid email or password.' });
    return;
  }

  const valid = await bcrypt.compare(parsed.password, user.passwordHash);
  if (!valid) {
    await recordAuditLog({
      actorId: user._id as any,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'LOGIN_FAILED',
      targetType: 'User',
      targetId: String(user._id),
      result: 'failure',
      details: 'Invalid password',
    });
    res.status(401).json({ success: false, message: 'Invalid email or password.' });
    return;
  }

  if (user.status !== 'active') {
    res.status(403).json({ success: false, message: 'Your account is deactivated. Contact an administrator.' });
    return;
  }

  user.lastLoginAt = new Date();
  await user.save();

  await recordAuditLog({
    actorId: user._id as any,
    actorEmail: user.email,
    actorRole: user.role,
    action: 'LOGIN_SUCCESS',
    targetType: 'User',
    targetId: String(user._id),
    result: 'success',
  });

  const token = signToken(String(user._id), user.role);

  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
        verificationStatus: user.verificationStatus,
        credentialId: user.credentialId,
        organization: user.organization,
        isDemo: user.isDemo,
      },
    },
  });
}

export async function me(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Not authenticated' });
    return;
  }
  res.json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        mobile: req.user.mobile,
        role: req.user.role,
        status: req.user.status,
        verificationStatus: req.user.verificationStatus,
        credentialId: req.user.credentialId,
        organization: req.user.organization,
        isDemo: req.user.isDemo,
        createdAt: req.user.createdAt,
      },
    },
  });
}

export async function logout(req: AuthRequest, res: Response): Promise<void> {
  if (req.user) {
    await recordAuditLog({
      actorId: req.user._id as any,
      actorEmail: req.user.email,
      actorRole: req.user.role,
      action: 'LOGOUT',
      targetType: 'User',
      targetId: String(req.user._id),
      result: 'success',
    });
  }
  res.json({ success: true, message: 'Logged out successfully.' });
}
