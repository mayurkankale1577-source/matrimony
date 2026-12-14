# Password reset email setup

1. Run `database/password-reset.sql` in the same MySQL database used by the app. Import it separately into local and production databases.
2. Configure these environment variables locally in `.env.local` and in Vercel:

   - `SMTP_HOST` — mail provider SMTP hostname
   - `SMTP_PORT` — usually `465` (SSL) or `587` (STARTTLS)
   - `SMTP_SECURE` — `true` for port 465; `false` for 587
   - `SMTP_USER` — SMTP username
   - `SMTP_PASSWORD` — SMTP password or provider app password; keep it secret
   - `SMTP_FROM` — verified sender address (optional; defaults to `SMTP_USER`)
   - `APP_BASE_URL` — `http://localhost:3000` locally and the public HTTPS site URL on Vercel

3. Restart the local dev server or redeploy Vercel after changing environment variables.

Reset links contain a random one-time token, expire after 30 minutes, and are stored in the database only as a SHA-256 hash. The forgot-password response does not reveal whether an email is registered.
