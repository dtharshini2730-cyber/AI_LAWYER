import { Router } from 'express';
import {
  aiStatus,
  bailAssistance,
  complaintDraft,
  deleteConversation,
  documentAnalysis,
  documentExplanation,
  documentGenerator,
  getConversation,
  legalAssistantChat,
  listConversations,
} from '../controllers/aiController';
import { authenticate } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/status', asyncHandler(aiStatus));
router.post('/legal-assistant', asyncHandler(legalAssistantChat));
router.get('/conversations', asyncHandler(listConversations));
router.get('/conversations/:id', asyncHandler(getConversation));
router.delete('/conversations/:id', asyncHandler(deleteConversation));

router.post('/complaint-draft', authorizeRoles('citizen'), asyncHandler(complaintDraft));
router.post('/document-explanation', authorizeRoles('citizen', 'lawyer'), asyncHandler(documentExplanation));
router.post('/document-analysis', authorizeRoles('lawyer'), asyncHandler(documentAnalysis));
router.post('/document-generator', authorizeRoles('lawyer'), asyncHandler(documentGenerator));
router.post('/bail-assistance', authorizeRoles('lawyer'), asyncHandler(bailAssistance));

export default router;
