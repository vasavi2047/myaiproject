# MarketPulse

AI-Powered B2B Sales & Marketing Intelligence Platform — an educational MERN application.

## Stack
React, JavaScript, Vite, Tailwind CSS v4, React Router, Recharts; Node.js, Express, Mongoose, MongoDB, Socket.IO.

## Layout
- frontend/: React application
- backend/: Express API, database connection and tests
- docs/: requirements, HLD, LLD, UML and database design
- .env.example: safe local configuration template

## Prerequisites
Node.js 20.19+ and npm 10+. MongoDB local or Atlas is required for database-backed features.

## Setup
1. Copy .env.example to .env in the repository root.
2. Set MONGODB_URI and review CLIENT_ORIGIN.
3. Run npm install from the repository root.
4. Terminal 1: npm run dev:backend
5. Terminal 2: npm run dev:frontend
6. Open http://localhost:5173.

## Commands
- npm run dev:frontend — React/Vite
- npm run dev:backend — Express API
- npm run build — frontend production build
- npm test — backend tests

Health check: GET http://localhost:5000/api/health

Never commit .env, credentials, API keys or database secrets. The health endpoint reports MongoDB connection state without exposing secrets.

## Architecture
See docs/README.md, docs/requirements/SRS.md, docs/architecture/HLD.md, docs/architecture/LLD.md and docs/requirements/constraints-and-open-decisions.md.

## Scope of this foundation release
This establishes the project skeleton, frontend shell, Express API, MongoDB connection module, environment/security baseline, health endpoint and tests. Business modules, authentication, RBAC, intent scoring, campaigns, analytics, tasks and notifications are future milestones. AI is deferred until mandatory core modules are complete.
