# ClinicFlow AI (MVP, synthetic data only)
PowerShell, terminal 1:
    cd backend
    pip install -r requirements.txt
    copy .env.example .env      # set STAFF_TOKEN and GROQ_API_KEY
    python -m uvicorn app.main:app --reload
Terminal 2:
    cd frontend
    npm install
    npm run dev
Open http://localhost:5173 and sign in with STAFF_TOKEN.
Tests: `pip install pytest`, then in backend: `python -m pytest`.

## Not built yet
Supabase Auth, roles, RLS and SQL migrations; SMS/WhatsApp/email/calendar/EHR adapters;
automatic reminders; calendar grid view; Tailwind, React Router and icons.
The chat page is staff-side only (no public website widget) and has no rate limiting.
Not assessed for HIPAA or any other compliance.
