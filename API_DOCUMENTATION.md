# API Documentation (`/api/v1`)

All protected endpoints require `Authorization: Bearer <token>`.

## Health
- `GET /api/v1/health` — Returns service status, database mode (`mongodb` | `memory`), and AI configuration status.

## Authentication
- `POST /api/v1/auth/register` — Public registration for `citizen`, `lawyer`, or `police` (admin registration blocked).
- `POST /api/v1/auth/login` — Authenticate and receive JWT + user profile.
- `GET /api/v1/auth/me` — Fetch current authenticated user.
- `POST /api/v1/auth/logout` — Record logout audit event.

## Administration (`admin` role required)
- `GET /api/v1/users` — List/search/filter users.
- `GET /api/v1/users/:id` — Get user details.
- `PATCH /api/v1/users/:id` — Update permitted user fields.
- `PATCH /api/v1/users/:id/status` — Activate/deactivate user.
- `PATCH /api/v1/users/:id/role` — Change user role.
- `PATCH /api/v1/users/:id/verification` — Approve/reject lawyer or police verification.
- `GET /api/v1/admin/audit-logs` — Read system audit logs.
- `GET /api/v1/admin/usage` — Live MongoDB collection counts.
- `GET /api/v1/admin/settings` & `PATCH /api/v1/admin/settings` — Platform settings.

## Complaints
- `POST /api/v1/complaints` (`citizen`) — Save complaint draft or submit complaint.
- `GET /api/v1/complaints` (`citizen`, `police`, `admin`) — Role-scoped listing.
- `GET /api/v1/complaints/:id` — Owner or authorized police/admin view.
- `PATCH /api/v1/complaints/:id` — Citizen edits own; Police updates status/notes/FIR draft on submitted complaints.

## Clients & Cases
- `POST /api/v1/clients`, `GET /api/v1/clients`, `GET /api/v1/clients/:id`, `PATCH /api/v1/clients/:id`, `DELETE /api/v1/clients/:id` (`lawyer`)
- `POST /api/v1/cases`, `GET /api/v1/cases`, `GET /api/v1/cases/:id`, `PATCH /api/v1/cases/:id` (`lawyer`, `police`)

## Documents & Evidence
- `POST /api/v1/documents/upload`, `POST /api/v1/documents/save-draft`, `GET /api/v1/documents`, `GET /api/v1/documents/:id/download`, `DELETE /api/v1/documents/:id`
- `POST /api/v1/evidence`, `GET /api/v1/evidence`, `GET /api/v1/evidence/:id`, `GET /api/v1/evidence/:id/download` (`police`)

## AI Services
- `GET /api/v1/ai/status` — Check whether `AI_API_KEY` is configured.
- `POST /api/v1/ai/legal-assistant` — Multi-turn legal information chat.
- `GET /api/v1/ai/conversations`, `GET /api/v1/ai/conversations/:id`, `DELETE /api/v1/ai/conversations/:id`
- `POST /api/v1/ai/complaint-draft` (`citizen`)
- `POST /api/v1/ai/document-explanation` (`citizen`, `lawyer`)
- `POST /api/v1/ai/document-analysis` (`lawyer`)
- `POST /api/v1/ai/document-generator` (`lawyer`)
- `POST /api/v1/ai/bail-assistance` (`lawyer`)

## AI Courtroom Simulator (`citizen`, `lawyer`)
- `POST /api/v1/courtroom/sessions` — Create simulation in `setup` state.
- `GET /api/v1/courtroom/sessions` — List user's simulations.
- `GET /api/v1/courtroom/sessions/:id` — Get simulation with phase sequence.
- `POST /api/v1/courtroom/sessions/:id/start` — Confirm facts and activate session.
- `POST /api/v1/courtroom/sessions/:id/turn` — Execute next scheduled AI speaker turn.
- `POST /api/v1/courtroom/sessions/:id/pause` & `resume` — Pause/resume session.
- `POST /api/v1/courtroom/sessions/:id/complete` — End session and generate structured report.
- `GET /api/v1/courtroom/sessions/:id/report` — Retrieve or generate simulation report.
