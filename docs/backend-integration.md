# How stockroom-web and stockroom-api communicate

This file is the same in both repositories. It describes the contract between them. If you change the
contract, change both repositories and this file.

## The big picture

```
  stockroom-web                                              stockroom-api
  (browser, :5173)                                           (server, :8000)

  pages/*.tsx                                                routes/api.rs
     │ useResource(path) / run(() => api(...))                     ▲
     ▼                                                             │
  hooks.ts ──▶ api.ts ═══════ HTTP + JSON ═══════▶ CORS ─▶ guards.rs ─▶ handlers/*.rs
  (load, act,   (the only      Cookie: stockroom_token             │          │
   show errors)  fetch call)   X-Requested-With: stockroom-web     │          ▼
     ▲                         Origin: http://localhost:5173       │      actions/*.rs
     │                                                             │          │
  types.ts ◀─ hand-written copy of the JSON shapes ─ ─ ─ ─ ─ ─ ─ ─┘          ▼
  auth.tsx ◀── GET /api/me                                              PostgreSQL
```

`═══` is the network. Everything left of it is the browser; everything right of it is the server.

## The files that connect the two projects

| Concern | stockroom-web | stockroom-api |
|---|---|---|
| Where the API lives | `.env` → `VITE_API_URL` (read in `src/api.ts`) | `.env` → `APP_URL`, port 8000 |
| Who may call from a browser | `vite.config.ts` → CSP `connect-src` | `.env` → `FRONTEND_ORIGINS`, read by `src/config/frontend.rs`, used by `src/config/cors.rs` **and** `src/http/guards.rs` |
| The one place requests are made | `src/api.ts` | `src/routes/api.rs` (every route) |
| Session cookie | sent by the browser; `src/auth.tsx` only knows *who* is signed in | `src/http/handlers/sessions.rs` sets it; `src/http/guards.rs` reads it |
| CSRF defence | `src/api.ts` adds `X-Requested-With: stockroom-web` | `src/http/guards.rs` (`reject_cross_site`) requires it, plus an allowed `Origin` |
| JSON shapes | `src/types.ts` (typed by hand) | the models and `json!` blocks in `src/models/` and `src/http/handlers/` |
| Error shape | `ApiError` in `src/api.ts` | Laravel for Rust's `abort!` and validation errors |
| Permissions | `GET /api/me` → `can` → `useMe()` hides buttons | `src/models/*Policy` decides, `GET /api/me` reports |

The two strings that must match exactly: the header `x-requested-with: stockroom-web`
(`src/api.ts` ↔ `src/http/guards.rs`) and the origin `http://localhost:5173`
(`vite dev server` ↔ `FRONTEND_ORIGINS`).

## Signing in

```
 Browser                                                    API
   │  POST /api/session  { email, password }                  │
   │  Origin: http://localhost:5173                           │
   │─────────────────────────────────────────────────────────▶│ rate limit, verify password
   │                                                          │ ApiToken::issue (12 h)
   │  200 { user }                                            │
   │  Set-Cookie: stockroom_token=…; HttpOnly; Secure;        │
   │              SameSite=Strict; Path=/api; Max-Age=43200   │
   │◀─────────────────────────────────────────────────────────│
   │                                                          │
   │  GET /api/me          (browser attaches the cookie)      │
   │─────────────────────────────────────────────────────────▶│ guard: token → user
   │  200 { user, can: { manage_catalog, … }, open_alerts }   │
   │◀─────────────────────────────────────────────────────────│
   ▼ AuthProvider stores `me`; JavaScript never sees the token
```

The cookie is `HttpOnly`, so a script injected into the page cannot read or steal it. The frontend therefore
keeps **no token** and ESLint forbids `localStorage` and `sessionStorage`.

## Reading data

```
 Dashboard.tsx
   useResource('/products', 30_000)           polls every 30 s
        │
        ▼
 api('/products')  ──▶  GET http://localhost:8000/api/products
                         Cookie: stockroom_token=…
                         Accept: application/json
        ◀── 200 [ { product_id, name, current_quantity, is_low, … } ]
        │
        ▼
 data typed as ProductStock[]  (src/types.ts)
```

## Writing data, and why the extra header exists

Browsers attach cookies to *every* request to the API's site, even one triggered by a hostile page. A write
therefore has to prove it came from our frontend:

```
 our page         POST /api/products/7/transactions
                  Origin: http://localhost:5173          ✔ in FRONTEND_ORIGINS
                  X-Requested-With: stockroom-web        ✔ custom header
                  Cookie: stockroom_token=…              ─▶ 201 Created

 hostile page     POST /api/products/7/transactions
                  Origin: https://evil.example           ✘ not allowed
                  Cookie: stockroom_token=…  (the browser adds it)
                                                         ─▶ 403 Cross-site request refused
```

A hostile page also cannot add the custom header without a CORS preflight, and the preflight is only
answered for origins in the allowlist. `SameSite=Strict` is a second, independent layer.
Bearer-token clients (scripts) are exempt: a browser never adds an `Authorization` header by itself.

## CORS preflight

For `POST`, `PUT` and `DELETE` the browser first asks permission:

```
 OPTIONS /api/products                        ◀── sent by the browser automatically
 Origin: http://localhost:5173
 Access-Control-Request-Method: POST
 Access-Control-Request-Headers: content-type, x-requested-with
                │
                ▼
 204  Access-Control-Allow-Origin: http://localhost:5173     (exact origin, never *)
      Access-Control-Allow-Credentials: true
      Access-Control-Allow-Headers: content-type, accept, authorization, x-requested-with
      Access-Control-Allow-Methods: GET, POST, PUT, DELETE
```

An origin that is not in `FRONTEND_ORIGINS` gets no `Access-Control-Allow-Origin`, so the browser blocks
the call. If the frontend cannot reach the API and the console says "CORS", check `FRONTEND_ORIGINS` first.

## What each screen calls

| Screen (`src/…`) | Calls |
|---|---|
| `auth.tsx` | `GET /me`, `POST /session`, `DELETE /session` |
| `pages/Dashboard.tsx` | `GET /products` (every 30 s) |
| `components/movement-form.tsx` | `POST /products/{id}/transactions` |
| `pages/ProductShow.tsx` | `GET /products/{id}?page=N` |
| `components/product-form.tsx` | `GET /categories`, `GET /suppliers`, `POST /products`, `PUT /products/{id}` |
| `pages/Alerts.tsx` | `GET /alerts?status=`, `POST /alerts/{id}/acknowledgement`, `POST /alerts/{id}/resolution` |
| `pages/Suppliers.tsx` | `GET /suppliers`, `POST /suppliers`, `PUT /suppliers/{id}`, `DELETE /suppliers/{id}` |
| `pages/Categories.tsx` | `GET /categories`, `POST /categories`, `DELETE /categories/{id}` |

All paths are under `/api`. Full endpoint reference, with roles: `JSON API` in
`stockroom-api/docs/inventory-system.md`.

## Errors

Every failure is JSON, and `src/api.ts` turns it into an `ApiError(status, message, errors)`.

| Status | Meaning | What the frontend does |
|---|---|---|
| `401` | No valid session | calls the unauthorized handler → back to `/login` |
| `403` | Not allowed (role, or cross-site write) | shows the message |
| `404` | Unknown record | shows the message |
| `422` | Invalid input or a broken rule | `errors: { field: [messages] }` → the first message is shown under the field; messages for fields the form doesn't show go in its error line |
| `429` | Too many login attempts | shows the message |

```json
{
    "message": "The sku has already been taken. (and 1 more error)",
    "errors": {
        "sku": ["The sku has already been taken."],
        "unit_price": ["The unit price field is required."]
    }
}
```

## Environments

```
 development   web :5173  ──▶  api :8000      same site (localhost), FRONTEND_ORIGINS=http://localhost:5173
 production    app.example.com ──▶ api.example.com   must share a registrable domain, HTTPS only
```

- The `Secure` cookie needs HTTPS in production. Chrome and Firefox also accept it on `http://localhost`.
- The CSP header (`connect-src`) in the web host and `FRONTEND_ORIGINS` in the API must name each other.
- Behind a TLS-terminating proxy, configure the trusted proxy so the API knows the request was HTTPS.

## Changing the contract: checklist

1. Change the handler and its tests in `stockroom-api`.
2. Update `src/types.ts` in `stockroom-web` to match the new JSON.
3. Update the screen and its test.
4. Update this file in both repositories.
5. Deploy the API first when adding fields, and the frontend first when removing them.
