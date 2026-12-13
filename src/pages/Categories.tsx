import { useState, type SubmitEvent } from 'react';

import { api } from '../api';
import { useMe } from '../auth';
import { Layout } from '../components/layout';
import { Button, Card, ConfirmDelete, input } from '../components/ui';
import { useAction, useResource } from '../hooks';
import { useToast } from '../toast';
import type { Category } from '../types';

export default function Categories() {
    const { can } = useMe();
    const toast = useToast();
    const { data, error, reload } = useResource<Category[]>('/categories');
    const { processing, errors, run } = useAction();
    const [name, setName] = useState('');
    const [doomed, setDoomed] = useState<Category | null>(null);

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        const done = await run(() => api('/categories', { method: 'POST', body: { name } }));

        if (done) {
            setName('');
            toast('Category added.');
            reload();
        }
    }

    async function destroy(category: Category) {
        await api(`/categories/${category.id}`, { method: 'DELETE' });
        toast('Category deleted.');
        reload();
    }

    return (
        <Layout title="Categories">
            <div className="max-w-md">
                {can.manage_catalog && (
                    <form onSubmit={(event) => void submit(event)} className="mb-4">
                        <div className="flex gap-2">
                            <input
                                required
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="New category"
                                aria-label="New category"
                                className={input}
                            />
                            <Button type="submit" loading={processing}>
                                Add
                            </Button>
                        </div>
                        {(errors.name ?? errors.form) && (
                            <p className="mt-1 text-sm text-red-700">{errors.name ?? errors.form}</p>
                        )}
                    </form>
                )}

                {error && <p className="mb-3 text-sm text-red-700">{error.message}</p>}

                <Card>
                    <ul className="divide-y divide-zinc-100 text-sm">
                        {(data ?? []).map((category) => (
                            <li key={category.id} className="flex items-center justify-between px-4 py-2">
                                <span>{category.name}</span>
                                {can.manage_catalog && (
                                    <Button variant="danger" onClick={() => setDoomed(category)}>
                                        Delete
                                    </Button>
                                )}
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>

            {doomed && (
                <ConfirmDelete name={doomed.name} onConfirm={() => destroy(doomed)} onClose={() => setDoomed(null)} />
            )}
        </Layout>
    );
}
