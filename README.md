# hamaradoctor Admin

The internal admin site: verify doctors against the PMDC register, suspend or reinstate them,
deactivate accounts, moderate reviews, and read appointments and the audit log. It is a separate
Next.js app from the patient/doctor app (`../client`) and talks to the same FastAPI backend
(`../hamaradoctor-backend`) through its `/admin/*` API.

Admins never see health data: no medical records, prescriptions, documents, assistant chats,
reasons for visit or notes.

## Run it

```bash
npm install
cp .env.example .env.local      # then set BACKEND_URL if the backend isn't on 127.0.0.1:8000
npm run dev                     # http://localhost:3002
```

Production:

```bash
BACKEND_URL=https://api.example.com npm run build
BACKEND_URL=https://api.example.com npm run start   # port 3002
```

`npm run lint` runs ESLint; `npx tsc --noEmit` type-checks.

## The first admin

Admin accounts can't sign up. Create one on the backend:

```bash
cd ../hamaradoctor-backend && venv/bin/python scripts/create_admin.py
```

It asks for the email and password. Sign in on this site with them.

Two-factor sign-in is **off for now**: the site asks for email and password only. If the script
prints an authenticator setup key / `otpauth://` URI, keep it for later. To switch two-factor on,
turn on the backend setting, then set `TWO_FACTOR_CODE = true` in
`src/app/login/login-form.tsx` (search for `2FA: re-enable`): the 6-digit code field comes back
and is sent as `code`. `scripts/create_admin.py --reset-2fa EMAIL` issues a new key.

## Environment variables

| Variable | Where | Meaning |
|---|---|---|
| `BACKEND_URL` | build and start (server only) | The backend. The browser calls `/api/*` on this site and Next.js proxies it there. Defaults to `http://127.0.0.1:8000` in development; **a production build without it fails**. Use `https://` or a private address in production: a plain-HTTP public address gets a warning. |
| `NEXT_PUBLIC_CLINIC_TIMEZONE` | build | Timezone for times shown on the site (sign-ups, decisions, audit log). Default `Asia/Karachi`; should match the backend's `APP_TIMEZONE`. |

## How it works

- **Sessions**: `POST /admin/auth/login` returns an access and a refresh token, stored in
  `localStorage` as `mca_access` / `mca_refresh` (separate from the patient app's `mc_*`). On a
  401 the refresh token is exchanged once (`POST /auth/refresh`, single-flight across requests and
  tabs) and the request retried; if that fails the admin is sent to `/login`. Only tokens whose
  role is `admin` are accepted. The backend checks every request; the browser-side checks only
  route the UI.
- **Every change asks first**: each action opens a dialog that says what will happen (e.g. how
  many upcoming appointments a suspension cancels), asks for a reason where the API needs one
  (3–500 characters), and shows server errors in place. Each action writes an audit log row on
  the backend.
- **Security headers** (`next.config.ts`): `X-Frame-Options: DENY`, `frame-ancestors 'none'`,
  `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Robots-Tag: noindex`,
  plus a robots `noindex` meta tag and a `robots.txt` that disallows everything.

## Layout

```
src/app/login/            sign-in page
src/app/(admin)/          every signed-in page (the layout checks the session)
  page.tsx                dashboard
  verification/           pending doctors, oldest first
  doctors/, doctors/[id]  list with filters; detail with the PMDC check and actions
  patients/, patients/[id]
  reviews/  appointments/  audit/
src/components/           UI kit (ui.tsx, confirm-dialog.tsx), shell, shared pieces
src/lib/                  api client, auth, types (the admin API contract), formatting, hooks
```
