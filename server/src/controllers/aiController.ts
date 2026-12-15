import { Response } from 'express';
import { z } from 'zod';
import { Conversation } from '../models/Conversation';
import { DocumentRecord } from '../models/Document';
import { AuthRequest } from '../middleware/auth';
import {
  analyzeLegalDocument,
  explainDocumentForCitizen,
  generateBailAssistance,
  generateComplaintDraft,
  generateLegalAssistantReply,
  generateLegalDocumentDraft,
  getAiConfigStatus,
} from '../services/aiService';

export async function aiStatus(_req: AuthRequest, res: Response): Promise<void> {
  res.json({ success: true, data: getAiConfigStatus() });
}

export async function legalAssistantChat(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    conversationId: z.string().optional(),
    message: z.string().min(1).max(4000),
    language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
  });
  const parsed = schema.parse(req.body);

  let conversation = parsed.conversationId
    ? await Conversation.findOne({ _id: parsed.conversationId, userId: req.user!._id })
    : null;

  if (!conversation) {
    conversation = await Conversation.create({
      userId: req.user!._id,
      title: parsed.message.slice(0, 60),
      language: parsed.language,
      messages: [],
    });
  }

  const history = conversation.messages.map((m) => ({ role: m.role, content: m.content }));
  const { answer, sources } = await generateLegalAssistantReply({
    question: parsed.message,
    language: parsed.language,
    history,
  });

  conversation.messages.push(
    { role: 'user', content: parsed.message, sources: [], timestamp: new Date() },
    { role: 'assistant', content: answer, sources, timestamp: new Date() }
  );
  await conversation.save();

  res.json({ success: true, data: conversation });
}

export async function listConversations(req: AuthRequest, res: Response): Promise<void> {
  const list = await Conversation.find({ userId: req.user!._id }).sort({ updatedAt: -1 });
  res.json({ success: true, data: list });
}

export async function getConversation(req: AuthRequest, res: Response): Promise<void> {
  const conv = await Conversation.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!conv) {
    res.status(404).json({ success: false, message: 'Conversation not found.' });
    return;
  }
  res.json({ success: true, data: conv });
}

export async function deleteConversation(req: AuthRequest, res: Response): Promise<void> {
  const conv = await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.user!._id });
  if (!conv) {
    res.status(404).json({ success: false, message: 'Conversation not found.' });
    return;
  }
  res.json({ success: true, message: 'Conversation deleted.' });
}

export async function complaintDraft(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    complainantName: z.string().min(2),
    contactDetails: z.string().min(5),
    incidentLocation: z.string().min(2),
    incidentDate: z.string(),
    incidentCategory: z.string().min(2),
    incidentDescription: z.string().min(10),
    supportingInfo: z.string().optional(),
    language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
  });
  const parsed = schema.parse(req.body);
  const draftText = await generateComplaintDraft(parsed);
  res.json({ success: true, data: { draftText } });
}

export async function documentAnalysis(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    documentId: z.string().optional(),
    documentName: z.string().optional(),
    documentText: z.string().optional(),
    language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
  });
  const parsed = schema.parse(req.body);

  let docName = parsed.documentName || 'Uploaded Document';
  let docText = parsed.documentText || '';
  let docRecord: any = null;

  if (parsed.documentId) {
    docRecord = await DocumentRecord.findOne({ _id: parsed.documentId, ownerId: req.user!._id });
    if (!docRecord) {
      res.status(404).json({ success: false, message: 'Document not found.' });
      return;
    }
    docName = docRecord.originalName;
    if (!docText) docText = docRecord.contentPreview || '';
  }

  if (!docText || docText.trim().length < 20) {
    res.status(400).json({
      success: false,
      message: 'Readable text content is required for analysis (upload a .txt/.md file or paste document text).',
    });
    return;
  }

  const analysis = await analyzeLegalDocument({
    documentName: docName,
    documentText: docText,
    language: parsed.language,
  });
  if (docRecord) {
    docRecord.analysisResult = { ...analysis, analyzedAt: new Date() };
    await docRecord.save();
  }

  res.json({ success: true, data: analysis });
}

export async function documentExplanation(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    documentId: z.string().optional(),
    documentName: z.string().optional(),
    documentText: z.string().optional(),
    language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
  });
  const parsed = schema.parse(req.body);

  let docName = parsed.documentName || 'Document';
  let docText = parsed.documentText || '';

  if (parsed.documentId) {
    const docRecord = await DocumentRecord.findOne({ _id: parsed.documentId, ownerId: req.user!._id });
    if (!docRecord) {
      res.status(404).json({ success: false, message: 'Document not found.' });
      return;
    }
    docName = docRecord.originalName;
    if (!docText) docText = docRecord.contentPreview || '';
  }

  if (!docText || docText.trim().length < 15) {
    res.status(400).json({
      success: false,
      message: 'Please provide document text or select a text document with readable content.',
    });
    return;
  }

  const explanation = await explainDocumentForCitizen({
    documentName: docName,
    documentText: docText,
    language: parsed.language,
  });

  res.json({ success: true, data: { explanation } });
}

export async function documentGenerator(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    templateType: z.string().min(2),
    title: z.string().min(2),
    parties: z.string().min(2),
    factsAndInstructions: z.string().min(10),
    language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
  });
  const parsed = schema.parse(req.body);
  const draftText = await generateLegalDocumentDraft(parsed);
  res.json({ success: true, data: { draftText } });
}

export async function bailAssistance(req: AuthRequest, res: Response): Promise<void> {
  const schema = z.object({
    caseTitle: z.string().min(2),
    offenseCategory: z.string().min(2),
    custodyStatus: z.string().min(2),
    keyFacts: z.string().min(10),
    supportingGrounds: z.string().min(5),
    language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
  });
  const parsed = schema.parse(req.body);
  const guidanceText = await generateBailAssistance(parsed);
  res.json({ success: true, data: { guidanceText } });
}
