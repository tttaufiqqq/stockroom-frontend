# Progress tracker (stockroom-web)

| Spec | Status | Notes |
|------|--------|-------|
| `specs/split-api-and-web.md` (frontend half) | Done, pending a manual browser check | Type-check, ESLint, Prettier, 11 tests, build and `npm audit` pass. Verified against a live API with curl (CORS, cookie, CSRF). Not yet done: click through the app in a real browser (log in, record a movement, add a product, resolve an alert, log out). |
| Suppliers add/edit in modal | Done | Reuses the shared `Modal` from `components/ui.tsx`. |
| Categories page matches Suppliers | Done | Full width, header "Add category" button, shared `Modal` form. |
| Icons on all buttons | Done | Inline SVG set in `components/icons.tsx`, `icon` prop on `Button`, nav and link-buttons too. Text kept. |
| Modal open animation | Done | 160ms fade, rise and scale in `index.css`; none on close; off for reduced motion. |
| Product add/edit in modal | Done | `components/product-form.tsx` (`ProductFormModal`) replaces the `/products/new` and `/products/:id/edit` pages. Modal gained a `wide` prop. |
| Documentation set | Done | `docs/` index, architecture, backend-integration, the-three-repos; README logos and Laravel for Rust links. |
