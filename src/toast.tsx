import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

const ToastContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
    const [message, setMessage] = useState<string | null>(null);
    const show = useCallback((text: string) => setMessage(text), []);

    useEffect(() => {
        if (message === null) {
            return;
        }

        const timer = setTimeout(() => setMessage(null), 3000);

        return () => clearTimeout(timer);
    }, [message]);

    return (
        <ToastContext value={show}>
            {children}
            {message && (
                <div
                    role="status"
                    className="fixed right-4 bottom-4 rounded-md bg-zinc-900 px-4 py-2 text-sm text-white shadow-lg"
                >
                    {message}
                </div>
            )}
        </ToastContext>
    );
}

export const useToast = () => useContext(ToastContext);
