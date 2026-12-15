import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { UserRole } from '../models/User';
import { recordAuditLog } from '../utils/audit';

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      await recordAuditLog({
        actorId: req.user._id as any,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        action: `UNAUTHORIZED_ACCESS_${req.method}_${req.originalUrl}`,
        targetType: 'Route',
        result: 'denied',
        details: `Role ${req.user.role} attempted to access route restricted to ${allowedRoles.join(', ')}`,
      });
      res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission for this resource.',
      });
      return;
    }

    if ((req.user.role === 'police' || req.user.role === 'lawyer') && req.user.verificationStatus !== 'approved') {
      res.status(403).json({
        success: false,
        message: `Your ${req.user.role} account verification is currently '${req.user.verificationStatus}'. Administrator approval is required.`,
      });
      return;
    }

    next();
  };
}
