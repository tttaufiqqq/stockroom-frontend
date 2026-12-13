import { useState, type SubmitEvent } from 'react';

import { api } from '../api';
import { useMe } from '../auth';
import { Layout } from '../components/layout';
import { Button, Card, ConfirmDelete, Field, FormError, Modal, input } from '../components/ui';
import { useAction, useResource } from '../hooks';
import { useToast } from '../toast';
import type { Category } from '../types';

export default function Categories() {
    const { can } = useMe();
    const toast = useToast();
    const { data, error, reload } = useResource<Category[]>('/categories');
    const [adding, setAdding] = useState(false);
    const [doomed, setDoomed] = useState<Category | null>(null);

    async function destroy(category: Category) {
        await api(`/categories/${category.id}`, { method: 'DELETE' });
        toast('Category deleted.');
        reload();
    }

    return (
        <Layout
            title="Categories"
            actions={
                can.manage_catalog && (
                    <Button icon="plus" onClick={() => setAdding(true)}>
                        Add category
                    </Button>
                )
            }
        >
            {error && <p className="mb-3 text-sm text-red-700">{error.message}</p>}

            {adding && (
                <CategoryForm
                    onDone={() => {
                        setAdding(false);
                        reload();
                    }}
                    onCancel={() => setAdding(false)}
                />
            )}

            <Card>
                <ul className="divide-y divide-zinc-100 text-sm">
                    {(data ?? []).map((category) => (
                        <li key={category.id} className="flex items-center justify-between px-4 py-3">
                            <span className="font-medium">{category.name}</span>
                            {can.manage_catalog && (
                                <Button variant="danger" icon="trash" onClick={() => setDoomed(category)}>
                                    Delete
                                </Button>
                            )}
                        </li>
                    ))}
                </ul>
            </Card>

            {doomed && (
                <ConfirmDelete name={doomed.name} onConfirm={() => destroy(doomed)} onClose={() => setDoomed(null)} />
            )}
        </Layout>
    );
}

function CategoryForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
    const toast = useToast();
    const { processing, errors, run } = useAction();
    const [name, setName] = useState('');

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        if (await run(() => api('/categories', { method: 'POST', body: { name } }))) {
            toast('Category added.');
            onDone();
        }
    }

    return (
        <Modal title="Add category" onClose={onCancel}>
            <form onSubmit={(event) => void submit(event)} className="grid gap-3">
                <FormError errors={errors} except={['name']} />
                <Field label="Name" error={errors.name}>
                    <input required value={name} onChange={(event) => setName(event.target.value)} className={input} />
                </Field>
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" icon="x" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button type="submit" icon="save" loading={processing}>
                        Save
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
