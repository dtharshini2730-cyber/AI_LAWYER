# Database Schema (MongoDB / Mongoose)

- **User**: `fullName`, `email` (unique), `mobile`, `passwordHash`, `role` (`citizen|police|lawyer|admin`), `status` (`active|inactive`), `verificationStatus`, `credentialId`, `organization`, `isDemo`, `lastLoginAt`.
- **Client**: `lawyerId` (ref User), `fullName`, `email`, `mobile`, `address`, `notes`, `status`.
- **Case**: `ownerId` (ref User), `ownerRole` (`lawyer|police`), `clientId` (ref Client), `title`, `caseNumber`, `category`, `courtName`, `description`, `status`, `hearingDate`, `notes`.
- **Complaint**: `citizenId` (ref User), `complainantName`, `contactDetails`, `incidentLocation`, `incidentDate`, `incidentCategory`, `incidentDescription`, `supportingInfo`, `aiDraftText`, `status` (`draft|submitted|under_review|fir_drafted|closed`), `officialNotes`, `firDraftText`, `reviewStatus`, `assignedPoliceId`.
- **Document**: `ownerId`, `ownerRole`, `fileName`, `originalName`, `mimeType`, `sizeBytes`, `storagePath` (stripped from API responses), `documentType`, `sha256Hash`, `contentPreview`, `isDraft`, `analysisResult`.
- **Evidence**: `uploadedBy`, `caseId`, `title`, `description`, `category`, `fileName`, `originalName`, `mimeType`, `sizeBytes`, `storagePath`, `sha256Hash`, `custodyEvents[]`.
- **Conversation**: `userId`, `title`, `language` (`en|ta|hi`), `messages[]`.
- **CourtroomSession**: `userId`, `scenarioTitle`, `caseType`, `caseDescription`, `incidentFacts`, `witnessFacts`, `factsConfirmed`, `language`, `difficulty`, `totalRounds`, `currentPhaseIndex`, `status`, `enabledRoles`, `evidenceNotes[]`, `turns[]`, `report`.
- **AuditLog**: `actorId`, `actorEmail`, `actorRole`, `action`, `targetType`, `targetId`, `result`, `details`, `timestamp`.
- **PlatformSettings**: `key`, `platformName`, `allowLawyerRegistration`, `allowPoliceRegistration`, `requireVerificationForPoliceAndLawyer`, `defaultAiLanguage`.
