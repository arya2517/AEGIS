# AEGIS API

## Base URL and response format

Development API base: http://127.0.0.1:3000. The Vite server at http://localhost:5173 forwards /api requests to the backend. Private production uses the backend origin on port 3000.

Successful JSON responses use:

    {
      "success": true,
      "data": {},
      "request_id": "..."
    }

Errors use:

    {
      "success": false,
      "error": { "code": "ERROR_CODE", "message": "Description" },
      "request_id": "..."
    }

The server accepts JSON request bodies up to 10 MB. RAR uploads have an additional 5 MB limit.

## Authentication

Login and registration return an HttpOnly aegis_session cookie. Send credentials with browser requests; the frontend API client uses credentials: include. Most API routes require that session. Authorization: Bearer <key> is also supported when AEGIS_API_KEY is configured; the master key maps to the local default owner. Avoid query-string API keys because URLs can be logged.

Public endpoints: registration, login, Google OAuth start/callback. With no master key, loopback requests can also query root, health, and system status without a session. Logout, profile, and other feature endpoints require authentication. User-owned resources are scoped to the current user.

## System and auth routes

| Method | Path | Request / result |
| --- | --- | --- |
| GET | / | AEGIS service JSON; serves the production SPA when HTML is requested and dist exists |
| GET | /api/v1/health | Health, uptime, timestamp |
| GET | /api/v1/system/status | Backend, provider, database, voice, vision, skill status |
| POST | /api/v1/auth/register | fullName, email, username, password, optional confirmPassword; returns user/session and sets cookie (201) |
| POST | /api/v1/auth/login | identifier or email or username, password, optional rememberMe; sets cookie |
| GET | /api/v1/auth/google | Redirects to Google when OAuth credentials exist |
| GET | /api/v1/auth/google/callback | OAuth callback; validates state, exchanges code, and redirects to frontend |
| POST | /api/v1/auth/logout | Clears current session cookie |
| GET | /api/v1/auth/me | Current user and session expiry |
| PUT | /api/v1/auth/profile | displayName, language, timezone, preferences |
| PUT | /api/v1/auth/password | currentPassword, newPassword, confirmPassword |

## Chat and conversations

| Method | Path | Request / result |
| --- | --- | --- |
| POST | /api/v1/chat | message required (1-10000 chars), optional conversation_id; returns response, provider, model, conversation_id, message_id, fallback |
| GET | /api/v1/conversations | List current user's conversations |
| POST | /api/v1/conversations | Optional title |
| GET | /api/v1/conversations/:id | Conversation and messages |
| DELETE | /api/v1/conversations/:id | Deletes the conversation and related messages |

Example chat request:

    {
      "message": "Explain a database index",
      "conversation_id": "optional-existing-id"
    }

Example response data:

    {
      "conversation_id": "id",
      "message_id": "id",
      "response": "A database index ...",
      "provider": "mock",
      "model": null,
      "toolUsed": null,
      "assistant": "AEGIS",
      "fallback": false
    }

## Tasks and memory

| Method | Path | Request / result |
| --- | --- | --- |
| GET | /api/v1/tasks | Optional status and limit query parameters |
| POST | /api/v1/tasks | title, optional description, priority, type |
| GET | /api/v1/tasks/:id | Task |
| PUT | /api/v1/tasks/:id | Optional title, description, status, priority |
| POST | /api/v1/tasks/:id/complete | Marks task completed |
| DELETE | /api/v1/tasks/:id | Deletes task |
| GET | /api/v1/memories | Optional category and limit |
| GET | /api/v1/memories/search?q=term | Search current user's memories; q required |
| POST | /api/v1/memories | content required; optional category, importance, source |
| GET | /api/v1/memories/:id | Memory |
| PUT | /api/v1/memories/:id | Optional content, category, importance |
| DELETE | /api/v1/memories/:id | Soft-deletes memory |
| DELETE | /api/v1/memories/clear?category=... | Soft-deletes matching memories; category omitted clears all |

Examples:

    POST /api/v1/tasks
    { "title": "Review notes", "description": "Check the project plan", "priority": "high" }

    POST /api/v1/memories
    { "content": "Prefers concise answers", "category": "preferences", "importance": 0.8 }

## Skills and settings

| Method | Path | Request / result |
| --- | --- | --- |
| GET | /api/v1/skills | Built-in skills |
| GET | /api/v1/skills/:name | Skill metadata |
| POST | /api/v1/skills/execute | name and optional params; result or 400 execution error |
| GET | /api/v1/settings | Current system settings |
| PUT | /api/v1/settings | Settings object; admin/owner only |

## Permissions and devices

| Method | Path | Request / result |
| --- | --- | --- |
| GET | /api/v1/permissions | Current user's permission states |
| POST | /api/v1/permissions/:category/grant | Grant a recognized category |
| POST | /api/v1/permissions/:category/revoke | Revoke a recognized category |
| POST | /api/v1/permissions/:category/request | Record a permission request |
| GET | /api/v1/devices | Current user's paired devices |
| POST | /api/v1/devices/discover | Returns simulated discovery results |
| POST | /api/v1/devices | name required; optional type, manufacturer, model, network_identifier |
| GET | /api/v1/devices/:id | Device |
| DELETE | /api/v1/devices/:id | Unpair device |
| POST | /api/v1/devices/:id/command | command and optional params; consequential actions such as restart require params.confirmed=true |

## Vision, files, health, and workflow

| Method | Path | Request / result |
| --- | --- | --- |
| POST | /api/v1/vision/analyze | image (base64/data URL), optional prompt and mode; returns response/provider/model/fallback |
| POST | /api/v1/vision/ocr | image, optional prompt; returns extracted text/provider/model |
| POST | /api/v1/files/analyze-rar | archive (base64 or data URL); maximum 5 MB, requires WinRAR, returns extracted readable text |
| GET | /api/v1/health-data/summary | Current user's summary; current source values include seeded/simulated data |
| GET | /api/v1/health-data/records | Optional type and limit |
| POST | /api/v1/health-data/records | record_type and value required; optional source and recorded_at |
| POST | /api/v1/health-data/sync | source required; current implementation is not a wearable integration |
| GET | /api/v1/health-data/insights | Health insights |
| GET | /api/v1/workflow/status | User's tracking flag and latest recorded event |
| POST | /api/v1/workflow/toggle | enabled boolean |
| GET | /api/v1/workflow/events | Optional limit |
| POST | /api/v1/workflow/events | application required; optional event_type, metadata, started_at, ended_at |
| GET | /api/v1/workflow/summary | Summary of stored events |
| GET | /api/v1/workflow/recommendations | Recommendations |

## Audit

| Method | Path | Request / result |
| --- | --- | --- |
| GET | /api/v1/audit | Optional limit, module, action |
| GET | /api/v1/audit/stats | Current user's audit statistics |
| GET | /api/v1/audit/:id | Current user's audit record |

Check backend/src/routes and corresponding controllers for exact optional fields and validation. API changes should update these tables and tests.
