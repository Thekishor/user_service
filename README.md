# KIKO — Full-Stack User Management & Notes Platform

A production-structured full-stack authentication, RBAC administration, and personal notes platform built with **React 19**, **Tailwind CSS v4**, **Node.js / Express**, **TypeScript**, **MongoDB**, **Redis Cloud**, **BullMQ**, and **Socket.IO**.

**Live Demo:** [user-service-bay.vercel.app](https://user-service-bay.vercel.app/) · **API Host:** `https://user-service-backend-1upu.onrender.com`

![React](https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=000)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=fff)
![Express](https://img.shields.io/badge/Express-4.22-000000?style=flat-square&logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9.6-47A248?style=flat-square&logo=mongodb&logoColor=fff)
![Redis](https://img.shields.io/badge/Redis_Cloud-Cache_%26_Queues-DC382D?style=flat-square&logo=redis&logoColor=fff)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=flat-square&logo=socketdotio)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=fff)

**Contents:** [Highlights](#engineering-highlights) · [Architecture](#system-architecture) · [Core Modules](#core-modules) · [API](#api-endpoints) · [Structure](#project-structure) · [Stack](#tech-stack) · [Setup](#getting-started) · [Deployment](#deployment)

---

## Engineering Highlights

| Area | Implemented Solution |
| --- | --- |
| **Dual-JWT & Rotation** | `10m` in-memory access tokens paired with `7d` `httpOnly` refresh cookies; SHA-256 `refreshTokenHash` in MongoDB `Session` rotates on every `/refresh-token` request. |
| **Instant Revocation** | Single-device logout blacklists the token `jti` in Redis (`jwt:blacklisted:<jti>`); `logout-all` deletes sessions and increments `user.tokenVersion`. |
| **Brute-Force & Rate Limits** | Redis-backed `express-rate-limit` (global `1000/min`, login `20/15m`, register `5/15m`) plus per-account lockout after 5 failed logins (`15m` TTL, HTTP `429`). |
| **Real-Time Global Logout** | JWT-authenticated Socket.IO rooms (`user:<userId>`) broadcast `logout-all`, `password-reset`, and `password-changed` events across open browser windows. |
| **Async Email Queue** | BullMQ `"email"` queue (`ioredis`) dispatches verification & reset emails via Resend with `3` attempts, 5s exponential backoff, and hourly `node-cron` cleanup. |
| **Notes Service & Model** | User-scoped `Note` schema & service with MongoDB transactions, Redis caching (`300s` TTL), regex search, sorting, pagination, and a single-page React UI. |
| **Media & Observability** | `multer` (`1 MB` limit) + Cloudinary profile uploads with stale-asset cleanup, `AuditLog` tracking, and Winston daily-rotating JSON logs. |

---

## System Architecture

```mermaid
flowchart LR
    FE["React 19 + Vite UI<br/>(Axios Interceptor + Socket.IO + BroadcastChannel)"] -->|HTTPS + httpOnly Cookie| API["Express + TypeScript API<br/>(Helmet, CORS, Redis Rate Limiters, Zod)"]
    FE <-->|JWT WebSocket| IO["Socket.IO Server<br/>(Rooms: user:userId)"]
    API --> Auth["verifyToken + roleMiddleware"]
    Auth --> Services["Auth | Admin | Notes | File | Email Services"]
    Services --> DB[("MongoDB<br/>Users, Sessions, Notes, AuditLogs")]
    Services --> Redis[("Redis Cloud<br/>Blacklist, Lockouts, Cache, Queue")]
    Services --> Cloud["Cloudinary<br/>(Profile Images)"]
    Services --> IO
    Redis <-->|BullMQ + node-cron| Worker["Email Worker"] --> Resend["Resend API"]
```

---

## Core Modules

### Authentication, Sessions & Security
- **Account Lifecycle**: Registration (bcrypt cost `14`, transactional `User` + `AuditLog`), 24h email verification (auto-reissues expired links), email/phone login, forgot/reset password (`15m` token), and change password.
- **Role-Based Access Control**: Separate `user` (`/dashboard/*`) and `admin` (`/admin/dashboard/*`) route trees guarded by `ProtectedRoute` on the client and `roleMiddleware("admin")` on the backend.
- **Session Sync**: Axios response interceptors silently refresh expired `401` tokens; `BroadcastChannel("auth_sync")` syncs same-browser tab logouts while Socket.IO syncs across devices.

### Notes Service & Model
- **Mongoose Schema (`note.model.ts`)**: Stores `userId`, `title` (required, max `150` chars), `content`, `color` (`default | yellow | blue | green | pink | purple`), `tags` (up to `10` tags, `1–30` chars each), `isPinned`, `isArchived`, and timestamps.
- **Backend Operations (`notes.service.ts`, `notes.controller.ts`)**:
  - `POST /api/v1/notes`: Zod-validated creation inside a MongoDB transaction with `NOTE_CREATED` audit logging and `notes:all:<userId>:*` cache invalidation.
  - `GET /api/v1/notes`: Paginated (`limit` 1–10), searchable (`title`, `content`, `tags`), and sortable query results cached in Redis (`300s` TTL).
  - `GET /api/v1/notes/:id`: Validates `ObjectId` and ownership (`_id` + `userId`), cached in Redis (`notes:single:<userId>:<noteId>`, `300s` TTL).
  - `DELETE /api/v1/notes/:id`: Deletes user-owned note, clears list and single-note Redis cache keys, and logs `DELETE_NOTE`.
- **Frontend Workspace (`Notes.jsx`)**: Single-page interface built with `react-hook-form` and Tailwind CSS supporting create, search, sort, pagination, modal detail view, and delete confirmation.

### Admin Dashboard, Profile & Telemetry
- **Admin Management**: Paginated, searchable, sortable user list with active/inactive/unverified counts cached in Redis (`600s` TTL), plus transactional user deletion across related collections.
- **Profile Uploads**: `PUT /api/v1/auth/profile` validates image MIME types (`1 MB` max), streams buffers to Cloudinary, and deletes the previous asset.
- **Audit & Logging**: Records security/resource actions (`AuditLog`) viewable in `/audit-logs`, alongside Winston daily rotating logs (`logs/app-%DATE%.log`, `logs/error-%DATE%.log`).

---

## API Endpoints

Mounted under `/api/v1`. Protected routes require `Authorization: Bearer <accessToken>`.

| Group | Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- | --- |
| **Auth** | `POST` | `/auth/register` | Public (`5/15m`) | Create account and enqueue verification email |
| **Auth** | `GET` | `/auth/verify-email?token=` | Public | Verify email token and activate account |
| **Auth** | `POST` | `/auth/login` | Public (`20/15m`) | Authenticate email/phone, set cookie, return access token |
| **Auth** | `POST` | `/auth/refresh-token` | Cookie | Rotate refresh token and issue new access token |
| **Auth** | `POST` | `/auth/logout` | Authenticated | Delete session and blacklist access `jti` |
| **Auth** | `POST` | `/auth/logout-all` | Authenticated | Delete all sessions, bump `tokenVersion`, emit `logout-all` |
| **Auth** | `POST` | `/auth/forgot-password` | Public | Clear login lockout and enqueue reset email |
| **Auth** | `POST` | `/auth/reset-password?token=` | Public | Update password, revoke sessions, emit `password-reset` |
| **Auth** | `POST` | `/auth/change-password` | Authenticated | Verify old password, update, emit `password-changed` |
| **Auth** | `PUT` | `/auth/profile` | Authenticated | Update name and Cloudinary avatar (`multipart/form-data`) |
| **Auth** | `GET` | `/auth/audit-logs` | Authenticated | Retrieve paginated user audit history |
| **Admin** | `GET` | `/admin/users` | Admin | List paginated users and status metrics |
| **Admin** | `DELETE` | `/admin/users/:id` | Admin | Transactionally delete user and related records |
| **Notes** | `POST` | `/notes` | Authenticated | Create a color-coded, tagged note |
| **Notes** | `GET` | `/notes` | Authenticated | List paginated notes (`page`, `limit`, `search`, `sortBy`, `sortOrder`) |
| **Notes** | `GET` | `/notes/:id` | Authenticated | Fetch single user-owned note by ID |
| **Notes** | `DELETE` | `/notes/:id` | Authenticated | Delete user-owned note and invalidate cache |

---

## Project Structure

```text
user-service/
├── backend/
│   ├── load-tests/           # k6 load-test scripts (login success & invalid attempts)
│   ├── src/
│   │   ├── config/           # DB, Redis/ioredis, env Zod schema, Winston, Resend, rate limiters
│   │   ├── controllers/      # auth, user, auditLogs, notes handlers
│   │   ├── jobs/             # node-cron scheduler & hourly BullMQ queue cleanup
│   │   ├── middleware/       # verifyToken, roleMiddleware, Zod validators, Multer, errorHandler
│   │   ├── models/           # User, Session, Note, AuditLog, EmailVerification, PasswordReset
│   │   ├── queues/           # BullMQ email queue & async worker
│   │   ├── routes/           # auth.routes, admin.routes, notes.routes
│   │   ├── schema/           # Zod validation & pagination schemas
│   │   ├── services/         # auth, user, notes, auditLogs, email, file services
│   │   ├── socket/           # Socket.IO initialization & room handler
│   │   ├── utils/            # AppError, bcrypt/SHA-256, JWT, Cloudinary, Redis ops, lockout
│   │   ├── app.ts & server.ts
│   └── tests/unit/           # Jest + ts-jest unit tests
└── frontend/
    └── src/
        ├── components/       # Sidebar, AdminSidebar, AdminUsers, ProtectedRoute, Navbar, Loading
        ├── context/          # AppContext (session restore, Socket.IO, BroadcastChannel)
        ├── layouts/          # MainLayout, AuthLayout, DashboardLayout, AdminLayout
        ├── pages/            # Auth pages, Dashboard, Profile, ChangePassword, UserActivity, Notes
        ├── schema/           # Zod form schemas
        └── services/         # Axios config & refresh interceptor, authService, notesService
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React `19.2`, Vite `8.2`, Tailwind CSS `4.3`, React Router `7.18`, React Hook Form `7.85`, Zod `4.4`, Axios `1.19`, Socket.IO Client `4.8`, Sonner, Lucide React |
| **Backend** | Node.js, TypeScript `6.0`, Express `4.22`, Mongoose `9.6`, JWT, bcrypt `6.0`, Zod `4.3`, Helmet, CORS, Compression, Multer `2.2`, Winston `3.19` |
| **Infra & Services** | MongoDB, Redis Cloud (`redis` + `ioredis`), BullMQ `6.3`, `node-cron`, Socket.IO `4.8`, Cloudinary `2.10`, Resend `6.18`, Jest `29.7`, k6 |

---

## Getting Started

**Prerequisites:** Node.js v18+, MongoDB, Redis Cloud, Cloudinary account, and Resend API key.

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.local .env
```

Configure `backend/.env`:

```env
NODE_ENV=development
PORT=5000
APP_URL=http://localhost:5000
FRONTEND_URL=http://localhost:5173
FRONTEND_URL_PROD=https://user-service-bay.vercel.app
MONGO_URI="mongodb+srv://<username>:<password>@<cluster>/<database>"
REDIS_URL="redis://default:<password>@<host>:<port>"
JWT_ACCESS_SECRET=your_jwt_access_token_secret
JWT_REFRESH_SECRET=your_jwt_refresh_token_secret
COOKIE_REFRESH_MAX_AGE=""
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
RESEND_API_KEY=""
DOMAIN=""
```

```bash
npm run dev      # Development server (tsx watch)
npm run build    # TypeScript compile to dist/
npm test         # Run Jest unit tests
```

### 2. Frontend Setup

```bash
cd ../frontend
npm install
```

Set `VITE_API_URL="http://localhost:5000"` in `frontend/.env.development`, then run:

```bash
npm run dev      # http://localhost:5173
npm run build    # Production bundle
```

---

## Testing & Verification

- **Unit Tests (`backend/tests/unit/`)**: Jest + `ts-jest` tests covering password hashing/comparison (`password.test.ts`) and authentication service behavior (`auth.service.test.ts`).
- **Load Testing (`backend/load-tests/`)**: k6 scripts (`login-success.load.js`, `login-invalid.load.js`) for validating login throughput and rate-limit/lockout behavior under load.
- **Type & Build Checks**: TypeScript compilation (`tsc`) for the backend and ESLint + Vite production bundling for the frontend.

---

## Deployment

- **Frontend (Vercel):** [https://user-service-bay.vercel.app/](https://user-service-bay.vercel.app/) (`frontend/vercel.json` SPA rewrites)
- **Backend & Socket.IO (Render):** `https://user-service-backend-1upu.onrender.com`
- **Data & Managed Services:** MongoDB Atlas · Redis Cloud · Resend · Cloudinary

---

## Future Improvements

- Add `PATCH /api/v1/notes/:id` for editing notes and toggling the existing `isPinned` / `isArchived` schema fields.
- Expand Jest integration tests for the Notes routes, BullMQ worker retries, and Socket.IO `logout-all` room events.
- Add GitHub Actions CI for automated `tsc`, `eslint`, `jest`, and `vite build` checks on pull requests.
