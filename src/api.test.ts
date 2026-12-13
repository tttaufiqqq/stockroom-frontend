import { api, ApiError, setUnauthorizedHandler } from './api';

function respond(status: number, body?: unknown) {
    const fetchMock = vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', fetchMock);

    return fetchMock;
}

afterEach(() => {
    vi.unstubAllGlobals();
    setUnauthorizedHandler(() => {});
});

describe('api', () => {
    it('sends the session cookie and the header that proves the request came from this app', async () => {
        const fetchMock = respond(200, { ok: true });

        await api('/products');

        const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect(url).toBe('http://localhost:8000/api/products');
        expect(init.credentials).toBe('include');
        expect(init.headers).toMatchObject({ Accept: 'application/json', 'X-Requested-With': 'stockroom-web' });
        expect(init.headers).not.toHaveProperty('Authorization');
    });

    it('sends a JSON body with its content type', async () => {
        const fetchMock = respond(201, { id: 1 });

        await api('/categories', { method: 'POST', body: { name: 'Snacks' } });

        const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
        expect(init.method).toBe('POST');
        expect(init.body).toBe('{"name":"Snacks"}');
        expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' });
    });

    it('returns nothing for 204', async () => {
        respond(204);

        await expect(api('/session', { method: 'DELETE' })).resolves.toBeUndefined();
    });

    it('turns a 422 into an ApiError with the first message for each field', async () => {
        respond(422, { message: 'Invalid', errors: { quantity: ['Only 3 in stock.', 'Second'], note: ['Too long'] } });

        const failure = await api('/x', { method: 'POST' }).catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(ApiError);
        expect((failure as ApiError).status).toBe(422);
        expect((failure as ApiError).errors).toEqual({ quantity: 'Only 3 in stock.', note: 'Too long' });
    });

    it('tells the app the session is gone on a 401', async () => {
        const handler = vi.fn();
        setUnauthorizedHandler(handler);
        respond(401, { message: 'Unauthenticated.' });

        await expect(api('/products')).rejects.toMatchObject({ status: 401 });
        expect(handler).toHaveBeenCalledOnce();
    });
});
