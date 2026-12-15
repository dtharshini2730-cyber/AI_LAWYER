import { Response } from 'express';
import { z } from 'zod';
import { CourtroomSession } from '../models/CourtroomSession';
import { AuthRequest } from '../middleware/auth';
import {
  buildPhaseSequence,
  executeCourtroomTurn,
  generateCourtroomReport,
} from '../services/courtroomStateMachine';
import { recordAuditLog } from '../utils/audit';

const createSessionSchema = z.object({
  scenarioTitle: z.string().min(3).max(160),
  caseType: z.string().min(2).max(100),
  caseDescription: z.string().min(10),
  incidentFacts: z.string().min(10),
  witnessFacts: z.string().optional(),
  language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
  totalRounds: z.number().int().min(1).max(3).default(1),
  enabledRoles: z
    .object({
      judge: z.boolean().default(true),
      prosecutor: z.boolean().default(true),
      defense: z.boolean().default(true),
      witness: z.boolean().default(false),
    })
    .default({ judge: true, prosecutor: true, defense: true, witness: false }),
  evidenceNotes: z.array(z.string()).default([]),
  evidenceDocumentIds: z.array(z.string()).default([]),
});

function formatSessionResponse(session: any) {
  const sequence = buildPhaseSequence(session);
  const currentPhase = sequence[session.currentPhaseIndex] || null;
  return {
    ...session.toObject(),
    phaseSequence: sequence,
    currentPhase,
  };
}

export async function createSession(req: AuthRequest, res: Response): Promise<void> {
  const parsed = createSessionSchema.parse(req.body);
  const session = await CourtroomSession.create({
    ...parsed,
    userId: req.user!._id,
    factsConfirmed: false,
    status: 'setup',
    currentPhaseIndex: 0,
    turns: [],
  });

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'COURTROOM_SESSION_CREATED',
    targetType: 'CourtroomSession',
    targetId: String(session._id),
    result: 'success',
  });

  res.status(201).json({ success: true, data: formatSessionResponse(session) });
}

export async function listSessions(req: AuthRequest, res: Response): Promise<void> {
  const sessions = await CourtroomSession.find({ userId: req.user!._id }).sort({ updatedAt: -1 });
  res.json({ success: true, data: sessions.map(formatSessionResponse) });
}

export async function getSession(req: AuthRequest, res: Response): Promise<void> {
  const session = await CourtroomSession.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!session) {
    res.status(404).json({ success: false, message: 'Courtroom simulation session not found.' });
    return;
  }
  res.json({ success: true, data: formatSessionResponse(session) });
}

export async function confirmAndStartSession(req: AuthRequest, res: Response): Promise<void> {
  const session = await CourtroomSession.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!session) {
    res.status(404).json({ success: false, message: 'Session not found.' });
    return;
  }

  if (session.status === 'completed') {
    res.status(400).json({ success: false, message: 'Completed sessions cannot be restarted.' });
    return;
  }

  session.factsConfirmed = true;
  session.status = 'active';
  await session.save();

  res.json({ success: true, data: formatSessionResponse(session) });
}

export async function executeTurn(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({ userInput: z.string().max(3000).optional() });
  const { userInput } = schema.parse(req.body || {});

  const session = await CourtroomSession.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!session) {
    res.status(404).json({ success: false, message: 'Session not found.' });
    return;
  }

  if (!session.factsConfirmed) {
    res.status(400).json({ success: false, message: 'Please confirm scenario facts before starting turns.' });
    return;
  }

  if (session.status !== 'active') {
    res.status(400).json({
      success: false,
      message: `Session is currently '${session.status}'. Resume or start the session to run a turn.`,
    });
    return;
  }

  const { phaseDef, content, isLastPhase } = await executeCourtroomTurn(session, userInput);

  session.turns.push({
    turnNumber: session.turns.length + 1,
    phase: phaseDef.phase,
    speakerRole: phaseDef.speakerRole,
    speakerLabel: phaseDef.speakerLabel,
    content,
    userInput: userInput?.trim() || undefined,
    timestamp: new Date(),
  });

  session.currentPhaseIndex += 1;
  if (isLastPhase) {
    session.status = 'completed';
  }

  await session.save();
  res.json({ success: true, data: formatSessionResponse(session) });
}

export async function pauseSession(req: AuthRequest, res: Response): Promise<void> {
  const session = await CourtroomSession.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!session) {
    res.status(404).json({ success: false, message: 'Session not found.' });
    return;
  }
  if (session.status !== 'active') {
    res.status(400).json({ success: false, message: 'Only active sessions can be paused.' });
    return;
  }
  session.status = 'paused';
  await session.save();
  res.json({ success: true, data: formatSessionResponse(session) });
}

export async function resumeSession(req: AuthRequest, res: Response): Promise<void> {
  const session = await CourtroomSession.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!session) {
    res.status(404).json({ success: false, message: 'Session not found.' });
    return;
  }
  if (session.status !== 'paused') {
    res.status(400).json({ success: false, message: 'Only paused sessions can be resumed.' });
    return;
  }
  session.status = 'active';
  await session.save();
  res.json({ success: true, data: formatSessionResponse(session) });
}

export async function completeSession(req: AuthRequest, res: Response): Promise<void> {
  const session = await CourtroomSession.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!session) {
    res.status(404).json({ success: false, message: 'Session not found.' });
    return;
  }

  if (session.turns.length === 0) {
    res.status(400).json({ success: false, message: 'Run at least one turn before completing the simulation.' });
    return;
  }

  const report = await generateCourtroomReport(session);
  session.report = report;
  session.status = 'completed';
  await session.save();

  await recordAuditLog({
    actorId: req.user!._id as any,
    actorEmail: req.user!.email,
    actorRole: req.user!.role,
    action: 'COURTROOM_SESSION_COMPLETED',
    targetType: 'CourtroomSession',
    targetId: String(session._id),
    result: 'success',
  });

  res.json({ success: true, data: formatSessionResponse(session) });
}

export async function getReport(req: AuthRequest, res: Response): Promise<void> {
  const session = await CourtroomSession.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!session) {
    res.status(404).json({ success: false, message: 'Session not found.' });
    return;
  }

  if (!session.report) {
    if (session.turns.length === 0) {
      res.status(400).json({ success: false, message: 'No turns recorded yet to generate a report.' });
      return;
    }
    session.report = await generateCourtroomReport(session);
    session.status = 'completed';
    await session.save();
  }

  res.json({ success: true, data: { session: formatSessionResponse(session), report: session.report } });
}
