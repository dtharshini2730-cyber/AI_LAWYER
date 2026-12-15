import { Router } from 'express';
import { createCase, getCase, listCases, updateCase } from '../controllers/casesController';
import { authenticate } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate, authorizeRoles('lawyer', 'police'));

router.post('/', asyncHandler(createCase));
router.get('/', asyncHandler(listCases));
router.get('/:id', asyncHandler(getCase));
router.patch('/:id', asyncHandler(updateCase));

export default router;
