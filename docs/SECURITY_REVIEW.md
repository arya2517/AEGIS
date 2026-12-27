# AEGIS Security Review

## Scope and assumptions

This review covers the current local workstation implementation, not a public multi-user service. Development and private production listeners bind to 127.0.0.1 by default. Public internet deployment has not been reviewed or approved.

## Implemented controls

- Express Helmet headers and a content security policy; CORS is restricted to configured local origins with credentials.
- Host validation, request IDs, 10 MB JSON body limit, and a configurable global rate limit (default 100 requests per 15 minutes).
- Login and registration rate limit of 20 attempts per 15 minutes.
- User password hashes use scrypt with random salts; sessions have random secret material, store only the secret hash, use HttpOnly/SameSite=Lax cookies, enforce idle expiry, and have 24-hour or remember-me 30-day absolute expiry.
- Cookie-authenticated state changes validate Origin or Referer; the frontend sends the expected X-Requested-With header.
- Feature records are scoped by server-derived user ID. Client-supplied user_id is stripped. System settings updates are limited to admin/owner roles.
- API responses are marked no-store by the auth middleware.
- API credentials are read by the backend and are not included in frontend assets or health summaries.
- RAR endpoint caps input at 5 MB, restricts extraction to text/code extensions, limits total extracted content and execution time, and deletes its temporary archive file.

## Risks and user-facing boundaries

| Risk | Current behavior | Guidance |
| --- | --- | --- |
| Database at rest | sql.js persists a normal SQLite file without application-level encryption | Keep it in a user-controlled directory, protect it with Windows BitLocker or equivalent, and back it up securely |
| Cloud provider data | Gemini/OpenAI receive submitted prompts and images | Do not send confidential material unless provider and account policy are appropriate |
| Browser speech recognition | Speech recognition is browser-provided and may use a vendor network service | Review browser settings and provider privacy terms; speaker comparison runs locally |
| Voice profile storage | Voice embeddings are stored in browser local storage without AEGIS encryption | Use only as a convenience match, not account authentication |
| Master API key | Optional AEGIS_API_KEY can authorize API access as the default owner and can satisfy remote auth gates | Keep it secret; avoid query-string usage; do not expose the listener beyond loopback without review |
| First owner password | On a new database, missing AEGIS_ADMIN_PASSWORD creates a random passkey that is not printed | Set a unique passphrase before first migration |
| Password reset tool | Local CLI can reset an account and invalidate sessions; generated password is printed once, custom passwords are supplied through the process environment | Run only on a trusted workstation, clear AEGIS_RESET_PASSWORD after use, and protect the terminal output |
| Simulated integrations | Device discovery/control and health source sync are not real hardware integrations | Do not rely on them for physical safety or medical decisions |
| RAR handling | Archives are parsed by an installed WinRAR executable | Process only trusted files and keep WinRAR updated |
| Production transport | Private production uses plain HTTP on loopback | Add a reviewed TLS/authentication boundary before any remote access |

## Dependency audit

After applying compatible npm audit updates to both lockfiles, the frontend audit reports zero advisories. The backend audit reports two moderate minimatch advisories in nodemon's dependency tree. npm only offers a force downgrade for that chain, so it was not applied. Advisory counts can change as the registry changes; rerun `npm audit` when updating dependencies.

## Operational recommendations

1. Keep HOST at 127.0.0.1 for local workstation use.
2. Set AEGIS_ADMIN_PASSWORD before the first database initialization.
3. Keep backend/.env, database files, backups, logs, and browser voice profiles private.
4. Run npm audit regularly and review upgrades before changing dependencies.
5. Avoid logging or sharing session cookies and API keys.
6. Treat mock devices/health/workflow data as demonstrations unless a real adapter is implemented.
