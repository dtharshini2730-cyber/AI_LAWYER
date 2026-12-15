import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../app';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { seedInitialData } from '../services/seedService';

let server: http.Server;
let baseUrl = '';

async function request(path: string, options: RequestInit = {}, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

test.before(async () => {
  process.env.USE_IN_MEMORY_DB = 'true';
  await connectDatabase();
  await seedInitialData();

  const app = createApp();
  server = app.listen(0);
  const addr = server.address() as { port: number };
  baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
});

test.after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await disconnectDatabase();
});

test('Health endpoint returns service status', async () => {
  const { status, body } = await request('/health');
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.service, 'VERITAX AI Backend');
  assert.equal(body.database.connected, true);
});

test('Missing token and invalid login return 401', async () => {
  const unauth = await request('/auth/me');
  assert.equal(unauth.status, 401);

  const badLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'citizen@veritax.demo', password: 'WrongPassword!' }),
  });
  assert.equal(badLogin.status, 401);
});

test('All 4 demo roles can log in and cross-role access is blocked', async () => {
  const logins: Record<string, string> = {};

  for (const role of ['citizen', 'police', 'lawyer', 'admin']) {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: `${role}@veritax.demo`, password: 'Veritax@123' }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.role, role);
    logins[role] = res.body.data.token;
  }

  // Citizen cannot access admin users or lawyer clients or police evidence
  const adminRes = await request('/users', {}, logins.citizen);
  assert.equal(adminRes.status, 403);

  const clientRes = await request('/clients', {}, logins.citizen);
  assert.equal(clientRes.status, 403);

  const evidenceRes = await request('/evidence', {}, logins.citizen);
  assert.equal(evidenceRes.status, 403);
});

test('Public registration rejects admin role and sets lawyer verification to pending', async () => {
  const adminAttempt = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Bad Actor',
      email: 'bad@example.com',
      mobile: '9999999999',
      password: 'Password123',
      role: 'admin',
      acceptedTerms: true,
    }),
  });
  assert.equal(adminAttempt.status, 400);

  const lawyerReg = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'New Advocate',
      email: 'newlawyer@example.com',
      mobile: '9888888888',
      password: 'Password123',
      role: 'lawyer',
      credentialId: 'BAR-999',
      organization: 'Test Chambers',
      acceptedTerms: true,
    }),
  });
  assert.equal(lawyerReg.status, 201);
  assert.equal(lawyerReg.body.data.user.verificationStatus, 'pending');

  // Pending lawyer cannot access /clients until admin approves
  const blocked = await request('/clients', {}, lawyerReg.body.data.token);
  assert.equal(blocked.status, 403);
});

test('Citizen complaint + Police review + Lawyer client/case + Admin audit logs', async () => {
  const citLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'citizen@veritax.demo', password: 'Veritax@123' }),
  });
  const citToken = citLogin.body.data.token;

  const polLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'police@veritax.demo', password: 'Veritax@123' }),
  });
  const polToken = polLogin.body.data.token;

  const lawLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'lawyer@veritax.demo', password: 'Veritax@123' }),
  });
  const lawToken = lawLogin.body.data.token;

  const admLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@veritax.demo', password: 'Veritax@123' }),
  });
  const admToken = admLogin.body.data.token;

  // Citizen submits complaint
  const createdComplaint = await request(
    '/complaints',
    {
      method: 'POST',
      body: JSON.stringify({
        complainantName: 'Aarav Sharma',
        contactDetails: '+91-9800000001',
        incidentLocation: 'Central Bus Stand',
        incidentDate: '2026-12-10',
        incidentCategory: 'Property / Theft',
        incidentDescription: 'Wallet stolen near platform 2 during peak hours.',
        status: 'submitted',
      }),
    },
    citToken
  );
  assert.equal(createdComplaint.status, 201);
  const complaintId = createdComplaint.body.data._id;

  // Police reviews complaint
  const reviewed = await request(
    `/complaints/${complaintId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status: 'under_review', officialNotes: 'Assigned for CCTV check.' }),
    },
    polToken
  );
  assert.equal(reviewed.status, 200);
  assert.equal(reviewed.body.data.status, 'under_review');

  // Lawyer creates client and case
  const clientRes = await request(
    '/clients',
    {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Test Client',
        email: 'client1@example.com',
        mobile: '9876543210',
      }),
    },
    lawToken
  );
  assert.equal(clientRes.status, 201);

  const caseRes = await request(
    '/cases',
    {
      method: 'POST',
      body: JSON.stringify({
        title: 'Test Client v. Builder',
        caseNumber: 'CIV-2026-900',
        clientId: clientRes.body.data._id,
        category: 'Civil',
        description: 'Property possession delay matter.',
      }),
    },
    lawToken
  );
  assert.equal(caseRes.status, 201);

  // Admin checks audit logs and usage
  const logsRes = await request('/admin/audit-logs', {}, admToken);
  assert.equal(logsRes.status, 200);
  assert.ok(logsRes.body.data.length > 0);
});

test('Courtroom Simulator is Lawyer-only: Citizen, Police, Admin get 403; Lawyer can create/start/pause/resume', async () => {
  const lawLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'lawyer@veritax.demo', password: 'Veritax@123' }),
  });
  const token = lawLogin.body.data.token;

  const created = await request(
    '/courtroom/sessions',
    {
      method: 'POST',
      body: JSON.stringify({
        scenarioTitle: 'Contract Delivery Dispute',
        caseType: 'Civil / Contract Dispute',
        caseDescription: 'Supplier failed to deliver goods by agreed deadline.',
        incidentFacts: 'Contract signed on Jan 1. Delivery due Jan 15. Goods arrived Feb 2.',
        language: 'en',
        difficulty: 'intermediate',
        totalRounds: 1,
        enabledRoles: { judge: true, prosecutor: true, defense: true, witness: false },
      }),
    },
    token
  );
  assert.equal(created.status, 201);
  const sessionId = created.body.data._id;
  assert.equal(created.body.data.status, 'setup');

  // Verify Citizen, Police, and Admin are all blocked with 403 Forbidden
  for (const blockedRole of ['citizen', 'police', 'admin']) {
    const rLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: `${blockedRole}@veritax.demo`, password: 'Veritax@123' }),
    });
    const rToken = rLogin.body.data.token;

    const listBlocked = await request('/courtroom/sessions', {}, rToken);
    assert.equal(listBlocked.status, 403, `${blockedRole} GET /courtroom/sessions must be 403`);

    const createBlocked = await request(
      '/courtroom/sessions',
      {
        method: 'POST',
        body: JSON.stringify({
          scenarioTitle: 'Unauthorized Attempt',
          caseType: 'Civil',
          caseDescription: 'Should be blocked by RBAC.',
          incidentFacts: 'Should be blocked by RBAC.',
        }),
      },
      rToken
    );
    assert.equal(createBlocked.status, 403, `${blockedRole} POST /courtroom/sessions must be 403`);

    const turnBlocked = await request(`/courtroom/sessions/${sessionId}/turn`, { method: 'POST', body: '{}' }, rToken);
    assert.equal(turnBlocked.status, 403, `${blockedRole} POST /turn must be 403`);
  }

  // Cannot run turn before confirming facts
  const earlyTurn = await request(`/courtroom/sessions/${sessionId}/turn`, { method: 'POST', body: '{}' }, token);
  assert.equal(earlyTurn.status, 400);

  // Confirm facts and start
  const started = await request(`/courtroom/sessions/${sessionId}/start`, { method: 'POST' }, token);
  assert.equal(started.status, 200);
  assert.equal(started.body.data.status, 'active');
  assert.equal(started.body.data.currentPhase.speakerRole, 'judge');

  // Pause & Resume
  const paused = await request(`/courtroom/sessions/${sessionId}/pause`, { method: 'POST' }, token);
  assert.equal(paused.status, 200);
  assert.equal(paused.body.data.status, 'paused');

  const resumed = await request(`/courtroom/sessions/${sessionId}/resume`, { method: 'POST' }, token);
  assert.equal(resumed.status, 200);
  assert.equal(resumed.body.data.status, 'active');

  // If AI_API_KEY is unset, turn returns 503 AI_NOT_CONFIGURED (never fakes a response)
  const turnRes = await request(`/courtroom/sessions/${sessionId}/turn`, { method: 'POST', body: '{}' }, token);
  if (!process.env.AI_API_KEY) {
    assert.equal(turnRes.status, 503);
    assert.equal(turnRes.body.code, 'AI_NOT_CONFIGURED');
  } else {
    assert.equal(turnRes.status, 200);
  }
});

test('Document upload, authorized download, cross-user isolation, and Police evidence SHA-256 custody', async () => {
  const citLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'citizen@veritax.demo', password: 'Veritax@123' }),
  });
  const citToken = citLogin.body.data.token;

  const lawLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'lawyer@veritax.demo', password: 'Veritax@123' }),
  });
  const lawToken = lawLogin.body.data.token;

  const polLogin = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'police@veritax.demo', password: 'Veritax@123' }),
  });
  const polToken = polLogin.body.data.token;

  // Citizen uploads a text document
  const docForm = new FormData();
  docForm.append('documentType', 'Notice / Correspondence');
  docForm.append('file', new Blob(['Sample legal notice content for verification.'], { type: 'text/plain' }), 'notice.txt');

  const uploadRes = await fetch(`${baseUrl}/documents/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citToken}` },
    body: docForm,
  });
  assert.equal(uploadRes.status, 201);
  const uploadBody: any = await uploadRes.json();
  const docId = uploadBody.data._id;
  assert.ok(uploadBody.data.sha256Hash);
  assert.equal(uploadBody.data.storagePath, undefined); // storagePath must never be exposed

  // Lawyer cannot access Citizen's private document
  const crossUser = await request(`/documents/${docId}`, {}, lawToken);
  assert.equal(crossUser.status, 404);

  // Citizen can download and delete own document
  const dlRes = await fetch(`${baseUrl}/documents/${docId}/download`, {
    headers: { Authorization: `Bearer ${citToken}` },
  });
  assert.equal(dlRes.status, 200);
  const dlText = await dlRes.text();
  assert.match(dlText, /Sample legal notice content/);

  const delRes = await request(`/documents/${docId}`, { method: 'DELETE' }, citToken);
  assert.equal(delRes.status, 200);

  // Police uploads evidence and verifies SHA-256 + custody log
  const evForm = new FormData();
  evForm.append('title', 'CCTV Log Snapshot');
  evForm.append('category', 'Digital Media / Logs');
  evForm.append('description', 'Timestamped gate log exported at precinct.');
  evForm.append('file', new Blob(['gate-log-entry-001'], { type: 'text/plain' }), 'gate_log.txt');

  const evUpload = await fetch(`${baseUrl}/evidence`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${polToken}` },
    body: evForm,
  });
  assert.equal(evUpload.status, 201);
  const evBody: any = await evUpload.json();
  assert.equal(evBody.data.sha256Hash.length, 64);

  const evDetail = await request(`/evidence/${evBody.data._id}`, {}, polToken);
  assert.equal(evDetail.status, 200);
  assert.equal(evDetail.body.data.custodyEvents.length, 2); // UPLOADED + ACCESSED
});
