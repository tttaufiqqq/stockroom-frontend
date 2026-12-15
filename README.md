<p align="center">
  <a href="https://laravel.com/rust"><img src="https://cdn.simpleicons.org/laravel/FF2D20" height="72" alt="Laravel"></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://react.dev"><img src="https://cdn.simpleicons.org/react/61DAFB" height="72" alt="React"></a>
</p>

# Stockroom Web

> **This is a learning project.** It is the frontend half of a split app, built to practise running a backend and a frontend as separate repositories.
> It has not been reviewed or hardened for production use, so don't rely on it for real stock data.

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

## Documentation

| To learn about | Read |
|---|---|
| How the frontend is built: providers, routing, data flow, components | [Architecture](docs/architecture.md) |
| How it talks to the backend: sign-in, CSRF, CORS, errors, connecting files | [Backend integration](docs/backend-integration.md) |
| How the three Stockroom projects relate | [The three projects](docs/the-three-repos.md) |
| All documentation | [docs/README.md](docs/README.md) |

## Framework documentation

- **Laravel for Rust**, the backend framework: [guide](https://laravel.com/rust/docs) · [API reference on docs.rs](https://docs.rs/laravel-rust) · [source](https://github.com/laravel/rust-framework). The Markdown docs for the installed version also ship inside the `laravel-rust` crate (`docs/` in your Cargo registry).
- **React**: [react.dev](https://react.dev) · **Vite**: [vite.dev](https://vite.dev) · **React Router**: [reactrouter.com](https://reactrouter.com) · **Tailwind CSS**: [tailwindcss.com](https://tailwindcss.com)

## Related projects

| Project | What it is |
|---|---|
| [`stockroom`](https://github.com/tttaufiqqq/stockroom-monolith) | Monolith: Rust and React in one repo, joined by Inertia |
| [`stockroom-api`](https://github.com/tttaufiqqq/stockroom-api) | Backend only: a Rust JSON API |
| [`stockroom-web`](https://github.com/tttaufiqqq/stockroom-frontend) (this repo) | Frontend only: a React single-page app |

How they fit together: [docs/the-three-repos.md](docs/the-three-repos.md).
