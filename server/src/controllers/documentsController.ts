import { Response } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { DocumentRecord } from '../models/Document';
import { AuthRequest } from '../middleware/auth';
import { computeSha256FromFile, computeSha256FromBuffer } from '../utils/crypto';
import { recordAuditLog } from '../utils/audit';

export async function uploadDocument(req: AuthRequest, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'No file uploaded.' });
    return;
  }

  const documentType = String(req.body.documentType || 'General Legal Document');
  const sha256Hash = await computeSha256FromFile(req.file.path);

  let contentPreview = '';
  if (req.file.mimetype === 'text/plain' || req.file.mimetype === 'text/markdown') {
    contentPreview = fs.readFileSync(req.file.path, 'utf-8').slice(0, 15000);
  }

  const doc = await DocumentRecord.create({
    ownerId: req.user!._id,
    ownerRole: req.user!.role,
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    storagePath: req.file.path,
    documentType,
    sha256Hash,
    contentPreview,
  });

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'DOCUMENT_UPLOADED',
    targetType: 'Document',
    targetId: String(doc._id),
    result: 'success',
    details: `${doc.originalName} (${doc.sizeBytes} bytes)`,
  });

  res.status(201).json({ success: true, data: sanitizeDoc(doc) });
}

export async function saveGeneratedDraft(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    title: z.string().min(2),
    content: z.string().min(10),
    draftCategory: z.string().min(2),
  });
  const parsed = schema.parse(req.body);

  const uploadDir = path.resolve(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
  const fileName = `draft-${Date.now()}.txt`;
  const storagePath = path.join(uploadDir, fileName);
  const buffer = Buffer.from(parsed.content, 'utf-8');
  fs.writeFileSync(storagePath, buffer);
  const sha256Hash = computeSha256FromBuffer(buffer);

  const doc = await DocumentRecord.create({
    ownerId: req.user!._id,
    ownerRole: req.user!.role,
    fileName,
    originalName: `${parsed.title.replace(/[^a-zA-Z0-9-_ ]/g, '_')}.txt`,
    mimeType: 'text/plain',
    sizeBytes: buffer.length,
    storagePath,
    documentType: parsed.draftCategory,
    sha256Hash,
    contentPreview: parsed.content.slice(0, 15000),
    isDraft: true,
    draftCategory: parsed.draftCategory,
  });

  res.status(201).json({ success: true, data: sanitizeDoc(doc) });
}

export async function listDocuments(req: AuthRequest, res: Response): Promise<void> {
  const docs = await DocumentRecord.find({ ownerId: req.user!._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: docs.map(sanitizeDoc) });
}

export async function getDocument(req: AuthRequest, res: Response): Promise<void> {
  const doc = await DocumentRecord.findOne({ _id: req.params.id, ownerId: req.user!._id });
  if (!doc) {
    res.status(404).json({ success: false, message: 'Document not found.' });
    return;
  }
  res.json({ success: true, data: sanitizeDoc(doc) });
}

export async function downloadDocument(req: AuthRequest, res: Response): Promise<void> {
  const doc = await DocumentRecord.findOne({ _id: req.params.id, ownerId: req.user!._id });
  if (!doc) {
    res.status(404).json({ success: false, message: 'Document not found.' });
    return;
  }
  if (!fs.existsSync(doc.storagePath)) {
    res.status(404).json({ success: false, message: 'Stored file is missing on server.' });
    return;
  }
  res.download(doc.storagePath, doc.originalName);
}

export async function deleteDocument(req: AuthRequest, res: Response): Promise<void> {
  const doc = await DocumentRecord.findOneAndDelete({ _id: req.params.id, ownerId: req.user!._id });
  if (!doc) {
    res.status(404).json({ success: false, message: 'Document not found.' });
    return;
  }
  if (fs.existsSync(doc.storagePath)) {
    fs.unlinkSync(doc.storagePath);
  }
  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'DOCUMENT_DELETED',
    targetType: 'Document',
    targetId: String(doc._id),
    result: 'success',
  });
  res.json({ success: true, message: 'Document deleted.' });
}

function sanitizeDoc(doc: any) {
  const obj = doc.toObject();
  delete obj.storagePath;
  return obj;
}
