# Architecture of stockroom-web

A client-side-rendered single-page app. `npm run build` produces static files; the browser runs React and
fetches JSON from `stockroom-api`. There is no server-side rendering and no Node server in production.

## Startup and providers

```
 index.html ──▶ src/main.tsx ──▶ <App />   (src/App.tsx)

 <BrowserRouter>                       URLs without page loads
   └─ <AuthProvider>                   src/auth.tsx   who is signed in (GET /me)
        └─ <ToastProvider>             src/toast.tsx  "Stock updated" messages
             └─ <Suspense>             pages are lazy-loaded, one chunk each
                  └─ <Routes>
                       /login          Login
                       /               <Protected> Dashboard
                       /products/:id   <Protected> ProductShow
                       /alerts         <Protected> Alerts
                       /suppliers      <Protected> Suppliers
                       /categories     <Protected> Categories
                       *               NotFound

 <Protected>: loading → nothing; no `me` → redirect to /login (remembers where you were)
```

## Data flow: one screen

```
 pages/Suppliers.tsx
   │
   │  const { data, error, reload } = useResource<Supplier[]>('/suppliers')
   │  const { processing, errors, run } = useAction()
   ▼
 hooks.ts ───────────────────────────────────────────────────────────────┐
   useResource   GET on mount, optional polling, ignores stale replies   │
   useAction     run(fn) → true/false; field errors → errors.name, etc.   │
   │                                                                       │
   ▼                                                                       │
 api.ts   the ONLY fetch call                                              │
   adds credentials:'include' and X-Requested-With                         │
   204 → undefined      ok → JSON      401 → sign out      else → ApiError ─┘
   │
   ▼
 stockroom-api
```

Reading goes through `useResource`; writing goes through `useAction().run(() => api(...))`, then `reload()`.

## Folder map

```
src/
├── main.tsx             mounts React
├── App.tsx              routes and the Protected wrapper
├── api.ts               fetch wrapper, ApiError, 401 handling
├── auth.tsx             AuthProvider, useAuth, useMe (user + what they may do)
├── hooks.ts             useResource, useAction
├── toast.tsx            toast provider
├── types.ts             hand-written types of the API's JSON
├── index.css            Tailwind and the modal animation
├── components/
│   ├── layout.tsx       header, nav, page title, actions slot
│   ├── ui.tsx           Button, Modal, ConfirmDelete, Card, Field, FormError, StockBadge
│   ├── icons.tsx        inline SVG icons (no icon package)
│   ├── movement-form.tsx  record a sale, restock, return or adjustment
│   └── product-form.tsx   add or edit a product in a modal
└── pages/               one file per screen
```

## Components

```
 Layout (title, actions)
 ├── header: logo, NavLinks with icons, user name, Log out
 └── main
      ├── page content built from Card, Button, Field …
      └── Modal (native <dialog>)  ◀── used by:
            ├── ConfirmDelete          (suppliers, categories)
            ├── SupplierForm, CategoryForm
            ├── ProductFormModal       (Add on Stock, Edit on a product)
            └── MovementForm           (Record, on Stock)
```

`Modal` is a native `<dialog>`: focus trap, Escape to close and a blurred backdrop come from the browser.
It animates in over 160 ms and closes instantly; the animation is off for reduced-motion users.

## Permissions in the UI

`GET /me` returns `can: { manage_catalog, adjust_stock, resolve_alerts }`. `useMe()` exposes it and pages hide
buttons the user may not use. This is only convenience: the API enforces every permission again.

## Security rules in this repo

| Rule | How it is enforced |
|---|---|
| No token in JavaScript | the session is an HttpOnly cookie; ESLint forbids `localStorage` and `sessionStorage` |
| One network entry point | `src/api.ts` is the only file that calls `fetch` |
| No injected HTML | React escapes output; there is no `dangerouslySetInnerHTML` |
| Strict browser policy | `vite.config.ts` sets a CSP, `nosniff`, no referrer and no framing for `npm run preview`; a real host must send the same headers |
| No third-party requests | system fonts, inline SVG icons, no CDN scripts |
| Dependencies checked | `npm run audit` fails on high or critical issues |

## Testing

```
 npm test              Vitest + Testing Library + jsdom
   src/api.test.ts     the fetch wrapper: headers, 204, 401, validation errors
   src/App.test.tsx    sign-in flow, what each role sees, the add-product modal
 src/test-setup.ts     jest-dom matchers and a <dialog> shim (jsdom lacks showModal)
```

The tests replace `fetch` with a fake API keyed by `"METHOD /path"`, so they never need the backend.
