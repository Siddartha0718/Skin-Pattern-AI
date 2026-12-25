# Skin Pattern AI

Full-stack web application for uploading skin photos, viewing plain-language educational insights with a numeric confidence score (0–100%), precautions, care options, and saving private patient scan history.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS
- **Backend:** Node.js, Express (`server.ts`)
- **Database:** PostgreSQL with Drizzle ORM (`src/db/schema.ts`)
- **Auth:** Username/Password/Phone/Email accounts (`scrypt` password hashing + hashed database sessions) and optional Google sign-in via Firebase Auth
- **Image Analysis:** Server-side `@google/genai` multimodal vision (`src/lib/gemini.ts`)

## Quick Start in VS Code
1. Install **Node.js 20+** and **PostgreSQL**.
2. Open this project folder in **VS Code**.
3. Copy `.env.example` to `.env` and fill in your own values:
   - `GEMINI_API_KEY`
   - `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`
4. Open the VS Code terminal and run:
   ```bash
   npm install
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   npm run dev
   ```
5. Open `http://localhost:3000` in your browser.

## Project Structure
- `server.ts` — Express API server and Vite dev middleware
- `src/App.tsx` — Main app shell, auth state, and workspace tabs
- `src/components/` — UI components (`Header`, `LandingView`, `AuthCard`, `AnalyzeView`, `ReportView`, `HistoryView`, `ProfileView`)
- `src/db/` — PostgreSQL schema (`schema.ts`), pool (`index.ts`), and query helpers (`auth.ts`, `scans.ts`)
- `src/lib/` — Gemini API helper (`gemini.ts`), password/session helpers (`password.ts`), client API helper (`api.ts`), and image compression (`imageUtils.ts`)
- `src/middleware/auth.ts` — Server-side session & Google token verification
- `src/assets/images/` — Local static images used by the interface
