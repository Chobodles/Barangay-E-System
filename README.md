# Barangay Tugtug E-System

React + Supabase web system deployable to Vercel.

## Quick Setup

### 1. Supabase Setup
1. Create project at supabase.com
2. Run `supabase_schema.sql` in SQL Editor
3. Storage → New Bucket → name: `id_uploads`, Public: ON

### 2. Environment Variables
Copy `.env.example` to `.env` and fill in:
```
REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key
```
Find these in Supabase → Settings → API.

### 3. Run Locally
```bash
npm install
npm start
```

### 4. Deploy to Vercel
- Push to GitHub
- Import repo on vercel.com
- Add env vars: REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY
- Deploy!

## Default Admin Login
Username: `admin` | Password: `admin123`
Change this immediately via the admin_users table in Supabase.

## Routes
- `/` — Resident Home
- `/blotter` — File Blotter
- `/document-request` — Request Document
- `/track` — Track Request
- `/admin` — Admin Dashboard (requires login)
- `/admin/login` — Admin Login
- `/admin/documents` — Document Requests
- `/admin/blotter` — Blotter Dashboard
- `/admin/history` — Record History
- `/admin/analytics` — Analytics
