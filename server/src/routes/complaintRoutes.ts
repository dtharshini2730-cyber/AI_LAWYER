import { Router } from 'express';
import { createComplaint, getComplaint, listComplaints, updateComplaint } from '../controllers/complaintsController';
import { authenticate } from '../middleware/auth';
import { authorizeRoles } from '../middleware/rbac';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.post('/', authorizeRoles('citizen'), asyncHandler(createComplaint));
router.get('/', authorizeRoles('citizen', 'police', 'admin'), asyncHandler(listComplaints));
router.get('/:id', authorizeRoles('citizen', 'police', 'admin'), asyncHandler(getComplaint));
router.patch('/:id', authorizeRoles('citizen', 'police'), asyncHandler(updateComplaint));

export default router;
