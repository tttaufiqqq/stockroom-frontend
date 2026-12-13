import { useState, type SubmitEvent } from 'react';

import { api } from '../api';
import { useMe } from '../auth';
import { Layout } from '../components/layout';
import { Button, Card, ConfirmDelete, Field, FormError, Modal, input } from '../components/ui';
import { useAction, useResource } from '../hooks';
import { useToast } from '../toast';
import type { Supplier } from '../types';

export default function Suppliers() {
    const { can } = useMe();
    const toast = useToast();
    const { data, error, reload } = useResource<Supplier[]>('/suppliers');
    const [editing, setEditing] = useState<Supplier | 'new' | null>(null);
    const [doomed, setDoomed] = useState<Supplier | null>(null);

    async function destroy(supplier: Supplier) {
        await api(`/suppliers/${supplier.id}`, { method: 'DELETE' });
        toast('Supplier deleted.');
        reload();
    }

    return (
        <Layout
            title="Suppliers"
            actions={
                can.manage_catalog && (
                    <Button icon="plus" onClick={() => setEditing('new')}>
                        Add supplier
                    </Button>
                )
            }
        >
            {error && <p className="mb-3 text-sm text-red-700">{error.message}</p>}

            {editing && (
                <SupplierForm
                    key={editing === 'new' ? 'new' : editing.id}
                    supplier={editing === 'new' ? null : editing}
                    onDone={() => {
                        setEditing(null);
                        reload();
                    }}
                    onCancel={() => setEditing(null)}
                />
            )}

            <Card>
                <ul className="divide-y divide-zinc-100 text-sm">
                    {(data ?? []).map((supplier) => (
                        <li key={supplier.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                            <div>
                                <span className="font-medium">{supplier.name}</span>
                                <span className="block text-xs text-zinc-500">
                                    {supplier.contact_email} · {supplier.contact_phone} · {supplier.lead_time_days} day
                                    lead time
                                </span>
                            </div>
                            {can.manage_catalog && (
                                <div className="ml-auto flex gap-2">
                                    <Button variant="secondary" icon="pencil" onClick={() => setEditing(supplier)}>
                                        Edit
                                    </Button>
                                    <Button variant="danger" icon="trash" onClick={() => setDoomed(supplier)}>
                                        Delete
                                    </Button>
                                </div>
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

const fields = [
    ['name', 'Name', 'text'],
    ['contact_email', 'Email', 'email'],
    ['contact_phone', 'Phone', 'tel'],
    ['lead_time_days', 'Lead time (days)', 'number'],
] as const;

function SupplierForm({
    supplier,
    onDone,
    onCancel,
}: {
    supplier: Supplier | null;
    onDone: () => void;
    onCancel: () => void;
}) {
    const toast = useToast();
    const { processing, errors, run } = useAction();
    const [data, setData] = useState({
        name: supplier?.name ?? '',
        contact_email: supplier?.contact_email ?? '',
        contact_phone: supplier?.contact_phone ?? '',
        lead_time_days: String(supplier?.lead_time_days ?? ''),
    });

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        const body = { ...data, lead_time_days: Number(data.lead_time_days) };
        const saved = await run(() =>
            supplier
                ? api(`/suppliers/${supplier.id}`, { method: 'PUT', body })
                : api('/suppliers', { method: 'POST', body }),
        );

        if (saved) {
            toast(supplier ? 'Supplier saved.' : 'Supplier added.');
            onDone();
        }
    }

    return (
        <Modal title={supplier ? `Edit ${supplier.name}` : 'Add supplier'} onClose={onCancel}>
            <form onSubmit={(event) => void submit(event)} className="grid gap-3">
                <FormError errors={errors} except={fields.map(([name]) => name)} />
                {fields.map(([name, label, type]) => (
                    <Field key={name} label={label} error={errors[name]}>
                        <input
                            type={type}
                            required
                            value={data[name]}
                            onChange={(event) => setData({ ...data, [name]: event.target.value })}
                            className={input}
                        />
                    </Field>
                ))}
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
