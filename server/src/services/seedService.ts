import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { PlatformSettings } from '../models/PlatformSettings';
import { Client } from '../models/Client';
import { Case } from '../models/Case';
import { Complaint } from '../models/Complaint';
import { CourtroomSession } from '../models/CourtroomSession';

export async function seedInitialData(): Promise<void> {
  const settingsCount = await PlatformSettings.countDocuments();
  if (settingsCount === 0) {
    await PlatformSettings.create({ key: 'global' });
  }

  const userCount = await User.countDocuments();
  if (userCount > 0) {
    return;
  }

  const demoPasswordHash = await bcrypt.hash('Veritax@123', 10);

  const [citizen, police, lawyer, admin] = await User.create([
    {
      fullName: 'Aarav Sharma (Demo Citizen)',
      email: 'citizen@veritax.demo',
      mobile: '+91-9800000001',
      passwordHash: demoPasswordHash,
      role: 'citizen',
      status: 'active',
      verificationStatus: 'not_required',
      isDemo: true,
    },
    {
      fullName: 'Inspector Vikram Rao (Demo Police)',
      email: 'police@veritax.demo',
      mobile: '+91-9800000002',
      passwordHash: demoPasswordHash,
      role: 'police',
      status: 'active',
      verificationStatus: 'approved',
      credentialId: 'POL-TN-2048',
      organization: 'Central Cyber & Metro Precinct',
      isDemo: true,
    },
    {
      fullName: 'Adv. Meera Nair (Demo Lawyer)',
      email: 'lawyer@veritax.demo',
      mobile: '+91-9800000003',
      passwordHash: demoPasswordHash,
      role: 'lawyer',
      status: 'active',
      verificationStatus: 'approved',
      credentialId: 'BAR-IND-44910',
      organization: 'Nair & Associates Chambers',
      isDemo: true,
    },
    {
      fullName: 'System Administrator (Demo Admin)',
      email: 'admin@veritax.demo',
      mobile: '+91-9800000004',
      passwordHash: demoPasswordHash,
      role: 'admin',
      status: 'active',
      verificationStatus: 'approved',
      organization: 'JM Vertex Technologies',
      isDemo: true,
    },
  ]);

  // Seed one clearly labelled sample client, case, complaint, and courtroom setup so dashboards are immediately testable
  const sampleClient = await Client.create({
    lawyerId: lawyer._id,
    fullName: 'Rohan Verma (Sample Client)',
    email: 'rohan.verma@example.com',
    mobile: '+91-9811112233',
    address: '42 Anna Salai, Chennai',
    notes: 'Sample demo client record for contract dispute matter.',
    status: 'active',
  });

  await Case.create({
    ownerId: lawyer._id,
    ownerRole: 'lawyer',
    clientId: sampleClient._id,
    title: 'Verma v. Apex Logistics (Sample Civil Matter)',
    caseNumber: 'DEMO-CIV-2026-014',
    category: 'Commercial Contract',
    courtName: 'City Civil Court',
    description: 'Sample demo case involving delayed commercial delivery and liquidated damages dispute.',
    status: 'in_progress',
    hearingDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    notes: 'Initial review of delivery receipts pending.',
  });

  await Complaint.create({
    citizenId: citizen._id,
    complainantName: 'Aarav Sharma (Demo Citizen)',
    contactDetails: '+91-9800000001',
    incidentLocation: 'MG Road Metro Station',
    incidentDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    incidentCategory: 'Property / Theft',
    incidentDescription: 'Sample demo complaint: Laptop bag went missing near the east exit security scanner around 18:30.',
    supportingInfo: 'Station CCTV camera #4 covers the east exit.',
    status: 'submitted',
    reviewStatus: 'pending',
  });

  await CourtroomSession.create({
    userId: lawyer._id,
    scenarioTitle: 'Sample Practice: Digital Payment Fraud Dispute',
    caseType: 'Cyber & Financial Fraud',
    caseDescription: 'Practice scenario examining burden of proof in an alleged unauthorized UPI transfer.',
    incidentFacts:
      '1. Complainant alleges Rs. 45,000 was debited at 22:14 via an unrecognized link.\n2. Bank logs show OTP was entered from the registered device.\n3. Complainant states their phone was briefly unattended at a café.',
    witnessFacts: 'Café manager recalls seeing the complainant step away from the table for 3 minutes.',
    factsConfirmed: false,
    language: 'en',
    difficulty: 'intermediate',
    totalRounds: 1,
    currentPhaseIndex: 0,
    status: 'setup',
    enabledRoles: { judge: true, prosecutor: true, defense: true, witness: true },
    evidenceNotes: ['Bank transaction timestamp log (sample)', 'Café seating receipt (sample)'],
  });

  console.log('[Seed] Created demo accounts and sample records (password: Veritax@123).');
}
