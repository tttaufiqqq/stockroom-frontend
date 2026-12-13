import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { api } from '../api';
import { useAuth, useMe } from '../auth';
import { Layout } from '../components/layout';
import { Button, Card, FormError, formatDate } from '../components/ui';
import { useAction, useResource } from '../hooks';
import { useToast } from '../toast';
import type { AlertStatus, ReorderAlert } from '../types';

const tabs: AlertStatus[] = ['open', 'acknowledged', 'resolved'];

type Step = 'acknowledgement' | 'resolution';

export default function Alerts() {
    const { can } = useMe();
    const { refresh } = useAuth();
    const toast = useToast();
    const [params] = useSearchParams();
    const status: AlertStatus = tabs.find((tab) => tab === params.get('status')) ?? 'open';
    const { data, error, reload } = useResource<ReorderAlert[]>(`/alerts?status=${status}`);
    const { errors, run } = useAction();
    const [pending, setPending] = useState<string | null>(null);

    async function act(alert: ReorderAlert, step: Step) {
        setPending(`${alert.id}/${step}`);

        const done = await run(() => api(`/alerts/${alert.id}/${step}`, { method: 'POST' }));

        setPending(null);

        if (done) {
            toast(step === 'resolution' ? 'Alert resolved.' : 'Alert acknowledged.');
            reload();
            void refresh();
        }
    }

    const state = (alert: ReorderAlert, step: Step) => ({
        loading: pending === `${alert.id}/${step}`,
        disabled: pending !== null,
        onClick: () => void act(alert, step),
    });

    return (
        <Layout title="Reorder alerts">
            <div className="mb-4 flex gap-1">
                {tabs.map((tab) => (
                    <Link
                        key={tab}
                        to={`/alerts?status=${tab}`}
                        className={`rounded-md px-3 py-1.5 text-sm capitalize ${status === tab ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-100'}`}
                    >
                        {tab}
                    </Link>
                ))}
            </div>

            <FormError errors={errors} />
            {error && <p className="mb-3 text-sm text-red-700">{error.message}</p>}

            <Card>
                <ul className="divide-y divide-zinc-100 text-sm">
                    {(data ?? []).map((alert) => (
                        <li key={alert.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                            <div>
                                <Link to={`/products/${alert.product_id}`} className="font-medium hover:underline">
                                    {alert.product.name}
                                </Link>
                                <span className="block text-xs text-zinc-500">
                                    Order {alert.suggested_quantity} · raised {formatDate(alert.triggered_at)}
                                    {alert.resolved_at &&
                                        ` · resolved by ${alert.resolver?.name} ${formatDate(alert.resolved_at)}`}
                                </span>
                            </div>
                            <div className="ml-auto flex gap-2">
                                {alert.status === 'open' && (
                                    <Button variant="secondary" icon="eye" {...state(alert, 'acknowledgement')}>
                                        Acknowledge
                                    </Button>
                                )}
                                {alert.status !== 'resolved' && can.resolve_alerts && (
                                    <Button icon="check-circle" {...state(alert, 'resolution')}>
                                        Resolve
                                    </Button>
                                )}
                            </div>
                        </li>
                    ))}
                    {data?.length === 0 && <li className="px-4 py-8 text-center text-zinc-500">No {status} alerts.</li>}
                </ul>
            </Card>
        </Layout>
    );
}
