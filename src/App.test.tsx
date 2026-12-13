/* eslint-disable no-restricted-properties -- this test reads storage only to prove nothing is written to it */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from './App';
import type { Me, ProductStock } from './types';

const staff: Me = {
    user: { id: 2, name: 'Sam Staff', role: 'staff' },
    can: { manage_catalog: false, adjust_stock: false, resolve_alerts: false },
    open_alerts: 0,
};
const admin: Me = {
    user: { id: 1, name: 'Ada Admin', role: 'admin' },
    can: { manage_catalog: true, adjust_stock: true, resolve_alerts: true },
    open_alerts: 3,
};
const water: ProductStock = {
    product_id: 1,
    sku: 'DRK-1',
    name: 'Water',
    category_name: 'Drinks',
    supplier_name: 'Metro',
    lead_time_days: 4,
    reorder_quantity: 40,
    current_quantity: 12,
    avg_daily_sales: '2.0',
    suggested_reorder_point: 12,
    reorder_point: 12,
    is_low: false,
};

type Reply = [number, unknown?] | (() => [number, unknown?]);

/** Stand in for the API: each route is "METHOD /path" and replies with a status and a body. */
function serve(routes: Record<string, Reply>) {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
        const key = `${init?.method ?? 'GET'} ${new URL(url).pathname.replace('/api', '')}`;
        const reply = routes[key];

        if (!reply) {
            throw new Error(`Unexpected request: ${key}`);
        }

        const [status, body] = typeof reply === 'function' ? reply() : reply;

        return new Response(body === undefined ? null : JSON.stringify(body), { status });
    });
    vi.stubGlobal('fetch', fetchMock);

    return fetchMock;
}

function visit(path: string) {
    window.history.pushState({}, '', path);

    return render(<App />);
}

afterEach(() => vi.unstubAllGlobals());

describe('signing in', () => {
    it('sends a signed-out visitor to the login page', async () => {
        serve({ 'GET /me': [401, { message: 'Unauthenticated.' }] });

        visit('/alerts');

        expect(await screen.findByRole('heading', { name: 'Log in to Stockroom' })).toBeInTheDocument();
        expect(window.location.pathname).toBe('/login');
    });

    it('shows the API message when the credentials are wrong', async () => {
        serve({
            'GET /me': [401, {}],
            'POST /session': [
                422,
                { message: 'x', errors: { email: ['These credentials do not match our records.'] } },
            ],
        });
        visit('/login');

        await userEvent.type(await screen.findByLabelText('Email'), 'sam@example.com');
        await userEvent.type(screen.getByLabelText('Password'), 'wrong');
        await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

        expect(await screen.findByText('These credentials do not match our records.')).toBeInTheDocument();
    });

    it('lands on the stock list after a successful login, and keeps the token out of storage', async () => {
        let signedIn = false;
        serve({
            'GET /me': () => (signedIn ? [200, staff] : [401, {}]),
            'POST /session': () => {
                signedIn = true;

                return [200, { user: staff.user }];
            },
            'GET /products': [200, [water]],
        });
        visit('/login');

        await userEvent.type(await screen.findByLabelText('Email'), 'sam@example.com');
        await userEvent.type(screen.getByLabelText('Password'), 'password');
        await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

        expect(await screen.findByText('Water')).toBeInTheDocument();
        expect(window.location.pathname).toBe('/');
        expect(window.localStorage.length).toBe(0);
        expect(window.sessionStorage.length).toBe(0);
    });
});

describe('what each role sees', () => {
    it('hides the catalog actions from staff', async () => {
        serve({ 'GET /me': [200, staff], 'GET /products': [200, [water]] });

        visit('/');

        expect(await screen.findByText('Water')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Add product' })).not.toBeInTheDocument();
    });

    it('shows them to an admin, with the open-alert count', async () => {
        serve({ 'GET /me': [200, admin], 'GET /products': [200, [water]] });

        visit('/');

        expect(await screen.findByRole('button', { name: 'Add product' })).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('adds a product in a modal without leaving the stock page', async () => {
        serve({
            'GET /me': [200, admin],
            'GET /products': [200, [water]],
            'GET /categories': [200, [{ id: 1, name: 'Drinks' }]],
            'GET /suppliers': [200, [{ id: 1, name: 'Metro' }]],
        });

        visit('/');
        await userEvent.click(await screen.findByRole('button', { name: 'Add product' }));

        expect(await screen.findByRole('dialog', { name: 'Add product' })).toBeInTheDocument();
        expect(window.location.pathname).toBe('/');

        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });
});
