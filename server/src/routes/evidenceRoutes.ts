import { Router } from 'express';
import { downloadEvidence, getEvidence, listEvidence, uploadEvidence } from '../controllers/evidenceController';
import { authenticate } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { uploadMiddleware } from '../middleware/upload';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate, authorizeRoles('police'));

router.post('/', uploadMiddleware.single('file'), asyncHandler(uploadEvidence));
router.get('/', asyncHandler(listEvidence));
router.get('/:id', asyncHandler(getEvidence));
router.get('/:id/download', asyncHandler(downloadEvidence));

export default router;
