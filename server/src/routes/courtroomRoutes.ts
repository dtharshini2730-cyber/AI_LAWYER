import { Router } from 'express';
import {
  completeSession,
  confirmAndStartSession,
  createSession,
  executeTurn,
  getReport,
  getSession,
  listSessions,
  pauseSession,
  resumeSession,
} from '../controllers/courtroomController';
import { authenticate } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate, authorizeRoles('lawyer'));

router.post('/sessions', asyncHandler(createSession));
router.get('/sessions', asyncHandler(listSessions));
router.get('/sessions/:id', asyncHandler(getSession));
router.post('/sessions/:id/start', asyncHandler(confirmAndStartSession));
router.post('/sessions/:id/turn', asyncHandler(executeTurn));
router.post('/sessions/:id/pause', asyncHandler(pauseSession));
router.post('/sessions/:id/resume', asyncHandler(resumeSession));
router.post('/sessions/:id/complete', asyncHandler(completeSession));
router.get('/sessions/:id/report', asyncHandler(getReport));

export default router;
