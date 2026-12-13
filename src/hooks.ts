import { useCallback, useEffect, useState } from 'react';

import { api, ApiError } from './api';

/** Load a path from the API, optionally reloading it on an interval. `data` is null until it arrives. */
export function useResource<T>(path: string, refreshMs?: number) {
    const [loaded, setLoaded] = useState<{ path: string; data: T } | null>(null);
    const [error, setError] = useState<ApiError | null>(null);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        api<T>(path, { signal: controller.signal })
            .then((data) => {
                setLoaded({ path, data });
                setError(null);
            })
            .catch((failure: unknown) => {
                if (!controller.signal.aborted) {
                    setError(failure instanceof ApiError ? failure : new ApiError(0, 'Could not reach the server.'));
                }
            });

        return () => controller.abort();
    }, [path, tick]);

    useEffect(() => {
        if (!refreshMs) {
            return;
        }

        const timer = setInterval(() => setTick((value) => value + 1), refreshMs);

        return () => clearInterval(timer);
    }, [refreshMs]);

    const reload = useCallback(() => setTick((value) => value + 1), []);

    return { data: loaded?.path === path ? loaded.data : null, error, reload };
}

/**
 * Run a write and keep its state (it resolves to whether the write succeeded): `processing` while it runs, and `errors` by field afterwards. Anything that
 * isn't about one field (a 403, a lost connection) is under `errors.form`.
 */
export function useAction() {
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
        setProcessing(true);
        setErrors({});

        try {
            await action();

            return true;
        } catch (failure) {
            const fields = failure instanceof ApiError ? failure.errors : {};
            const form = failure instanceof ApiError ? failure.message : 'Could not reach the server.';

            setErrors(Object.keys(fields).length > 0 ? fields : { form });

            return false;
        } finally {
            setProcessing(false);
        }
    }, []);

    return { processing, errors, run };
}
