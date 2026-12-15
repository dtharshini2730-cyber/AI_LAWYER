# Development Notes

- **Database Fallback:** When `USE_IN_MEMORY_DB=auto` in `server/.env` and no local MongoDB daemon is listening on `127.0.0.1:27017`, `db.ts` automatically starts `mongodb-memory-server` for seamless local development and testing. Set `USE_IN_MEMORY_DB=false` and provide `MONGODB_URI` for persistent MongoDB in production.
- **AI Provider Configuration:** Set `AI_PROVIDER`, `AI_API_KEY`, and `AI_MODEL` in `server/.env` to enable live AI completions across the Legal Assistant, Complaint Draft Assistant, Document Analysis/Generator, Bail Assistance, and AI Courtroom Simulator.
