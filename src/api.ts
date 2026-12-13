const BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

/** A failed API call. `errors` holds the first message for each invalid field. */
export class ApiError extends Error {
    constructor(
        readonly status: number,
        message: string,
        readonly errors: Record<string, string> = {},
    ) {
        super(message);
    }
}

interface Options {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    signal?: AbortSignal;
}

let onUnauthorized: () => void = () => {};

/** Called whenever the API says the session is gone, so the app can send the user to the login page. */
export function setUnauthorizedHandler(handler: () => void) {
    onUnauthorized = handler;
}

/**
 * The only place that talks to the API. The browser sends the HttpOnly session cookie by itself; the custom
 * header is what the API checks to know a write came from this app and not from another site.
 */
export async function api<T>(path: string, { method = 'GET', body, signal }: Options = {}): Promise<T> {
    const response = await fetch(`${BASE}/api${path}`, {
        method,
        signal,
        credentials: 'include',
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'stockroom-web',
            ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const payload: unknown = await response.json().catch(() => null);

    if (response.ok) {
        return payload as T;
    }

    if (response.status === 401) {
        onUnauthorized();
    }

    const { message, errors } = (payload ?? {}) as { message?: string; errors?: Record<string, string[] | string> };

    throw new ApiError(response.status, message ?? response.statusText, firstMessages(errors));
}

function firstMessages(errors: Record<string, string[] | string> | undefined): Record<string, string> {
    return Object.fromEntries(
        Object.entries(errors ?? {}).map(([field, messages]) => [field, [messages].flat()[0] ?? '']),
    );
}
