# Security Design

- **Password Hashing:** `bcryptjs` with salt rounds = 10.
- **Authentication:** Stateless JWT (`Bearer` token) verified on every protected endpoint.
- **RBAC:** Server-side `authorizeRoles(...)` middleware enforces role boundaries (`citizen`, `police`, `lawyer`, `admin`) and checks `verificationStatus === 'approved'` for police and lawyers.
- **Tenant Isolation:** Every query scopes private records (`Client`, `Case`, `Document`, `Conversation`, `CourtroomSession`, `Complaint`) by `req.user._id` or authorized role rules.
- **File Uploads:** `multer` restricts MIME types and file size (10 MB), stores files outside public static directories, and strips `storagePath` from API responses.
- **Evidence Integrity:** SHA-256 hash computed at upload and logged in `custodyEvents`.
- **Audit Logging:** Authentication, authorization denials, admin changes, and core record mutations are recorded in `AuditLog`.
