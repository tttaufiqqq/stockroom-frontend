import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, setUnauthorizedHandler } from './api';
import type { Me } from './types';

interface Auth {
    me: Me | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    /** Reload who is signed in, what they may do and the open-alert count. */
    refresh: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

/** The session lives in an HttpOnly cookie that scripts cannot read, so all we keep here is who is signed in. */
export function AuthProvider({ children }: { children: ReactNode }) {
    const [me, setMe] = useState<Me | null>(null);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        setMe(await api<Me>('/me').catch(() => null));
    }, []);

    useEffect(() => {
        let active = true;

        setUnauthorizedHandler(() => setMe(null));
        void api<Me>('/me')
            .catch(() => null)
            .then((current) => {
                if (active) {
                    setMe(current);
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, []);

    const value = useMemo<Auth>(
        () => ({
            me,
            loading,
            refresh,
            async login(email, password) {
                await api('/session', { method: 'POST', body: { email, password } });
                await refresh();
            },
            async logout() {
                try {
                    await api('/session', { method: 'DELETE' });
                } finally {
                    setMe(null);
                }
            },
        }),
        [me, loading, refresh],
    );

    return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): Auth {
    const auth = useContext(AuthContext);

    if (!auth) {
        throw new Error('useAuth must be used inside AuthProvider.');
    }

    return auth;
}

/** For pages behind the login: `me` is always set. */
export function useMe(): Me {
    const { me } = useAuth();

    if (!me) {
        throw new Error('useMe must be used on a signed-in page.');
    }

    return me;
}
