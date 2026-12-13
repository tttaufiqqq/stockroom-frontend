import { useState, type SubmitEvent } from 'react';

import { api } from '../api';
import { useAction, useResource } from '../hooks';
import { useToast } from '../toast';
import type { Category, Product, Supplier } from '../types';
import { Button, Field, FormError, Modal, input } from './ui';

/** Add (product = null) or edit a product in a modal. Shows once the category and supplier lists have loaded. */
export function ProductFormModal({
    product,
    onDone,
    onCancel,
}: {
    product: Product | null;
    onDone: (saved: Product) => void;
    onCancel: () => void;
}) {
    const categories = useResource<Category[]>('/categories');
    const suppliers = useResource<Supplier[]>('/suppliers');

    if (!categories.data || !suppliers.data) {
        return null;
    }

    return (
        <Modal title={product ? `Edit ${product.name}` : 'Add product'} onClose={onCancel} wide>
            <Fields
                product={product}
                categories={categories.data}
                suppliers={suppliers.data}
                onDone={onDone}
                onCancel={onCancel}
            />
        </Modal>
    );
}

function Fields({
    product,
    categories,
    suppliers,
    onDone,
    onCancel,
}: {
    product: Product | null;
    categories: Category[];
    suppliers: Supplier[];
    onDone: (saved: Product) => void;
    onCancel: () => void;
}) {
    const toast = useToast();
    const { processing, errors, run } = useAction();
    const [data, setForm] = useState({
        sku: product?.sku ?? '',
        name: product?.name ?? '',
        category_id: String(product?.category_id ?? ''),
        supplier_id: String(product?.supplier_id ?? ''),
        unit_cost: product?.unit_cost ?? '',
        unit_price: product?.unit_price ?? '',
        reorder_point_override: String(product?.reorder_point_override ?? ''),
        reorder_quantity: String(product?.reorder_quantity ?? ''),
    });
    const setData = (name: keyof typeof data, value: string) => setForm((current) => ({ ...current, [name]: value }));

    async function submit(event: SubmitEvent) {
        event.preventDefault();

        const body = {
            ...data,
            category_id: Number(data.category_id),
            supplier_id: Number(data.supplier_id),
            reorder_quantity: Number(data.reorder_quantity),
            reorder_point_override: data.reorder_point_override === '' ? null : Number(data.reorder_point_override),
        };
        let saved: Product | undefined;

        const done = await run(async () => {
            saved = product
                ? await api<Product>(`/products/${product.id}`, { method: 'PUT', body })
                : await api<Product>('/products', { method: 'POST', body });
        });

        if (done && saved) {
            toast(product ? 'Product saved.' : 'Product added.');
            onDone(saved);
        }
    }

    const field = (name: keyof typeof data, label: string, props: object = {}) => (
        <Field label={label} error={errors[name]}>
            <input
                value={data[name]}
                onChange={(event) => setData(name, event.target.value)}
                className={input}
                required
                {...props}
            />
        </Field>
    );

    const select = (name: 'category_id' | 'supplier_id', label: string, options: { id: number; name: string }[]) => (
        <Field label={label} error={errors[name]}>
            <select
                value={data[name]}
                onChange={(event) => setData(name, event.target.value)}
                className={input}
                required
            >
                <option value="">Choose…</option>
                {options.map((option) => (
                    <option key={option.id} value={option.id}>
                        {option.name}
                    </option>
                ))}
            </select>
        </Field>
    );

    return (
        <form onSubmit={(event) => void submit(event)} className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
                <FormError errors={errors} except={Object.keys(data)} />
            </div>
            {field('name', 'Name')}
            {field('sku', 'SKU')}
            {select('category_id', 'Category', categories)}
            {select('supplier_id', 'Supplier', suppliers)}
            {field('unit_cost', 'Unit cost', { type: 'number', step: '0.01', min: 0 })}
            {field('unit_price', 'Unit price', { type: 'number', step: '0.01', min: 0 })}
            {field('reorder_quantity', 'Reorder quantity', { type: 'number', min: 1 })}
            {field('reorder_point_override', 'Reorder point (blank = suggested)', {
                type: 'number',
                min: 0,
                required: false,
            })}

            <div className="flex justify-end gap-2 sm:col-span-2">
                <Button variant="secondary" icon="x" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" icon="save" loading={processing}>
                    Save
                </Button>
            </div>
        </form>
    );
}
