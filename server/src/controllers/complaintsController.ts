import { Response } from 'express';
import { z } from 'zod';
import { Complaint } from '../models/Complaint';
import { AuthRequest } from '../middleware/auth';
import { recordAuditLog } from '../utils/audit';

const createComplaintSchema = z.object({
  complainantName: z.string().min(2),
  contactDetails: z.string().min(5),
  incidentLocation: z.string().min(2),
  incidentDate: z.string(),
  incidentCategory: z.string().min(2),
  incidentDescription: z.string().min(10),
  supportingInfo: z.string().optional(),
  attachmentDocumentId: z.string().optional(),
  aiDraftText: z.string().optional(),
  status: z.enum(['draft', 'submitted']).default('draft'),
});

export async function createComplaint(req: AuthRequest, res: Response): Promise<void> {
  const parsed = createComplaintSchema.parse(req.body);
  const complaint = await Complaint.create({
    ...parsed,
    citizenId: req.user!._id,
    incidentDate: new Date(parsed.incidentDate),
  });

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: `COMPLAINT_CREATED_${parsed.status.toUpperCase()}`,
    targetType: 'Complaint',
    targetId: String(complaint._id),
    result: 'success',
  });

  res.status(201).json({ success: true, data: complaint });
}

export async function listComplaints(req: AuthRequest, res: Response): Promise<void> {
  const { status, search } = req.query;
  const filter: Record<string, any> = {};

  if (req.user!.role === 'citizen') {
    filter.citizenId = req.user!._id;
  } else if (req.user!.role === 'police') {
    // Police see submitted/under_review/fir_drafted/closed complaints (never private citizen drafts)
    filter.status = { $in: ['submitted', 'under_review', 'fir_drafted', 'closed'] };
  }

  if (status && typeof status === 'string' && status !== 'all') {
    if (req.user!.role === 'police' && status === 'draft') {
      res.json({ success: true, data: [] });
      return;
    }
    filter.status = status;
  }

  if (search && typeof search === 'string' && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { complainantName: regex },
      { incidentCategory: regex },
      { incidentLocation: regex },
      { incidentDescription: regex },
    ];
  }

  const complaints = await Complaint.find(filter).sort({ updatedAt: -1 });
  res.json({ success: true, data: complaints });
}

export async function getComplaint(req: AuthRequest, res: Response): Promise<void> {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    res.status(404).json({ success: false, message: 'Complaint record not found.' });
    return;
  }

  const isOwner = String(complaint.citizenId) === String(req.user!._id);
  const isPoliceAllowed = req.user!.role === 'police' && complaint.status !== 'draft';
  const isAdmin = req.user!.role === 'admin';

  if (!isOwner && !isPoliceAllowed && !isAdmin) {
    res.status(403).json({ success: false, message: 'Access denied to this complaint record.' });
    return;
  }

  res.json({ success: true, data: complaint });
}

export async function updateComplaint(req: AuthRequest, res: Response): Promise<void> {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    res.status(404).json({ success: false, message: 'Complaint record not found.' });
    return;
  }

  if (req.user!.role === 'citizen') {
    if (String(complaint.citizenId) !== String(req.user!._id)) {
      res.status(403).json({ success: false, message: 'Access denied.' });
      return;
    }
    const citizenSchema = z.object({
      complainantName: z.string().min(2).optional(),
      contactDetails: z.string().min(5).optional(),
      incidentLocation: z.string().min(2).optional(),
      incidentDate: z.string().optional(),
      incidentCategory: z.string().min(2).optional(),
      incidentDescription: z.string().min(10).optional(),
      supportingInfo: z.string().optional(),
      aiDraftText: z.string().optional(),
      status: z.enum(['draft', 'submitted']).optional(),
    });
    const parsed = citizenSchema.parse(req.body);
    Object.assign(complaint, parsed);
    if (parsed.incidentDate) complaint.incidentDate = new Date(parsed.incidentDate);
    await complaint.save();
  } else if (req.user!.role === 'police') {
    if (complaint.status === 'draft') {
      res.status(403).json({ success: false, message: 'Cannot access unsubmitted citizen drafts.' });
      return;
    }
    const policeSchema = z.object({
      status: z.enum(['submitted', 'under_review', 'fir_drafted', 'closed']).optional(),
      officialNotes: z.string().optional(),
      firDraftText: z.string().optional(),
      reviewStatus: z.enum(['pending', 'reviewed', 'escalated']).optional(),
    });
    const parsed = policeSchema.parse(req.body);
    Object.assign(complaint, parsed);
    complaint.assignedPoliceId = req.user!._id as any;
    await complaint.save();
  } else {
    res.status(403).json({ success: false, message: 'Role not permitted to update complaints.' });
    return;
  }

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'COMPLAINT_UPDATED',
    targetType: 'Complaint',
    targetId: String(complaint._id),
    result: 'success',
    details: `Status: ${complaint.status}, Review: ${complaint.reviewStatus}`,
  });

  res.json({ success: true, data: complaint });
}
