# WhoSabi API coverage

Source: `api_endpoints.docx` (12 route groups, 68 endpoints) plus the AI assistant and profile builder from the first document (5 endpoints).
All **72 browser-callable endpoints** now have a typed function in `src/lib/api.ts` with the exact path from the document.
`POST /paystack/webhook` is the 73rd: Paystack's servers call it, never the app.

Legend: **Live** = wired into a screen when `VITE_LIVE_AUTH=1`. **Ready** = function written, screen still uses demo data.

## Wired into screens (live mode)

| Endpoint | Used by |
|---|---|
| POST /auth/register | Sign-up |
| POST /auth/verify-email | New "Verify your phone number" screen (6-digit OTP). The backend engineer says OTPs go to phones, so the path is configurable (see below) |
| POST /auth/resend-verification | "Resend code" on that screen. Also configurable |
| POST /auth/login | Log in with an email or a phone number, plus password |
| POST /auth/refresh-token | Automatic when a request returns 401 |
| POST /auth/logout | Log out |
| POST /auth/forgot-password | Forgot password (email or phone number) |
| POST /auth/reset-password | Choose a new password (email or phone, plus the code) |
| GET /users/me | Builds the session after login |
| POST /assistant/chat | Sabi (falls back to the local matcher if it fails) |

## Function ready, screen still on demo data

| Group | Endpoints | Why not wired yet |
|---|---|---|
| Services (public) | GET /, GET /:id | The app's providers are 5 local samples. These return the real ones, and I need the response shape to map them to provider cards. This unlocks everything below |
| Bookings | create, my-bookings, provider-bookings, respond, confirm-price, cancel, start, complete, confirm-completion, dispute | A booking needs a real service or provider ID from the item above, plus the request body |
| Payments | my-payments, provider-payments, paystack initialize/verify, simulated initiate/confirm, provider-earnings | Needs real bookings first. Paystack opens a hosted page, so the return flow needs agreeing |
| Reviews | POST /, GET /provider/:id | Needs real providers and completed bookings |
| Reports | POST / | Needs real providers or users to report |
| Notifications | GET /, PATCH read-all, PATCH /:id/read | Screen exists but reads local events. Needs the response shape |
| Verifications | POST /submit, GET /my-status | Needs a multipart upload (front, back, selfie) and the field names. Screen exists but is local |
| Provider profile | POST/GET/PATCH /profile | No design yet for the provider profile editor |
| Payout | GET /payout/banks, POST /payout/account | No design yet |
| Services (provider) | POST, my-services, PATCH, DELETE | No design yet |
| Portfolios | POST, my-portfolio, provider/:id, PATCH, DELETE | No upload screen designed |
| Profile builder | generate, draft, approve, approved | No screens designed |
| Admin | 17 endpoints | Demo admin area works on local data. Needs a real admin login and response shapes |

## What the engineer needs to confirm (small, high value)

1. **Phone OTP endpoints.** The document only lists `verify-email` and `resend-verification`. Does the phone OTP use those, or its own paths? If its own, set `VITE_OTP_VERIFY_PATH` and `VITE_OTP_RESEND_PATH` in `.env.local` and Vercel, with no code change.
2. Field names and types for `register`, the verify call, `login`, `forgot-password` and `reset-password`. Today they are assumed in one place: `AUTH_FIELDS` in `src/lib/api.ts`. For a phone OTP, is the field called `phone`?
3. Does `login` accept a phone number, an email, or both? Does reset send a code to the phone or a link by email? Is the OTP 6 digits?
4. Phone format (the app sends `+234…`), role values (`client` or `provider`), and what `login` returns: token field names, and whether the refresh token is in the body or a cookie.
5. The real response shape of `GET /services`, `GET /users/me` and `GET /notifications`.
6. CORS: confirm `http://localhost:5173` and the Vercel domain, and whether credentials are allowed (needed only for cookie refresh).

A faster route: the engineer exports a Postman collection or Swagger file with example requests and responses.

## How to find out quickly (local only)

With a test token in `.env.local`, press F12, open the Console and run:

    await whosabiApi.discover()

It calls the read-only endpoints and prints a table of which answered and what they returned. Send that table over to get the next batch wired in minutes.
