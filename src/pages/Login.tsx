import { useEffect, useState, type SubmitEvent } from 'react';
import { Navigate, useLocation } from 'react-router';

import { Button, Card, Field, FormError, input } from '../components/ui';
import { useAuth } from '../auth';
import { useAction } from '../hooks';

export default function Login() {
    const { me, login } = useAuth();
    const { processing, errors, run } = useAction();
    const [form, setForm] = useState({ email: '', password: '' });
    const from = (useLocation().state as { from?: string } | null)?.from ?? '/';

    useEffect(() => {
        document.title = 'Log in · Stockroom';
    }, []);

    if (me) {
        return <Navigate to={from} replace />;
    }

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        await run(() => login(form.email, form.password));
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 text-zinc-900">
            <Card className="w-full max-w-sm p-6">
                <h1 className="mb-4 text-lg font-semibold">Log in to Stockroom</h1>

                <form onSubmit={(event) => void submit(event)} className="space-y-3">
                    <FormError errors={errors} except={['email', 'password']} />
                    <Field label="Email" error={errors.email}>
                        <input
                            type="email"
                            required
                            autoFocus
                            autoComplete="username"
                            value={form.email}
                            onChange={(event) => setForm({ ...form, email: event.target.value })}
                            className={input}
                        />
                    </Field>
                    <Field label="Password" error={errors.password}>
                        <input
                            type="password"
                            required
                            autoComplete="current-password"
                            value={form.password}
                            onChange={(event) => setForm({ ...form, password: event.target.value })}
                            className={input}
                        />
                    </Field>
                    <Button type="submit" icon="login" loading={processing} className="w-full">
                        Log in
                    </Button>
                </form>
            </Card>
        </div>
    );
}
