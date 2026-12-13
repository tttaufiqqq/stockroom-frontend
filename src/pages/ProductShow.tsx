import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { useAuth, useMe } from '../auth';
import { Icon } from '../components/icons';
import { Layout } from '../components/layout';
import { MovementForm } from '../components/movement-form';
import { ProductFormModal } from '../components/product-form';
import { Button, Card, formatDate, money, StockBadge } from '../components/ui';
import { useResource } from '../hooks';
import { useToast } from '../toast';
import type { ProductDetail } from '../types';

export default function ProductShow() {
    const { id } = useParams();
    const [params, setParams] = useSearchParams();
    const page = Math.max(1, Number(params.get('page')) || 1);
    const { data, error, reload } = useResource<ProductDetail>(`/products/${id}?page=${page}`);
    const { can } = useMe();
    const toast = useToast();
    const [editing, setEditing] = useState(false);

    return (
        <Layout
            title={data?.product.name ?? 'Product'}
            actions={
                can.manage_catalog && (
                    <Button variant="secondary" icon="pencil" onClick={() => setEditing(true)}>
                        Edit
                    </Button>
                )
            }
        >
            {error && <p className="text-sm text-red-700">{error.message}</p>}
            {editing && data && (
                <ProductFormModal
                    product={data.product}
                    onCancel={() => setEditing(false)}
                    onDone={() => {
                        setEditing(false);
                        toast('Product saved.');
                        reload();
                    }}
                />
            )}
            {data && (
                <Details
                    detail={data}
                    onPage={(next) => setParams(next === 1 ? {} : { page: String(next) })}
                    onRecorded={reload}
                />
            )}
        </Layout>
    );
}

function Details({
    detail: { product, stock, transactions, velocity },
    onPage,
    onRecorded,
}: {
    detail: ProductDetail;
    onPage: (page: number) => void;
    onRecorded: () => void;
}) {
    const { refresh } = useAuth();

    const facts = [
        ['Reorder point', `${stock.reorder_point}${product.reorder_point_override === null ? '' : ' (manual)'}`],
        ['Suggested point', stock.suggested_reorder_point],
        ['Reorder quantity', stock.reorder_quantity],
        ['Avg. daily sales', stock.avg_daily_sales],
        ['Supplier', `${stock.supplier_name} · ${stock.lead_time_days} days`],
        ['Cost / price', `${money(product.unit_cost)} / ${money(product.unit_price)}`],
    ];

    return (
        <>
            <div className="grid gap-4 md:grid-cols-[1fr_320px]">
                <div className="space-y-4">
                    <Card className="p-4">
                        <div className="mb-3 flex items-center gap-3">
                            <span className="text-3xl font-semibold tabular-nums">{stock.current_quantity}</span>
                            <span className="text-sm text-zinc-600">in stock · {product.sku}</span>
                            <StockBadge low={stock.is_low} quantity={stock.current_quantity} />
                        </div>
                        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                            {facts.map(([label, value]) => (
                                <div key={label}>
                                    <dt className="text-zinc-500">{label}</dt>
                                    <dd className="font-medium">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </Card>

                    <Card>
                        <h2 className="border-b border-zinc-200 px-4 py-3 font-semibold">History</h2>
                        <ul className="divide-y divide-zinc-100 text-sm">
                            {transactions.data.map((transaction) => (
                                <li key={transaction.id} className="flex items-center gap-3 px-4 py-2">
                                    <span
                                        className={`w-14 text-right font-medium tabular-nums ${transaction.quantity < 0 ? 'text-red-700' : 'text-emerald-700'}`}
                                    >
                                        {transaction.quantity > 0 ? '+' : ''}
                                        {transaction.quantity}
                                    </span>
                                    <span className="capitalize">{transaction.kind}</span>
                                    <span className="truncate text-zinc-500">{transaction.reference_note}</span>
                                    <span className="ml-auto text-right text-xs text-zinc-500">
                                        {transaction.author.name}
                                        <br />
                                        {formatDate(transaction.created_at)}
                                    </span>
                                </li>
                            ))}
                            {transactions.data.length === 0 && (
                                <li className="px-4 py-6 text-center text-zinc-500">No movements yet.</li>
                            )}
                        </ul>
                        <div className="flex justify-between border-t border-zinc-200 px-4 py-2 text-sm">
                            {transactions.prev_page_url ? (
                                <button
                                    type="button"
                                    onClick={() => onPage(transactions.current_page - 1)}
                                    className="inline-flex cursor-pointer items-center gap-1 hover:underline"
                                >
                                    <Icon name="arrow-left" />
                                    Newer
                                </button>
                            ) : (
                                <span />
                            )}
                            {transactions.next_page_url && (
                                <button
                                    type="button"
                                    onClick={() => onPage(transactions.current_page + 1)}
                                    className="inline-flex cursor-pointer items-center gap-1 hover:underline"
                                >
                                    Older
                                    <Icon name="arrow-right" />
                                </button>
                            )}
                        </div>
                    </Card>
                </div>

                <div className="space-y-4">
                    <Card className="p-4">
                        <h2 className="mb-3 font-semibold">Record movement</h2>
                        <MovementForm
                            product={stock}
                            onDone={() => {
                                onRecorded();
                                void refresh();
                            }}
                        />
                    </Card>

                    {velocity.length > 0 && (
                        <Card className="p-4 text-sm">
                            <h2 className="mb-2 font-semibold">Sales velocity</h2>
                            <ul className="space-y-1">
                                {velocity.map((period) => (
                                    <li key={period.id} className="flex justify-between">
                                        <span className="text-zinc-500">30 days to {period.period_end}</span>
                                        <span className="tabular-nums">{period.avg_daily_sales}/day</span>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    )}
                </div>
            </div>
        </>
    );
}
