# VERITAX AI — Legal and Judicial Technology Platform

Developed by **JM Vertex Technologies**.

VERITAX AI is a full-stack legal technology platform supporting four distinct user roles (**Citizen**, **Police**, **Lawyer / Advocate**, and **Administrator**) with role-based access control, persistent MongoDB storage, a multi-provider AI integration layer, and a flagship **AI Courtroom Simulator**.

## Technology Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, Axios, Lucide React
- **Backend:** Node.js, Express.js, TypeScript, JWT, Bcrypt, Zod, Multer, Helmet
- **Database:** MongoDB with Mongoose (includes automatic `mongodb-memory-server` fallback in local development when `USE_IN_MEMORY_DB=auto` and no local `mongod` is running)
- **AI Service:** Configurable backend provider adapter (`gemini`, `openai`, `anthropic`, `openai-compatible`)

## Project Structure

```
AI_LAWYER/
├── client/                  # React + Vite + TypeScript + Tailwind frontend
│   └── src/
│       ├── components/      # Layout, ProtectedRoute, UiComponents, ProfileSection
│       ├── context/         # AuthContext
│       ├── pages/           # auth, citizen, lawyer, police, admin, courtroom
│       ├── services/        # Axios API client
│       └── types/           # TypeScript interfaces
├── server/                  # Node.js + Express + TypeScript backend
│   └── src/
│       ├── config/          # env.ts, db.ts
│       ├── controllers/     # auth, users, complaints, clients, cases, documents, evidence, ai, courtroom
│       ├── middleware/      # auth, rbac, upload, errorHandler
│       ├── models/          # Mongoose schemas
│       ├── routes/          # /api/v1/* REST routes
│       ├── services/        # aiService.ts, courtroomStateMachine.ts, seedService.ts
│       └── tests/           # Automated API integration tests
└── *.md                     # Architecture, API, Schema, Security, Testing docs
```

## Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```

2. Configure backend environment (`server/.env` from `server/.env.example`):
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/veritax_ai
   USE_IN_MEMORY_DB=auto
   JWT_SECRET=your-strong-secret
   FRONTEND_URL=http://localhost:5173
   AI_PROVIDER=gemini
   AI_API_KEY=your-api-key
   AI_MODEL=gemini-2.0-flash
   ```

3. Run both backend and frontend:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api/v1`

4. Run automated backend tests:
   ```bash
   npm run test:server
   ```

## Demo Accounts (Prototype Testing)

All seeded demo accounts use password **`Veritax@123`**:
- **Citizen:** `citizen@veritax.demo`
- **Lawyer:** `lawyer@veritax.demo`
- **Police:** `police@veritax.demo`
- **Admin:** `admin@veritax.demo`

## Documentation Index

- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [AI_ARCHITECTURE.md](./AI_ARCHITECTURE.md)
- [COURTROOM_SIMULATOR_SPEC.md](./COURTROOM_SIMULATOR_SPEC.md)
- [SECURITY_DESIGN.md](./SECURITY_DESIGN.md)
- [TESTING_PLAN.md](./TESTING_PLAN.md)
- [DEVELOPMENT_NOTES.md](./DEVELOPMENT_NOTES.md)
