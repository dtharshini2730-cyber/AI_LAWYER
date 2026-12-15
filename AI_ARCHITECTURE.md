# AI Architecture

The AI integration lives exclusively in the backend (`server/src/services/aiService.ts` and `server/src/services/courtroomStateMachine.ts`).

## Provider Adapter
Configured via `server/.env`:
- `AI_PROVIDER`: `gemini` | `openai` | `anthropic` | `openai-compatible`
- `AI_API_KEY`: Secret key (never exposed to frontend)
- `AI_MODEL`: Model identifier (e.g., `gemini-2.0-flash`, `gpt-4o-mini`)
- `AI_BASE_URL`: Optional custom endpoint URL

## Error Handling & Honesty Policy
- If `AI_API_KEY` is missing, the backend returns HTTP `503` with `code: AI_NOT_CONFIGURED`.
- No fake or hardcoded AI responses are returned when the provider is unconfigured or fails.
- All legal assistant outputs, complaint drafts, and courtroom simulations include explicit disclaimers that they are informational/educational and do not constitute legal advice or judicial decisions.
