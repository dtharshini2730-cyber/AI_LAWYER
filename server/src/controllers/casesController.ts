import { Response } from 'express';
import { z } from 'zod';
import { Case } from '../models/Case';
import { AuthRequest } from '../middleware/auth';
import { recordAuditLog } from '../utils/audit';

const caseSchema = z.object({
  title: z.string().min(2),
  caseNumber: z.string().min(2),
  clientId: z.string().optional(),
  category: z.string().min(2),
  courtName: z.string().optional(),
  description: z.string().min(5),
  status: z.enum(['open', 'in_progress', 'pending_hearing', 'closed']).optional(),
  hearingDate: z.string().optional(),
  notes: z.string().optional(),
  relatedComplaintIds: z.array(z.string()).optional(),
});

export async function createCase(req: AuthRequest, res: Response): Promise<void> {
  const parsed = caseSchema.parse(req.body);
  const ownerRole = req.user!.role === 'police' ? 'police' : 'lawyer';

  const newCase = await Case.create({
    ...parsed,
    ownerId: req.user!._id,
    ownerRole,
    hearingDate: parsed.hearingDate ? new Date(parsed.hearingDate) : undefined,
  });

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'CASE_CREATED',
    targetType: 'Case',
    targetId: String(newCase._id),
    result: 'success',
  });

  res.status(201).json({ success: true, data: newCase });
}

export async function listCases(req: AuthRequest, res: Response): Promise<void> {
  const { status, search } = req.query;
  const filter: Record<string, any> = { ownerId: req.user!._id };
  if (status && typeof status === 'string' && status !== 'all') filter.status = status;
  if (search && typeof search === 'string' && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ title: regex }, { caseNumber: regex }, { category: regex }, { courtName: regex }];
  }

  const cases = await Case.find(filter).populate('clientId', 'fullName email mobile').sort({ updatedAt: -1 });
  res.json({ success: true, data: cases });
}

export async function getCase(req: AuthRequest, res: Response): Promise<void> {
  const record = await Case.findOne({ _id: req.params.id, ownerId: req.user!._id }).populate(
    'clientId',
    'fullName email mobile'
  );
  if (!record) {
    res.status(404).json({ success: false, message: 'Case record not found.' });
    return;
  }
  res.json({ success: true, data: record });
}

export async function updateCase(req: AuthRequest, res: Response): Promise<void> {
  const parsed = caseSchema.partial().parse(req.body);
  const updateData: any = { ...parsed };
  if (parsed.hearingDate !== undefined) {
    updateData.hearingDate = parsed.hearingDate ? new Date(parsed.hearingDate) : null;
  }

  const record = await Case.findOneAndUpdate({ _id: req.params.id, ownerId: req.user!._id }, updateData, {
    new: true,
  }).populate('clientId', 'fullName email mobile');

  if (!record) {
    res.status(404).json({ success: false, message: 'Case record not found.' });
    return;
  }

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'CASE_UPDATED',
    targetType: 'Case',
    targetId: String(record._id),
    result: 'success',
  });

  res.json({ success: true, data: record });
}
