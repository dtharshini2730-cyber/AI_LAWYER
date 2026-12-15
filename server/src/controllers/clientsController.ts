import { Response } from 'express';
import { z } from 'zod';
import { Client } from '../models/Client';
import { Case } from '../models/Case';
import { AuthRequest } from '../middleware/auth';
import { recordAuditLog } from '../utils/audit';

const clientSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  mobile: z.string().min(5),
  address: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(['active', 'archived']).optional(),
});

export async function createClient(req: AuthRequest, res: Response): Promise<void> {
  const parsed = clientSchema.parse(req.body);
  const client = await Client.create({
    ...parsed,
    lawyerId: req.user!._id,
  });

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'CLIENT_CREATED',
    targetType: 'Client',
    targetId: String(client._id),
    result: 'success',
  });

  res.status(201).json({ success: true, data: client });
}

export async function listClients(req: AuthRequest, res: Response): Promise<void> {
  const { search, status } = req.query;
  const filter: Record<string, any> = { lawyerId: req.user!._id };
  if (status && typeof status === 'string' && status !== 'all') filter.status = status;
  if (search && typeof search === 'string' && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { mobile: regex }];
  }

  const clients = await Client.find(filter).sort({ updatedAt: -1 });
  res.json({ success: true, data: clients });
}

export async function getClient(req: AuthRequest, res: Response): Promise<void> {
  const client = await Client.findOne({ _id: req.params.id, lawyerId: req.user!._id });
  if (!client) {
    res.status(404).json({ success: false, message: 'Client not found.' });
    return;
  }
  const cases = await Case.find({ clientId: client._id, ownerId: req.user!._id }).sort({ updatedAt: -1 });
  res.json({ success: true, data: { client, cases } });
}

export async function updateClient(req: AuthRequest, res: Response): Promise<void> {
  const parsed = clientSchema.partial().parse(req.body);
  const client = await Client.findOneAndUpdate({ _id: req.params.id, lawyerId: req.user!._id }, parsed, { new: true });
  if (!client) {
    res.status(404).json({ success: false, message: 'Client not found.' });
    return;
  }
  res.json({ success: true, data: client });
}

export async function deleteClient(req: AuthRequest, res: Response): Promise<void> {
  const client = await Client.findOneAndDelete({ _id: req.params.id, lawyerId: req.user!._id });
  if (!client) {
    res.status(404).json({ success: false, message: 'Client not found.' });
    return;
  }
  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'CLIENT_DELETED',
    targetType: 'Client',
    targetId: String(client._id),
    result: 'success',
  });
  res.json({ success: true, message: 'Client deleted.' });
}
