# AI Courtroom Simulator Specification

## State Machine (`server/src/services/courtroomStateMachine.ts`)
1. `setup` — User enters scenario, facts, difficulty, language, rounds, and optional witness facts.
2. `active` (after `POST /start` confirms facts) — Backend enforces strict speaker sequence:
   - `judge_opening` (AI Judge)
   - `prosecutor_opening` (AI Prosecutor)
   - `defense_opening` (AI Defense Lawyer)
   - Per round (`1..totalRounds`):
     - `prosecutor_examination_rN` (AI Prosecutor)
     - `defense_examination_rN` (AI Defense Lawyer)
     - `witness_testimony_rN` (AI Witness, if enabled)
   - `judge_clarification` (AI Judge)
   - `prosecutor_closing` (AI Prosecutor)
   - `defense_closing` (AI Defense Lawyer)
   - `judge_assessment` (AI Judge)
3. `paused` — Session can be paused and resumed without losing turns.
4. `completed` — Generates and persists a structured `SimulationReport`.

## Failure Handling
If an AI provider call fails during `/turn`, the turn is **not** appended and `currentPhaseIndex` is **not** incremented, allowing clean retry.
