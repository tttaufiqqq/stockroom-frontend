import { useState, type SubmitEvent } from 'react';

import { api } from '../api';
import { useMe } from '../auth';
import { useAction } from '../hooks';
import { useToast } from '../toast';
import type { ProductStock, TransactionType } from '../types';
import { Button, Field, FormError, input } from './ui';

const types: { value: TransactionType; label: string }[] = [
    { value: 'sale', label: 'Sale' },
    { value: 'restock', label: 'Restock' },
    { value: 'return', label: 'Return' },
    { value: 'adjustment', label: 'Adjust' },
];

export function MovementForm({ product, onDone }: { product: ProductStock; onDone: () => void }) {
    const { can } = useMe();
    const toast = useToast();
    const { processing, errors, run } = useAction();
    const [data, setForm] = useState({ kind: 'sale' as TransactionType, quantity: '', reference_note: '' });
    const setData = <K extends keyof typeof data>(name: K, value: (typeof data)[K]) =>
        setForm((current) => ({ ...current, [name]: value }));

    const quantity = Number(data.quantity) || 0;
    const after = product.current_quantity + (data.kind === 'sale' ? -quantity : quantity);

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        const done = await run(() =>
            api(`/products/${product.product_id}/transactions`, {
                method: 'POST',
                body: { kind: data.kind, quantity: quantity, reference_note: data.reference_note },
            }),
        );

        if (done) {
            setForm((current) => ({ ...current, quantity: '', reference_note: '' }));
            toast('Stock updated.');
            onDone();
        }
    }

    return (
        <form onSubmit={(event) => void submit(event)} className="space-y-3">
            <FormError errors={errors} except={['quantity', 'reference_note']} />
            <div className="flex rounded-md border border-zinc-300 p-0.5">
                {types
                    .filter((type) => type.value !== 'adjustment' || can.adjust_stock)
                    .map((type) => (
                        <button
                            key={type.value}
                            type="button"
                            aria-pressed={data.kind === type.value}
                            onClick={() => setData('kind', type.value)}
                            className={`flex-1 cursor-pointer rounded px-2 py-1.5 text-sm ${data.kind === type.value ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'}`}
                        >
                            {type.label}
                        </button>
                    ))}
            </div>

            <Field
                label={data.kind === 'adjustment' ? 'Quantity (use - to remove)' : 'Quantity'}
                error={errors.quantity}
            >
                <input
                    type="number"
                    step="1"
                    required
                    autoFocus
                    min={data.kind === 'adjustment' ? undefined : 1}
                    value={data.quantity}
                    onChange={(event) => setData('quantity', event.target.value)}
                    className={input}
                />
            </Field>

            <Field label="Note (optional)" error={errors.reference_note}>
                <input
                    value={data.reference_note}
                    onChange={(event) => setData('reference_note', event.target.value)}
                    placeholder="PO number, receipt…"
                    className={input}
                />
            </Field>

            <div className="flex items-center justify-between gap-3 text-sm">
                <span className={after < 0 ? 'text-red-700' : 'text-zinc-600'}>
                    Stock: {product.current_quantity} → <strong>{after}</strong>
                </span>
                <Button type="submit" icon="clipboard" loading={processing} disabled={quantity === 0 || after < 0}>
                    Record
                </Button>
            </div>
        </form>
    );
}
