# Stockroom Web documentation

| Document | Read it to learn |
|---|---|
| [architecture.md](architecture.md) | How the frontend is built: providers, routing, data flow, components, security rules |
| [backend-integration.md](backend-integration.md) | How this app talks to `stockroom-api`: sign-in, CSRF, CORS, errors, and the files that connect them |
| [the-three-repos.md](the-three-repos.md) | How `stockroom`, `stockroom-api` and `stockroom-web` relate |

The product itself (roles, stock ledger, business rules, database) is documented in the backend:
`stockroom-api/docs/inventory-system.md`.

Stack: [React](https://react.dev), [TypeScript](https://www.typescriptlang.org), [Vite](https://vite.dev),
[Tailwind CSS](https://tailwindcss.com), [React Router](https://reactrouter.com), [Vitest](https://vitest.dev).
The backend runs on [Laravel for Rust](https://laravel.com/rust/docs).

Project rules for contributors and AI agents: [`../CLAUDE.md`](../CLAUDE.md). Design decisions are recorded as
specs in [`../context/specs/`](../context/specs/).
