# Stockroom Web

The browser frontend for Stockroom, an inventory and stock-alert app for a small retailer. It is a
single-page app (Vite, React, TypeScript, Tailwind, React Router) that talks to the separate
`stockroom-api` over HTTP and nothing else.

## Quick start

You need Node 22.18+ (or 24.11+ / 26+) and the API running (see its README).

```sh
cp .env.example .env     # VITE_API_URL, default http://localhost:8000
npm install
npm run dev              # http://localhost:5173
```

The API must list `http://localhost:5173` in its `FRONTEND_ORIGINS`. Sign in with the demo users the API
seeds (`admin@example.com` or `staff@example.com`).

## How it signs in

`POST /api/session` sets an **HttpOnly, Secure, SameSite=Strict** cookie. JavaScript cannot read it, so a
script-injection bug cannot steal the session, and the app keeps no token anywhere. Every request goes
through `src/api.ts`, which sends the cookie (`credentials: 'include'`) and an `X-Requested-With` header that
the API checks to refuse cross-site writes. A `401` anywhere sends the user back to the login page.

Admin-only buttons are hidden for staff, but only for convenience: the API enforces every permission.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the build with the production security headers |
| `npm run types:check` | TypeScript |
| `npm run lint` | ESLint (also forbids `localStorage` and `sessionStorage`) |
| `npm run format` / `format:check` | Prettier |
| `npm test` | Vitest |
| `npm run audit` | `npm audit`, fails on high or critical issues |

## Layout

```
src/api.ts            the only place that calls fetch
src/auth.tsx          who is signed in, login and logout
src/hooks.ts          useResource (load and poll) and useAction (writes and their errors)
src/toast.tsx         the "Stock updated" messages
src/components/       layout, shared UI, the stock movement form
src/pages/            one file per screen
src/types.ts          the shapes the API returns
```

## Deploying

Serve `dist/` from any static host over HTTPS and send the headers in `vite.config.ts` (a strict
Content-Security-Policy, `X-Frame-Options`, `nosniff`, no referrer). Build with `VITE_API_URL` set to the API.
The frontend and API must share a registrable domain (for example `app.example.com` and `api.example.com`),
or the browser will not send the `SameSite=Strict` cookie. Add the frontend's origin to the API's
`FRONTEND_ORIGINS`.
