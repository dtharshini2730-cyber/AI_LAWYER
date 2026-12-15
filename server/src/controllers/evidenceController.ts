import { Response } from 'express';
import fs from 'fs';
import { z } from 'zod';
import { Evidence } from '../models/Evidence';
import { AuthRequest } from '../middleware/auth';
import { computeSha256FromFile } from '../utils/crypto';
import { recordAuditLog } from '../utils/audit';

export async function uploadEvidence(req: AuthRequest, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'Evidence file is required.' });
    return;
  }

  const schema = z.object({
    title: z.string().min(2),
    description: z.string().min(5),
    category: z.string().min(2),
    caseId: z.string().optional(),
  });
  const parsed = schema.parse(req.body);
  const sha256Hash = await computeSha256FromFile(req.file.path);

  const evidence = await Evidence.create({
    uploadedBy: req.user!._id,
    caseId: parsed.caseId || undefined,
    title: parsed.title,
    description: parsed.description,
    category: parsed.category,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    storagePath: req.file.path,
    sha256Hash,
    custodyEvents: [
      {
        actorId: req.user!._id,
        actorName: req.user!.fullName,
        action: 'EVIDENCE_UPLOADED',
        notes: `SHA-256 computed at intake: ${sha256Hash}`,
        timestamp: new Date(),
      },
    ],
  });

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'EVIDENCE_UPLOADED',
    targetType: 'Evidence',
    targetId: String(evidence._id),
    result: 'success',
    details: `SHA-256: ${sha256Hash}`,
  });

  const obj = evidence.toObject();
  delete (obj as any).storagePath;
  res.status(201).json({ success: true, data: obj });
}

export async function listEvidence(req: AuthRequest, res: Response): Promise<void> {
  const items = await Evidence.find({ uploadedBy: req.user!._id })
    .populate('caseId', 'title caseNumber')
    .sort({ createdAt: -1 });
  res.json({
    success: true,
    data: items.map((item) => {
      const obj = item.toObject();
      delete (obj as any).storagePath;
      return obj;
    }),
  });
}

export async function getEvidence(req: AuthRequest, res: Response): Promise<void> {
  const item = await Evidence.findOne({ _id: req.params.id, uploadedBy: req.user!._id }).populate(
    'caseId',
    'title caseNumber'
  );
  if (!item) {
    res.status(404).json({ success: false, message: 'Evidence record not found.' });
    return;
  }
  item.custodyEvents.push({
    actorId: req.user!._id as any,
    actorName: req.user!.fullName,
    action: 'EVIDENCE_ACCESSED',
    notes: 'Viewed evidence record details',
    timestamp: new Date(),
  });
  await item.save();

  const obj = item.toObject();
  delete (obj as any).storagePath;
  res.json({ success: true, data: obj });
}

export async function downloadEvidence(req: AuthRequest, res: Response): Promise<void> {
  const item = await Evidence.findOne({ _id: req.params.id, uploadedBy: req.user!._id });
  if (!item || !fs.existsSync(item.storagePath)) {
    res.status(404).json({ success: false, message: 'Evidence file not found.' });
    return;
  }
  item.custodyEvents.push({
    actorId: req.user!._id as any,
    actorName: req.user!.fullName,
    action: 'EVIDENCE_DOWNLOADED',
    notes: 'Downloaded evidence file',
    timestamp: new Date(),
  });
  await item.save();
  res.download(item.storagePath, item.originalName);
}
