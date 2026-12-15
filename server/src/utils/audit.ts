import { AuditLog } from '../models/AuditLog';
import { Types } from 'mongoose';

interface AuditEntry {
  actorId?: Types.ObjectId | string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  result: 'success' | 'failure' | 'denied';
  details?: string;
}

export async function recordAuditLog(entry: AuditEntry): Promise<void> {
  try {
    await AuditLog.create({
      actorId: entry.actorId,
      actorEmail: entry.actorEmail,
      actorRole: entry.actorRole,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      result: entry.result,
      details: entry.details,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err);
  }
}
