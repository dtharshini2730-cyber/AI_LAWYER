import { Router } from 'express';
import {
  getAuditLogs,
  getPlatformSettings,
  getUsageMetrics,
  getUserById,
  listUsers,
  updatePlatformSettings,
  updateUser,
  updateUserRole,
  updateUserStatus,
  updateVerificationStatus,
} from '../controllers/usersController';
import { authenticate } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { asyncHandler } from '../utils/asyncHandler';

export const userAdminRouter = Router();
userAdminRouter.use(authenticate, authorizeRoles('admin'));
userAdminRouter.get('/', asyncHandler(listUsers));
userAdminRouter.get('/:id', asyncHandler(getUserById));
userAdminRouter.patch('/:id', asyncHandler(updateUser));
userAdminRouter.patch('/:id/status', asyncHandler(updateUserStatus));
userAdminRouter.patch('/:id/role', asyncHandler(updateUserRole));
userAdminRouter.patch('/:id/verification', asyncHandler(updateVerificationStatus));

export const adminRouter = Router();
adminRouter.use(authenticate, authorizeRoles('admin'));
adminRouter.get('/audit-logs', asyncHandler(getAuditLogs));
adminRouter.get('/usage', asyncHandler(getUsageMetrics));
adminRouter.get('/settings', asyncHandler(getPlatformSettings));
adminRouter.patch('/settings', asyncHandler(updatePlatformSettings));
