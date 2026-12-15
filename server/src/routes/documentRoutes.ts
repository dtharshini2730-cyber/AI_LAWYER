import { Router } from 'express';
import {
  deleteDocument,
  downloadDocument,
  getDocument,
  listDocuments,
  saveGeneratedDraft,
  uploadDocument,
} from '../controllers/documentsController';
import { authenticate } from '../middleware/auth';
import { uploadMiddleware } from '../middleware/upload';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.post('/upload', uploadMiddleware.single('file'), asyncHandler(uploadDocument));
router.post('/save-draft', asyncHandler(saveGeneratedDraft));
router.get('/', asyncHandler(listDocuments));
router.get('/:id', asyncHandler(getDocument));
router.get('/:id/download', asyncHandler(downloadDocument));
router.delete('/:id', asyncHandler(deleteDocument));

export default router;
