# KIKO

A full-stack user management and notes platform with secure authentication, role-based access control, background email jobs, and real-time logout across devices.

**Live Demo:** [user-service-bay.vercel.app](https://user-service-bay.vercel.app/)
**API:** `https://user-service-backend-1upu.onrender.com`

> The backend runs on a free Render plan, so the **free instance will spin down with inactivity, which can delay requests by 50 seconds or more** while the server wakes up.

**Try it:** [Register](https://user-service-bay.vercel.app/register) with your own email. A verification link will be sent to your inbox (check spam if you don't see it), then log in.

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=000)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=fff)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=fff)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=fff)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=flat-square&logo=socketdotio)

---

## Screenshots

| Register | Login |
| --- | --- |
| ![Register](./docs/register.png) | ![Login](./docs/login.png) |

| Email Verification | User Dashboard |
| --- | --- |
| ![Email Verification](./docs/verify%20email.png) | ![User Dashboard](./docs/user%20dashboard.png) |

| Admin Dashboard | Notes |
| --- | --- |
| ![Admin Dashboard](./docs//admin%20dashboard.png) | ![Notes](./docs/notes.png) |

---

## Features

- **Secure authentication:** register, email verification link (24h), login with email or phone, forgot and reset password, change password.
- **Session security:** short-lived access token plus `httpOnly` refresh cookie that rotates on every refresh. Logout instantly invalidates the token.
- **Logout everywhere:** "logout all devices" works in real time across open browser windows using Socket.IO.
- **Role-based access:** separate user and admin dashboards, protected on both frontend and backend.
- **Background emails:** verification and password reset emails are sent by a BullMQ worker with retries and backoff, so the API never waits on the email provider.
- **Idempotent registration:** duplicate or retried register requests never create two users or two emails.
- **Notes:** create, search, sort, paginate, and delete color-coded, tagged notes, with Redis caching.
- **Admin tools:** searchable user list with status counts and safe (transactional) user deletion.
- **Profile and audit:** avatar upload to Cloudinary and a personal audit log of account activity.
- **Abuse protection:** Redis-backed rate limits and account lockout after repeated failed logins.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router, React Hook Form, Zod, Axios, Socket.IO Client |
| **Backend** | Node.js, Express, TypeScript, Mongoose, JWT, bcrypt, Zod, Helmet, Winston |
| **Infra** | MongoDB Atlas, Redis Cloud, BullMQ, Socket.IO, Cloudinary, Resend |
| **Testing** | Jest, k6 (load tests) |
| **Hosting** | Vercel (frontend), Render (backend) |

---

## Architecture

```mermaid
flowchart LR
    FE["React UI"] -->|HTTPS + httpOnly cookie| API["Express API"]
    FE <-->|WebSocket| IO["Socket.IO"]
    API --> DB[("MongoDB")]
    API --> Redis[("Redis Cloud<br/>cache, rate limits,<br/>idempotency, queue")]
    API --> Cloud["Cloudinary"]
    Redis <--> Worker["BullMQ Email Worker"] --> Resend["Resend"]
    API --> IO
```

---

## Challenges and Solutions

| Problem | Solution |
| --- | --- |
| Double clicks, timeouts, or retries on register could create duplicate users and duplicate emails. | A Redis idempotency middleware. The frontend sends a unique `Idempotency-Key`. The first request is marked `in-progress`, then `completed` with its saved response. Repeats get the saved response instead of running again. A unique DB index stays as the final safety net. |
| Sending emails inside the request made the API slow and fragile. | A BullMQ queue and worker with 3 attempts and exponential backoff. The API responds instantly and failed emails retry automatically. |
| A stolen access token stays valid after logout. | The token ID (`jti`) is blacklisted in Redis on logout, and `tokenVersion` is bumped on "logout all" to invalidate every older token. |
| Brute-force login attempts. | Redis rate limiting plus a per-account lockout after 5 failed logins. |
| Partial data if a multi-step write fails (user plus audit log). | MongoDB transactions, so both writes succeed or neither does. |

---

## Getting Started

**Prerequisites:** Node.js 18+, MongoDB, Redis, and accounts for Cloudinary and Resend.

### Backend

```bash
cd backend
npm install
cp .env.local .env   # then fill in your values
npm run dev
```

Main environment variables:

```env
NODE_ENV=development
PORT=5000
APP_URL=http://localhost:5000
FRONTEND_URL=http://localhost:5173
MONGO_URI=
REDIS_URL=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
RESEND_API_KEY=
```

### Frontend

```bash
cd frontend
npm install
```

Create a file `frontend/.env.development` and add:

```env
VITE_API_URL="http://localhost:5000"
```

Then start the app:

```bash
npm run dev   # http://localhost:5173
```

### Useful scripts

```bash
npm test         # backend unit tests (Jest)
npm run build    # production build
```

---

## API Overview

Base path: `/api/v1`. Protected routes need `Authorization: Bearer <accessToken>`.

| Group | Endpoints |
| --- | --- |
| **Auth** | `POST /auth/register`, `GET /auth/verify-email`, `POST /auth/login`, `POST /auth/refresh-token`, `POST /auth/logout`, `POST /auth/logout-all`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/change-password`, `PUT /auth/profile`, `GET /auth/audit-logs` |
| **Admin** | `GET /admin/users`, `DELETE /admin/users/:id` |
| **Notes** | `POST /notes`, `GET /notes`, `GET /notes/:id`, `DELETE /notes/:id` |

`POST /auth/register` requires an `Idempotency-Key` header (a UUID).

---

## Project Structure

```text
user-service/
├── backend/
│   ├── src/
│   │   ├── config/       # DB, Redis, env validation, logger, rate limiters
│   │   ├── controllers/
│   │   ├── middleware/   # auth, roles, validation, idempotency, error handler
│   │   ├── models/
│   │   ├── queues/       # BullMQ email queue and worker
│   │   ├── routes/
│   │   ├── services/
│   │   ├── socket/
│   │   └── utils/
│   ├── load-tests/       # k6 scripts
│   └── tests/unit/
└── frontend/
    └── src/
        ├── components/
        ├── context/
        ├── layouts/
        ├── pages/
        └── services/
```

---

## Testing

- **Unit tests:** Jest for password hashing and the auth service.
- **Load tests:** k6 scripts for login throughput, rate limits, and lockout behavior.

---

## Future Improvements

- Edit notes (`PATCH /notes/:id`) with pin and archive toggles.
- Integration tests for notes routes, worker retries, and Socket.IO events.
- Custom `jobId` and a "sent" flag in the email worker to prevent duplicate emails on retry.
- GitHub Actions CI for type check, lint, tests, and build.

---

## Author

**Kishor Pandey** · Backend-focused Full-Stack Developer

**Backend:** Node.js, Express, TypeScript, Java, Spring Boot, Spring Data JPA, Hibernate
**Databases:** MongoDB, PostgreSQL (Neon), MySQL, Redis, Prisma, Mongoose
**Queues & Cloud:** BullMQ, AWS S3, AWS RDS, Cloudinary
**Tools:** Docker, Git, DBeaver, Postman
**Frontend:** React, Tailwind CSS

[LinkedIn](https://www.linkedin.com/in/kishor-pandey-209a9323b/) · [GitHub](https://github.com/Thekishor) · [Email](mailto:kishorpandey981@gmail.com)
