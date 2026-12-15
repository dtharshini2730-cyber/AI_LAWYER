# Testing Plan

## Automated Backend Integration Tests (`server/src/tests/api.test.ts`)
1. Health check (`/api/v1/health`).
2. Demo logins for all 4 roles (`citizen`, `lawyer`, `police`, `admin`).
3. Public registration restrictions (admin role rejected; lawyer/police start as `pending` verification and are blocked from protected routes until approved).
4. Cross-role authorization denial (citizen blocked from `/users`, `/clients`, `/evidence`).
5. Citizen complaint creation + Police review workflow.
6. Lawyer client & case CRUD persistence.
7. Admin user verification & audit log verification.
8. Courtroom session creation, fact confirmation/start, pause/resume, and honest `503 AI_NOT_CONFIGURED` handling when `AI_API_KEY` is unset.

## Frontend Build & Runtime Verification
- `npm run build --prefix client` (TypeScript + Vite production bundle).
- `npm run build --prefix server` (TypeScript compilation).
- Live server startup + browser verification.
